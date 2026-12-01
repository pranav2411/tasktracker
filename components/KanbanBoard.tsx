"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { Task, TaskStatus } from "@/lib/types";
import { COLUMNS } from "@/lib/ui-meta";
import { TaskCard } from "@/components/TaskCard";

interface KanbanBoardProps {
  tasks: Task[];
  activeTaskId: string | null;
  isDeveloper: boolean;
  onMove: (taskId: string, status: TaskStatus) => Promise<void>;
  onSetFocus: (taskId: string) => Promise<void>;
  onUpdateNote: (taskId: string, devNote: string) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
  onQuickAddInColumn: (status: TaskStatus) => void;
}

export function KanbanBoard({
  tasks,
  activeTaskId,
  isDeveloper,
  onMove,
  onSetFocus,
  onUpdateNote,
  onDelete,
  onQuickAddInColumn,
}: KanbanBoardProps) {
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  return (
    <section
      aria-label="Kanban board"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
    >
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.id);
        const isOver = dragOverCol === col.id;
        const canAddInColumn = isDeveloper || col.id === "assigned";

        return (
          <div
            key={col.id}
            onDragOver={(e) => {
              if (!isDeveloper) return;
              e.preventDefault();
              setDragOverCol(col.id);
            }}
            onDragLeave={() => {
              if (dragOverCol === col.id) setDragOverCol(null);
            }}
            onDrop={async (e) => {
              if (!isDeveloper) return;
              e.preventDefault();
              setDragOverCol(null);
              const taskId = e.dataTransfer.getData("text/plain");
              if (taskId) {
                await onMove(taskId, col.id);
              }
            }}
            className={`flex min-h-[420px] flex-col border transition-colors ${
              isOver
                ? "border-accent bg-accent/5"
                : "border-border bg-surface/70"
            }`}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between border-b border-border bg-background px-3.5 py-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-medium text-accent">
                    {col.index}
                  </span>
                  <h2 className="text-sm font-semibold tracking-tight text-foreground">
                    {col.label}
                  </h2>
                  <span className="border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-muted">
                    {colTasks.length}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[10px] text-muted">
                  {col.subtitle}
                </p>
              </div>

              {canAddInColumn && (
                <button
                  type="button"
                  onClick={() => onQuickAddInColumn(col.id)}
                  title={
                    isDeveloper
                      ? `Add task to ${col.label}`
                      : "Assign task to Up Next"
                  }
                  className="flex h-7 w-7 items-center justify-center border border-border bg-surface text-muted transition-colors hover:border-foreground hover:text-foreground"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Cards Stack */}
            <div className="flex flex-1 flex-col gap-3 p-3">
              {colTasks.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center border border-dashed border-border p-6 text-center">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                    Empty Queue
                  </span>
                  <p className="mt-1 font-mono text-[10px] text-muted/80">
                    {canAddInColumn
                      ? "Click + to add a task here"
                      : "No tasks in this stage"}
                  </p>
                </div>
              ) : (
                colTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    isCurrentFocus={activeTaskId === task.id}
                    isDeveloper={isDeveloper}
                    onMove={onMove}
                    onSetFocus={onSetFocus}
                    onUpdateNote={onUpdateNote}
                    onDelete={onDelete}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
