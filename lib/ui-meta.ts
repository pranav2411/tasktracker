import type { FocusState, TaskPriority, TaskStatus } from "./types";

export const COLUMNS: Array<{
  id: TaskStatus;
  index: string;
  label: string;
  subtitle: string;
}> = [
  {
    id: "assigned",
    index: "01",
    label: "Up Next",
    subtitle: "Assigned by team",
  },
  {
    id: "in_progress",
    index: "02",
    label: "In Progress",
    subtitle: "Actively working",
  },
  {
    id: "review",
    index: "03",
    label: "Review / Blocked",
    subtitle: "Waiting on feedback",
  },
  {
    id: "done",
    index: "04",
    label: "Done",
    subtitle: "Shipped & verified",
  },
];

export const FOCUS_STATES: Record<
  FocusState,
  { label: string; dotClass: string; badgeClass: string }
> = {
  deep_work: {
    label: "DEEP WORK",
    dotClass: "bg-accent",
    badgeClass: "border-accent/40 bg-accent/10 text-accent",
  },
  in_review: {
    label: "IN REVIEW",
    dotClass: "bg-amber-500",
    badgeClass: "border-amber-500/40 bg-amber-50 text-amber-700",
  },
  blocked: {
    label: "BLOCKED",
    dotClass: "bg-red-600",
    badgeClass: "border-red-600/40 bg-red-50 text-red-700",
  },
  available: {
    label: "AVAILABLE",
    dotClass: "bg-emerald-600",
    badgeClass: "border-emerald-600/40 bg-emerald-50 text-emerald-700",
  },
};

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; badgeClass: string }
> = {
  urgent: {
    label: "URGENT",
    badgeClass: "border-accent bg-accent text-surface",
  },
  high: {
    label: "HIGH",
    badgeClass: "border-foreground bg-foreground text-surface",
  },
  normal: {
    label: "NORMAL",
    badgeClass: "border-border bg-background text-foreground",
  },
  low: {
    label: "LOW",
    badgeClass: "border-border bg-background text-muted",
  },
};

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getOffsetDateKey(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return getLocalDateKey(d);
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return "just now";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
