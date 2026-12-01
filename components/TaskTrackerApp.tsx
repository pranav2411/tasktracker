"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Filter, Search, Users } from "lucide-react";
import type {
  BoardData,
  FocusState,
  TaskPriority,
  TaskStatus,
} from "@/lib/types";
import { getLocalDateKey, getOffsetDateKey } from "@/lib/ui-meta";
import { TrackerHeader } from "@/components/TrackerHeader";
import { CurrentFocusPanel } from "@/components/CurrentFocusPanel";
import { KanbanBoard } from "@/components/KanbanBoard";
import { AssignTaskModal } from "@/components/AssignTaskModal";

interface TaskTrackerAppProps {
  initialBoard: BoardData;
  isDeveloper: boolean;
}

export function TaskTrackerApp({
  initialBoard,
  isDeveloper,
}: TaskTrackerAppProps) {
  const router = useRouter();
  const todayKey = getLocalDateKey();
  const yesterdayKey = getOffsetDateKey(-1);

  const [board, setBoard] = useState<BoardData>(initialBoard);
  const [assignerFilter, setAssignerFilter] = useState<string>("all");
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalDefaultStatus, setModalDefaultStatus] =
    useState<TaskStatus>("assigned");

  const syncBoard = useCallback(async (quiet = false) => {
    if (!quiet) setIsSyncing(true);
    try {
      const res = await fetch("/api/board", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as BoardData;
        setBoard(data);
      }
    } finally {
      if (!quiet) setIsSyncing(false);
    }
  }, []);

  // Poll every 5 seconds so manager & teammates see live updates automatically
  useEffect(() => {
    const interval = setInterval(() => {
      syncBoard(true);
    }, 5000);
    return () => clearInterval(interval);
  }, [syncBoard]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  };

  const handleSaveFocus = async (payload: {
    title: string;
    details: string;
    status: FocusState;
    activeTaskId: string | null;
  }) => {
    const res = await fetch("/api/status", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const updated = (await res.json()) as BoardData;
      setBoard(updated);
    }
  };

  const handleAssignTasks = async (payload: {
    status: TaskStatus;
    taskDate: string;
    assignedByName: string;
    assignedByRole: string;
    isFromManager: boolean;
    tasks: Array<{
      title: string;
      description: string;
      priority: TaskPriority;
      tags: string[];
    }>;
  }) => {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = (await res.json()) as { board: BoardData };
      setBoard(data.board);
    }
  };

  const handleMoveTask = async (taskId: string, status: TaskStatus) => {
    if (!isDeveloper) return;
    setBoard((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, status, updatedAt: new Date().toISOString() }
          : t
      ),
    }));

    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = (await res.json()) as { board: BoardData };
      setBoard(data.board);
    }
  };

  const handleSetFocus = async (taskId: string) => {
    if (!isDeveloper) return;
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setAsCurrentFocus: true }),
    });
    if (res.ok) {
      const data = (await res.json()) as { board: BoardData };
      setBoard(data.board);
    }
  };

  const handleUpdateNote = async (taskId: string, devNote: string) => {
    if (!isDeveloper) return;
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ devNote }),
    });
    if (res.ok) {
      const data = (await res.json()) as { board: BoardData };
      setBoard(data.board);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!isDeveloper) return;
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as { board: BoardData };
      setBoard(data.board);
    }
  };

  const filteredTasks = useMemo(() => {
    return board.tasks.filter((task) => {
      if (selectedDate !== "all" && task.taskDate !== selectedDate) {
        return false;
      }
      if (assignerFilter === "manager" && !task.isFromManager) {
        return false;
      }
      if (
        assignerFilter !== "all" &&
        assignerFilter !== "manager" &&
        task.assignedByName !== assignerFilter
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          task.title.toLowerCase().includes(q) ||
          task.description.toLowerCase().includes(q) ||
          task.assignedByName.toLowerCase().includes(q) ||
          task.id.toLowerCase().includes(q) ||
          task.tags.some((tag) => tag.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [board.tasks, selectedDate, assignerFilter, searchQuery]);

  return (
    <div className="flex min-h-screen flex-col">
      <TrackerHeader
        developerName={board.developerName}
        developerRole={board.developerRole}
        isDeveloper={isDeveloper}
        onOpenAssignModal={() => {
          setModalDefaultStatus("assigned");
          setModalOpen(true);
        }}
        onRefresh={() => syncBoard(false)}
        onLogout={isDeveloper ? handleLogout : undefined}
        isSyncing={isSyncing}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
        {/* Live Developer Focus */}
        <CurrentFocusPanel
          focus={board.currentFocus}
          tasks={board.tasks}
          canEdit={isDeveloper}
          onSaveFocus={handleSaveFocus}
        />

        {/* Filter & Team Strip */}
        <section className="flex flex-col gap-3 border border-border bg-surface p-3.5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 pr-1 font-mono text-[11px] uppercase tracking-wider text-muted">
                <Users className="h-3.5 w-3.5" />
                Assigned by:
              </span>

              <button
                type="button"
                onClick={() => setAssignerFilter("all")}
                className={`border px-2.5 py-1 font-mono text-xs transition-colors ${
                  assignerFilter === "all"
                    ? "border-foreground bg-foreground text-surface"
                    : "border-border bg-background text-muted hover:text-foreground"
                }`}
              >
                All ({board.tasks.length})
              </button>

              <button
                type="button"
                onClick={() => setAssignerFilter("manager")}
                className={`border px-2.5 py-1 font-mono text-xs transition-colors ${
                  assignerFilter === "manager"
                    ? "border-accent bg-accent text-surface"
                    : "border-border bg-background text-foreground hover:border-accent"
                }`}
              >
                Manager Only (
                {board.tasks.filter((t) => t.isFromManager).length})
              </button>

              {board.people.map((person) => {
                const count = board.tasks.filter(
                  (t) => t.assignedByName === person.name
                ).length;
                const active = assignerFilter === person.name;
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => setAssignerFilter(person.name)}
                    className={`border px-2.5 py-1 font-mono text-xs transition-colors ${
                      active
                        ? "border-foreground bg-foreground text-surface"
                        : "border-border bg-background text-muted hover:border-foreground hover:text-foreground"
                    }`}
                  >
                    {person.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 lg:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter tasks, tags, ID..."
                  className="w-full border border-border bg-background py-1.5 pl-8 pr-3 font-mono text-xs text-foreground focus:border-foreground focus:outline-none"
                />
              </div>
              {(assignerFilter !== "all" ||
                searchQuery ||
                selectedDate !== todayKey) && (
                <button
                  type="button"
                  onClick={() => {
                    setAssignerFilter("all");
                    setSearchQuery("");
                    setSelectedDate(todayKey);
                  }}
                  className="inline-flex items-center gap-1 border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-muted hover:border-foreground hover:text-foreground"
                >
                  <Filter className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Date Filter Row */}
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <span className="inline-flex items-center gap-1.5 pr-1 font-mono text-[11px] uppercase tracking-wider text-muted">
              <Calendar className="h-3.5 w-3.5" />
              Date:
            </span>

            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className={`border px-2.5 py-1 font-mono text-xs transition-colors ${
                selectedDate === todayKey
                  ? "border-foreground bg-foreground text-surface"
                  : "border-border bg-background text-muted hover:text-foreground"
              }`}
            >
              Today ({todayKey})
            </button>

            <button
              type="button"
              onClick={() => setSelectedDate(yesterdayKey)}
              className={`border px-2.5 py-1 font-mono text-xs transition-colors ${
                selectedDate === yesterdayKey
                  ? "border-foreground bg-foreground text-surface"
                  : "border-border bg-background text-muted hover:text-foreground"
              }`}
            >
              Yesterday
            </button>

            <input
              type="date"
              aria-label="Filter by date"
              value={selectedDate === "all" ? "" : selectedDate}
              onChange={(e) => setSelectedDate(e.target.value || "all")}
              className="border border-border bg-background px-2.5 py-1 font-mono text-xs text-foreground focus:border-foreground focus:outline-none"
            />

            <button
              type="button"
              onClick={() => setSelectedDate("all")}
              className={`border px-2.5 py-1 font-mono text-xs transition-colors ${
                selectedDate === "all"
                  ? "border-foreground bg-foreground text-surface"
                  : "border-border bg-background text-muted hover:text-foreground"
              }`}
            >
              All Dates
            </button>

            <span className="ml-auto hidden font-mono text-[10px] text-muted md:inline">
              Unfinished tasks from past days auto-move to today&apos;s In Progress
            </span>
          </div>
        </section>

        {/* 4-Column Kanban */}
        <KanbanBoard
          tasks={filteredTasks}
          activeTaskId={board.currentFocus.activeTaskId}
          isDeveloper={isDeveloper}
          onMove={handleMoveTask}
          onSetFocus={handleSetFocus}
          onUpdateNote={handleUpdateNote}
          onDelete={handleDeleteTask}
          onQuickAddInColumn={(status) => {
            setModalDefaultStatus(isDeveloper ? status : "assigned");
            setModalOpen(true);
          }}
        />
      </main>

      {modalOpen && (
        <AssignTaskModal
          people={board.people}
          developerName={board.developerName}
          developerRole={board.developerRole}
          isDeveloper={isDeveloper}
          defaultStatus={modalDefaultStatus}
          defaultDate={selectedDate === "all" ? todayKey : selectedDate}
          onClose={() => setModalOpen(false)}
          onSubmit={handleAssignTasks}
        />
      )}
    </div>
  );
}
