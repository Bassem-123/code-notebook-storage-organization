"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [callSign, setCallSign] = useState("");
  const [cefrLevel, setCefrLevel] = useState<(typeof LEVELS)[number]>("B1");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const url = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload = mode === "login" ? { email, password } : { email, password, callSign, cefrLevel };
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        setBusy(false);
        return;
      }
      router.push("/profile");
      router.refresh();
    } catch {
      setError("Network error");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {mode === "signup" && (
        <label className="flex flex-col gap-1">
          <span className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">Call sign</span>
          <input
            required
            value={callSign}
            onChange={(e) => setCallSign(e.target.value)}
            placeholder="e.g. quantum_writer"
            pattern="^[a-zA-Z0-9_]{3,24}$"
            className="mono rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[color:var(--accent)]"
          />
        </label>
      )}
      <label className="flex flex-col gap-1">
        <span className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">Email</span>
        <input
          required
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[color:var(--accent)]"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">Password</span>
        <input
          required
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[color:var(--accent)]"
        />
      </label>
      {mode === "signup" && (
        <label className="flex flex-col gap-1">
          <span className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">CEFR level</span>
          <select
            value={cefrLevel}
            onChange={(e) => setCefrLevel(e.target.value as (typeof LEVELS)[number])}
            className="mono rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[color:var(--accent)]"
          >
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
      )}
      {error && (
        <div className="rounded-md thin-border border-[color:var(--danger)]/40 bg-[color:var(--danger)]/10 px-3 py-2 text-sm text-[color:var(--danger)]">
          {error}
        </div>
      )}
      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2 text-sm font-medium hover:bg-[color:var(--surface)] disabled:opacity-50 glow"
      >
        {busy ? "..." : mode === "login" ? "Sign in" : "Create account"}
      </button>
    </form>
  );
}
