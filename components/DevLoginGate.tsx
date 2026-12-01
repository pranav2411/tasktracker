"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, Lock } from "lucide-react";

interface DevLoginGateProps {
  developerName: string;
}

export function DevLoginGate({ developerName }: DevLoginGateProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error || "Invalid password");
        return;
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-md border border-foreground bg-surface shadow-[8px_8px_0px_0px_rgba(10,10,10,0.12)]">
        <div className="flex items-center justify-between border-b border-border bg-background px-5 py-3">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-accent" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground">
              dev_workspace_auth
            </span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-muted hover:text-foreground"
          >
            <ArrowLeft className="h-3 w-3" />
            Team Board
          </Link>
        </div>

        <form onSubmit={handleLogin} className="space-y-4 p-6">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              {developerName} — Developer Access
            </h1>
            <p className="mt-1 font-mono text-xs text-muted">
              Enter your password to update current work, move Kanban cards, and
              manage any column.
            </p>
          </div>

          <div>
            <label
              htmlFor="dev-password"
              className="block font-mono text-[11px] uppercase tracking-wider text-muted"
            >
              Developer Password
            </label>
            <div className="relative mt-1.5">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                id="dev-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full border border-foreground bg-background py-2.5 pl-9 pr-3 font-mono text-sm text-foreground focus:outline-none"
                required
                autoFocus
              />
            </div>
          </div>

          {error && (
            <div className="border border-red-300 bg-red-50 px-3 py-2 font-mono text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-foreground py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-surface transition-colors hover:bg-accent disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Unlock Developer Workspace"}
          </button>
        </form>
      </div>
    </div>
  );
}
