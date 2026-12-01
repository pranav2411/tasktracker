"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MessageSquare,
  Play,
  Trash2,
} from "lucide-react";
import type { Task, TaskStatus } from "@/lib/types";
import { COLUMNS, PRIORITY_META, formatRelativeTime } from "@/lib/ui-meta";

interface TaskCardProps {
  task: Task;
  isCurrentFocus: boolean;
  isDeveloper: boolean;
  onMove: (taskId: string, status: TaskStatus) => Promise<void>;
  onSetFocus: (taskId: string) => Promise<void>;
  onUpdateNote: (taskId: string, devNote: string) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
}

export function TaskCard({
  task,
  isCurrentFocus,
  isDeveloper,
  onMove,
  onSetFocus,
  onUpdateNote,
  onDelete,
}: TaskCardProps) {
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(task.devNote);

  const priorityMeta = PRIORITY_META[task.priority];
  const colIdx = COLUMNS.findIndex((c) => c.id === task.status);
  const prevCol = colIdx > 0 ? COLUMNS[colIdx - 1] : null;
  const nextCol = colIdx < COLUMNS.length - 1 ? COLUMNS[colIdx + 1] : null;

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateNote(task.id, noteDraft);
    setEditingNote(false);
  };

  return (
    <article
      draggable={isDeveloper}
      onDragStart={(e) => {
        if (!isDeveloper) return;
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      className={`group relative border bg-surface p-3.5 transition-colors ${
        isDeveloper ? "cursor-grab active:cursor-grabbing" : ""
      } ${
        isCurrentFocus
          ? "border-accent shadow-[4px_4px_0px_0px_rgba(255,59,0,0.14)]"
          : "border-border hover:border-foreground"
      }`}
    >
      {/* Left accent stripe */}
      <div
        className={`absolute inset-y-0 left-0 w-0.5 transition-colors ${
          isCurrentFocus
            ? "bg-accent"
            : task.isFromManager
              ? "bg-foreground/70 group-hover:bg-accent"
              : "bg-transparent group-hover:bg-foreground"
        }`}
      />

      {/* Top row: ID + Priority + Active badge */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[11px] font-medium text-muted">
            {task.id}
          </span>
          <span
            className={`border px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider ${priorityMeta.badgeClass}`}
          >
            {priorityMeta.label}
          </span>
          {isCurrentFocus && (
            <span className="border border-accent bg-accent/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-accent">
              WORKING NOW
            </span>
          )}
          {task.carriedFromDate && (
            <span
              title={`Rolled over from ${task.carriedFromDate}`}
              className="border border-amber-400/60 bg-amber-50 px-1.5 py-0.5 font-mono text-[9px] font-medium text-amber-800"
            >
              CARRIED {task.carriedFromDate.slice(5)}
            </span>
          )}
        </div>

        <span className="font-mono text-[10px] text-muted">
          {formatRelativeTime(task.updatedAt)}
        </span>
      </div>

      {/* Title & description */}
      <h3 className="mt-2 text-sm font-semibold leading-snug text-foreground">
        {task.title}
      </h3>
      {task.description && (
        <p className="mt-1.5 text-xs leading-relaxed text-muted">
          {task.description}
        </p>
      )}

      {/* Tags */}
      {task.tags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {task.tags.map((tag) => (
            <span
              key={tag}
              className="border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Assigned by strip */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center font-mono text-[9px] font-semibold ${
              task.isFromManager
                ? "bg-accent text-surface"
                : "border border-border bg-background text-foreground"
            }`}
          >
            {task.assignedByName
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0])
              .join("")
              .toUpperCase()}
          </span>
          <div className="truncate font-mono text-[11px]">
            <span className="text-muted">by </span>
            <span className="font-medium text-foreground">
              {task.assignedByName}
            </span>
          </div>
        </div>
        <span
          className={`shrink-0 border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider ${
            task.isFromManager
              ? "border-accent/40 bg-accent/10 text-accent"
              : "border-border bg-background text-muted"
          }`}
        >
          {task.isFromManager ? "Manager" : task.assignedByRole}
        </span>
      </div>

      {/* Developer Note */}
      {isDeveloper && editingNote ? (
        <form onSubmit={handleSaveNote} className="mt-2.5 flex gap-1.5">
          <input
            type="text"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Add progress note..."
            className="min-w-0 flex-1 border border-foreground bg-background px-2 py-1 font-mono text-[11px] text-foreground focus:outline-none"
            autoFocus
          />
          <button
            type="submit"
            className="border border-foreground bg-foreground px-2 py-1 text-surface hover:bg-accent hover:border-accent"
            title="Save note"
          >
            <Check className="h-3 w-3" />
          </button>
        </form>
      ) : (
        <div className="mt-2">
          {task.devNote ? (
            isDeveloper ? (
              <button
                type="button"
                onClick={() => {
                  setNoteDraft(task.devNote);
                  setEditingNote(true);
                }}
                className="w-full border border-border bg-background/80 px-2.5 py-1.5 text-left font-mono text-[11px] text-foreground transition-colors hover:border-foreground"
              >
                <span className="text-muted">dev note: </span>
                {task.devNote}
              </button>
            ) : (
              <div className="w-full border border-border bg-background/80 px-2.5 py-1.5 text-left font-mono text-[11px] text-foreground">
                <span className="text-muted">dev note: </span>
                {task.devNote}
              </div>
            )
          ) : (
            isDeveloper && (
              <button
                type="button"
                onClick={() => {
                  setNoteDraft("");
                  setEditingNote(true);
                }}
                className="inline-flex items-center gap-1 font-mono text-[10px] text-muted opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground"
              >
                <MessageSquare className="h-3 w-3" />
                Add dev note
              </button>
            )
          )}
        </div>
      )}

      {/* Card actions footer */}
      {isDeveloper && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5">
          <div className="flex items-center gap-1">
            {prevCol && (
              <button
                type="button"
                onClick={() => onMove(task.id, prevCol.id)}
                title={`Move to ${prevCol.label}`}
                className="inline-flex h-6 items-center gap-1 border border-border bg-background px-1.5 font-mono text-[10px] text-muted transition-colors hover:border-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-3 w-3" />
              </button>
            )}
            {nextCol && (
              <button
                type="button"
                onClick={() => onMove(task.id, nextCol.id)}
                title={`Move to ${nextCol.label}`}
                className="inline-flex h-6 items-center gap-1 border border-border bg-background px-1.5 font-mono text-[10px] text-muted transition-colors hover:border-foreground hover:text-foreground"
              >
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {task.status !== "done" && !isCurrentFocus && (
              <button
                type="button"
                onClick={() => onSetFocus(task.id)}
                className="inline-flex h-6 items-center gap-1 border border-foreground bg-surface px-2 font-mono text-[10px] font-medium text-foreground transition-colors hover:bg-accent hover:border-accent hover:text-surface"
              >
                <Play className="h-2.5 w-2.5 fill-current" />
                Work on this
              </button>
            )}
            <button
              type="button"
              onClick={() => onDelete(task.id)}
              title="Delete task"
              className="inline-flex h-6 w-6 items-center justify-center border border-transparent text-muted opacity-0 transition-all group-hover:opacity-100 hover:border-red-300 hover:text-red-600"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
