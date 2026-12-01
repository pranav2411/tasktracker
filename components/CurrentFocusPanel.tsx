"use client";

import { useEffect, useState } from "react";
import { Check, Edit3, Radio, X } from "lucide-react";
import type { CurrentFocus, FocusState, Task } from "@/lib/types";
import { FOCUS_STATES, formatRelativeTime } from "@/lib/ui-meta";

interface CurrentFocusPanelProps {
  focus: CurrentFocus;
  tasks: Task[];
  canEdit: boolean;
  onSaveFocus: (payload: {
    title: string;
    details: string;
    status: FocusState;
    activeTaskId: string | null;
  }) => Promise<void>;
}

export function CurrentFocusPanel({
  focus,
  tasks,
  canEdit,
  onSaveFocus,
}: CurrentFocusPanelProps) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(focus.title);
  const [details, setDetails] = useState(focus.details);
  const [status, setStatus] = useState<FocusState>(focus.status);
  const [activeTaskId, setActiveTaskId] = useState<string>(
    focus.activeTaskId || ""
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) {
      setTitle(focus.title);
      setDetails(focus.details);
      setStatus(focus.status);
      setActiveTaskId(focus.activeTaskId || "");
    }
  }, [focus, editing]);

  const meta = FOCUS_STATES[focus.status];
  const upNextCount = tasks.filter((t) => t.status === "assigned").length;
  const managerQueueCount = tasks.filter(
    (t) => t.isFromManager && t.status !== "done"
  ).length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;
  const doneCount = tasks.filter((t) => t.status === "done").length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSaveFocus({
        title: title.trim(),
        details: details.trim(),
        status,
        activeTaskId: activeTaskId || null,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="border border-foreground bg-surface shadow-[6px_6px_0px_0px_rgba(10,10,10,0.08)]">
      {/* Top telemetry bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span
              className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${meta.dotClass}`}
            />
            <span
              className={`relative inline-flex h-2.5 w-2.5 rounded-full ${meta.dotClass}`}
            />
          </span>
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-foreground">
            currently_working_on
          </span>
          <span
            className={`border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider ${meta.badgeClass}`}
          >
            {meta.label}
          </span>
          {focus.activeTaskId && (
            <span className="border border-border bg-surface px-2 py-0.5 font-mono text-[10px] text-foreground">
              {focus.activeTaskId}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-muted">
            Updated {formatRelativeTime(focus.updatedAt)}
          </span>
          {canEdit && !editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 border border-foreground bg-surface px-2.5 py-1 font-mono text-[11px] font-medium text-foreground transition-colors hover:bg-foreground hover:text-surface"
            >
              <Edit3 className="h-3 w-3" />
              Update What I&apos;m Doing
            </button>
          )}
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        <div className="p-5 lg:col-span-8">
          {editing ? (
            <form onSubmit={handleSave} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                  Editing Live Status (Visible to Manager &amp; Team)
                </span>
                <div className="flex items-center gap-1.5">
                  {(Object.keys(FOCUS_STATES) as FocusState[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatus(key)}
                      className={`border px-2 py-0.5 font-mono text-[10px] transition-colors ${
                        status === key
                          ? "border-foreground bg-foreground text-surface"
                          : "border-border bg-background text-muted hover:text-foreground"
                      }`}
                    >
                      {FOCUS_STATES[key].label}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What are you working on right now?"
                className="w-full border border-foreground bg-background px-3 py-2 text-base font-medium text-foreground focus:outline-none"
                required
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Branch, PR link, or current blocker..."
                  className="border border-border bg-background px-3 py-1.5 font-mono text-xs text-foreground focus:border-foreground focus:outline-none sm:col-span-2"
                />
                <select
                  value={activeTaskId}
                  onChange={(e) => setActiveTaskId(e.target.value)}
                  aria-label="Link to Kanban card"
                  className="border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground focus:border-foreground focus:outline-none"
                >
                  <option value="">No linked card</option>
                  {tasks
                    .filter((t) => t.status !== "done")
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.id} · {t.title.slice(0, 28)}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="inline-flex items-center gap-1 border border-border px-3 py-1.5 font-mono text-xs text-muted hover:border-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 bg-accent px-3.5 py-1.5 font-mono text-xs font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Publish Status"}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted">
                  <Radio className="h-3.5 w-3.5 text-accent" />
                  <span>Active Developer Focus</span>
                </div>
                <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {focus.title}
                </h1>
                {focus.details && (
                  <p className="mt-2 font-mono text-xs leading-relaxed text-muted">
                    {focus.details}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right telemetry metrics */}
        <div className="grid grid-cols-2 divide-x divide-y divide-border bg-background/60 lg:col-span-4">
          <div className="p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
              Up Next
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {upNextCount}
            </div>
          </div>
          <div className="p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-accent">
              From Manager
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {managerQueueCount}
            </div>
          </div>
          <div className="p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
              In Progress
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {inProgressCount}
            </div>
          </div>
          <div className="p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
              Completed
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
              {doneCount}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
