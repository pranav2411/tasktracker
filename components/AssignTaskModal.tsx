"use client";

import { useState } from "react";
import { Lock, Plus, Trash2, X } from "lucide-react";
import type { Person, TaskPriority, TaskStatus } from "@/lib/types";
import { COLUMNS } from "@/lib/ui-meta";

interface TaskDraft {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  tagsRaw: string;
}

interface AssignTaskModalProps {
  people: Person[];
  developerName: string;
  developerRole: string;
  isDeveloper: boolean;
  defaultStatus: TaskStatus;
  defaultDate: string;
  onClose: () => void;
  onSubmit: (payload: {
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
  }) => Promise<void>;
}

function createEmptyDraft(priority: TaskPriority = "high"): TaskDraft {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: "",
    description: "",
    priority,
    tagsRaw: "",
  };
}

export function AssignTaskModal({
  people,
  developerName,
  developerRole,
  isDeveloper,
  defaultStatus,
  defaultDate,
  onClose,
  onSubmit,
}: AssignTaskModalProps) {
  const hasSavedPeople = people.length > 0;
  const initialSelected = isDeveloper
    ? developerName
    : people[0]?.name || "";

  const [useCustomPerson, setUseCustomPerson] = useState(
    !isDeveloper && !hasSavedPeople
  );
  const [selectedName, setSelectedName] = useState(initialSelected);
  const [customName, setCustomName] = useState("");
  const [customRole, setCustomRole] = useState("");
  const [customIsManager, setCustomIsManager] = useState(false);

  const [status, setStatus] = useState<TaskStatus>(
    isDeveloper ? defaultStatus : "assigned"
  );
  const [taskDate, setTaskDate] = useState<string>(defaultDate);
  const [drafts, setDrafts] = useState<TaskDraft[]>([createEmptyDraft("high")]);
  const [submitting, setSubmitting] = useState(false);

  const updateDraft = (id: string, patch: Partial<TaskDraft>) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch } : d))
    );
  };

  const addDraft = () => {
    setDrafts((prev) => [...prev, createEmptyDraft("normal")]);
  };

  const removeDraft = (id: string) => {
    setDrafts((prev) => (prev.length > 1 ? prev.filter((d) => d.id !== id) : prev));
  };

  const validCount = drafts.filter((d) => d.title.trim().length > 0).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isSelf = !useCustomPerson && selectedName === developerName;
    const personObj = people.find((p) => p.name === selectedName);

    const assignedByName = useCustomPerson
      ? customName.trim()
      : selectedName.trim();
    const assignedByRole = isSelf
      ? developerRole
      : useCustomPerson
        ? customRole.trim() || "Teammate"
        : personObj?.role || "Teammate";
    const isFromManager = isSelf
      ? false
      : useCustomPerson
        ? customIsManager
        : Boolean(personObj?.isManager);

    const tasksToSubmit = drafts
      .filter((d) => d.title.trim().length > 0)
      .map((d) => ({
        title: d.title.trim(),
        description: d.description.trim(),
        priority: d.priority,
        tags: d.tagsRaw
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      }));

    if (!assignedByName || tasksToSubmit.length === 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        status: isDeveloper ? status : "assigned",
        taskDate,
        assignedByName,
        assignedByRole,
        isFromManager,
        tasks: tasksToSubmit,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col border border-foreground bg-surface shadow-[8px_8px_0px_0px_rgba(10,10,10,0.16)]">
        <div className="flex items-center justify-between border-b border-border bg-background px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 bg-accent" />
            <h2
              id="assign-modal-title"
              className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground"
            >
              {isDeveloper ? "Add Task(s)" : "Assign Up Next Task(s)"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-foreground"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {/* Who is assigning */}
            <div>
              <div className="flex items-center justify-between">
                <label className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  {isDeveloper ? "Assigned By" : "Your Name (Assigner)"}
                </label>
                {(isDeveloper || hasSavedPeople) && (
                  <button
                    type="button"
                    onClick={() => setUseCustomPerson((v) => !v)}
                    className="font-mono text-[11px] text-accent hover:underline"
                  >
                    {useCustomPerson ? "Pick existing" : "+ New person"}
                  </button>
                )}
              </div>

              {useCustomPerson ? (
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Your name"
                    className="border border-foreground bg-background px-3 py-2 text-sm text-foreground focus:outline-none"
                    required
                  />
                  <input
                    type="text"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    placeholder="Role (e.g. Manager, QA)"
                    className="border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-foreground focus:outline-none"
                  />
                  <label className="flex items-center gap-2 font-mono text-xs text-foreground sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={customIsManager}
                      onChange={(e) => setCustomIsManager(e.target.checked)}
                      className="accent-accent"
                    />
                    Mark as Manager
                  </label>
                </div>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {isDeveloper && (
                    <button
                      type="button"
                      onClick={() => setSelectedName(developerName)}
                      className={`border px-2.5 py-1.5 font-mono text-xs transition-colors ${
                        selectedName === developerName
                          ? "border-foreground bg-foreground text-surface"
                          : "border-border bg-background text-foreground hover:border-foreground"
                      }`}
                    >
                      {developerName}
                      <span
                        className={`ml-1.5 text-[10px] ${
                          selectedName === developerName
                            ? "text-surface/75"
                            : "text-muted"
                        }`}
                      >
                        ME
                      </span>
                    </button>
                  )}

                  {people.map((person) => {
                    const active = selectedName === person.name;
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => setSelectedName(person.name)}
                        className={`border px-2.5 py-1.5 font-mono text-xs transition-colors ${
                          active
                            ? "border-foreground bg-foreground text-surface"
                            : "border-border bg-background text-foreground hover:border-foreground"
                        }`}
                      >
                        {person.name}
                        <span
                          className={`ml-1.5 text-[10px] ${
                            active
                              ? "text-surface/75"
                              : person.isManager
                                ? "text-accent"
                                : "text-muted"
                          }`}
                        >
                          {person.isManager ? "MGR" : person.role}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Target Column & Date */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-muted">
                  Target Column
                </label>
                {isDeveloper ? (
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="mt-1.5 w-full border border-border bg-background px-3 py-2 font-mono text-xs text-foreground focus:border-foreground focus:outline-none"
                  >
                    {COLUMNS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.index} · {c.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="mt-1.5 flex items-center gap-1.5 border border-border bg-background/70 px-3 py-2 font-mono text-xs text-muted">
                    <Lock className="h-3 w-3 text-accent" />
                    <span>01 · Up Next (Assigned)</span>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="modal-task-date"
                  className="block font-mono text-[11px] uppercase tracking-wider text-muted"
                >
                  Date
                </label>
                <input
                  id="modal-task-date"
                  type="date"
                  value={taskDate}
                  onChange={(e) => setTaskDate(e.target.value)}
                  className="mt-1.5 w-full border border-border bg-background px-3 py-2 font-mono text-xs text-foreground focus:border-foreground focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Task List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Tasks ({drafts.length})
                </label>
                <button
                  type="button"
                  onClick={addDraft}
                  className="inline-flex items-center gap-1 border border-foreground bg-background px-2 py-1 font-mono text-[11px] font-medium text-foreground transition-colors hover:bg-foreground hover:text-surface"
                >
                  <Plus className="h-3 w-3" />
                  Add Another Task
                </button>
              </div>

              {drafts.map((draft, index) => (
                <div
                  key={draft.id}
                  className="space-y-2.5 border border-border bg-background/60 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                      Task #{index + 1}
                    </span>
                    {drafts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDraft(draft.id)}
                        className="inline-flex items-center gap-1 font-mono text-[10px] text-muted hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) =>
                      updateDraft(draft.id, { title: e.target.value })
                    }
                    placeholder="What needs to be done?"
                    className="w-full border border-foreground bg-surface px-3 py-2 text-sm text-foreground focus:outline-none"
                    required={index === 0}
                    autoFocus={index === 0}
                  />

                  <textarea
                    value={draft.description}
                    onChange={(e) =>
                      updateDraft(draft.id, { description: e.target.value })
                    }
                    rows={2}
                    placeholder="Optional notes / acceptance criteria..."
                    className="w-full border border-border bg-surface px-3 py-1.5 text-xs text-foreground focus:border-foreground focus:outline-none"
                  />

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      value={draft.priority}
                      onChange={(e) =>
                        updateDraft(draft.id, {
                          priority: e.target.value as TaskPriority,
                        })
                      }
                      aria-label={`Priority for task ${index + 1}`}
                      className="border border-border bg-surface px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-foreground focus:outline-none"
                    >
                      <option value="urgent">Priority: URGENT</option>
                      <option value="high">Priority: HIGH</option>
                      <option value="normal">Priority: NORMAL</option>
                      <option value="low">Priority: LOW</option>
                    </select>

                    <input
                      type="text"
                      value={draft.tagsRaw}
                      onChange={(e) =>
                        updateDraft(draft.id, { tagsRaw: e.target.value })
                      }
                      placeholder="Tags: backend, api"
                      className="border border-border bg-surface px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-foreground focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border bg-surface px-5 py-3.5">
            <button
              type="button"
              onClick={addDraft}
              className="inline-flex items-center gap-1 font-mono text-xs text-muted hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
              Add another
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="border border-border px-4 py-2 font-mono text-xs text-muted hover:border-foreground hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || validCount === 0}
                className="inline-flex items-center gap-1.5 bg-foreground px-4 py-2 font-mono text-xs font-medium text-surface transition-colors hover:bg-accent disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                {submitting
                  ? "Saving..."
                  : isDeveloper
                    ? `Create ${validCount} Card${validCount === 1 ? "" : "s"}`
                    : `Assign ${validCount} to Up Next`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
