"use client";

import Link from "next/link";
import { Lock, LogOut, Plus, RefreshCw, ShieldCheck } from "lucide-react";

interface TrackerHeaderProps {
  developerName: string;
  developerRole: string;
  isDeveloper: boolean;
  onOpenAssignModal: () => void;
  onRefresh: () => void;
  onLogout?: () => Promise<void>;
  isSyncing: boolean;
}

export function TrackerHeader({
  developerName,
  developerRole,
  isDeveloper,
  onOpenAssignModal,
  onRefresh,
  onLogout,
  isSyncing,
}: TrackerHeaderProps) {
  const initials = developerName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center border border-foreground bg-foreground font-mono text-xs font-semibold text-surface">
            {initials || "DV"}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold tracking-tight text-foreground">
              {developerName}
            </span>
            <span className="hidden font-mono text-xs text-muted sm:inline">
              / {developerRole}
            </span>
            <span
              className={`border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                isDeveloper
                  ? "border-accent/40 bg-accent/10 text-accent"
                  : "border-border bg-background text-muted"
              }`}
            >
              {isDeveloper ? "Dev Workspace" : "Team Board"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {isDeveloper ? (
            <>
              <Link
                href="/"
                className="hidden border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-muted transition-colors hover:border-foreground hover:text-foreground sm:inline-flex"
              >
                Team View
              </Link>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  title="Lock developer workspace"
                  className="inline-flex h-8 items-center gap-1.5 border border-border bg-surface px-2.5 font-mono text-[11px] text-muted transition-colors hover:border-foreground hover:text-foreground"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">LOCK</span>
                </button>
              )}
            </>
          ) : (
            <Link
              href="/dev"
              className="inline-flex h-8 items-center gap-1.5 border border-border bg-background px-2.5 font-mono text-[11px] text-muted transition-colors hover:border-foreground hover:text-foreground"
            >
              <Lock className="h-3 w-3" />
              <span className="hidden sm:inline">Dev Login</span>
            </Link>
          )}

          <button
            type="button"
            onClick={onRefresh}
            title="Sync board"
            className="inline-flex h-8 items-center gap-1.5 border border-border bg-surface px-2.5 font-mono text-[11px] text-muted transition-colors hover:border-foreground hover:text-foreground"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin text-accent" : ""}`}
            />
            <span className="hidden sm:inline">SYNC</span>
          </button>

          <button
            type="button"
            onClick={onOpenAssignModal}
            className="inline-flex h-8 items-center gap-1.5 bg-foreground px-3 font-mono text-xs font-medium text-surface transition-colors hover:bg-accent"
          >
            {isDeveloper ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>{isDeveloper ? "Add Task(s)" : "Assign Up Next"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
