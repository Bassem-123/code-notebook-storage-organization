"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Swords, Trophy, Timer, Users } from "lucide-react";

type T = {
  id: string;
  title: string;
  description: string;
  cefrLevel: string;
  prizePool: number;
  startsAt: string;
  endsAt: string;
  status: "UPCOMING" | "LIVE" | "CLOSED";
  joined: boolean;
  entrants: number;
};

export function TournamentList({
  me,
  tournaments,
}: {
  me: { id: string; role: string } | null;
  tournaments: T[];
}) {
  const [items, setItems] = useState(tournaments);

  async function join(id: string) {
    const res = await fetch(`/api/tournaments/${id}/join`, { method: "POST" });
    if (!res.ok) return;
    setItems((prev) =>
      prev.map((t) => (t.id === id ? { ...t, joined: true, entrants: t.entrants + 1 } : t)),
    );
  }

  return (
    <div className="px-4 sm:px-6 py-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <div className="mono text-[11px] uppercase tracking-[0.3em] text-[color:var(--accent-2)]">{"// "}tournaments</div>
        <h1 className="mt-1 text-2xl font-semibold flex items-center gap-2">
          <Swords size={20} className="text-[color:var(--accent-2)]" /> Live Quiz Battles & Writing Contests
        </h1>
      </div>

      <ul className="space-y-3">
        {items.map((t) => (
          <motion.li
            key={t.id}
            layout
            className="rounded-xl thin-border bg-[color:var(--surface)] p-5"
          >
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={[
                      "mono text-[10px] uppercase tracking-widest rounded-full px-2 py-0.5 thin-border",
                      t.status === "LIVE"
                        ? "border-[color:var(--accent)] text-[color:var(--accent)] glow"
                        : t.status === "UPCOMING"
                        ? "border-[color:var(--accent-2)] text-[color:var(--accent-2)]"
                        : "text-[color:var(--muted)]",
                    ].join(" ")}
                  >
                    {t.status}
                  </span>
                  <span className="mono text-[10px] text-[color:var(--muted)]">CEFR {t.cefrLevel}</span>
                  <span className="mono text-[10px] text-[color:var(--muted)] inline-flex items-center gap-1">
                    <Users size={11} /> {t.entrants}
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-semibold">{t.title}</h2>
                <p className="mt-1 text-sm text-[color:var(--muted)]">{t.description}</p>
                <div className="mt-2 inline-flex items-center gap-2 mono text-[11px] text-[color:var(--accent)]">
                  <Trophy size={12} /> {t.prizePool} XP prize pool
                </div>
              </div>

              <div className="flex flex-col items-stretch gap-2 md:items-end">
                <Countdown target={t.startsAt} status={t.status} endsAt={t.endsAt} />
                {t.status !== "CLOSED" && (
                  <button
                    disabled={!me || t.joined}
                    onClick={() => join(t.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-md thin-border bg-[color:var(--surface-2)] px-4 py-1.5 text-xs hover:bg-[color:var(--surface)] disabled:opacity-40 glow-violet"
                  >
                    <span className="mono uppercase tracking-widest">
                      {t.joined ? "joined" : me ? "join" : "sign in to join"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </motion.li>
        ))}
        {items.length === 0 && (
          <li className="rounded-xl thin-border bg-[color:var(--surface)] p-8 text-center text-sm text-[color:var(--muted)]">
            No tournaments scheduled. Admins can create them from <a className="text-[color:var(--accent)]" href="/admin">/admin</a>.
          </li>
        )}
      </ul>
    </div>
  );
}

function Countdown({
  target,
  status,
  endsAt,
}: {
  target: string;
  status: T["status"];
  endsAt: string;
}) {
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);

  const refTime = status === "LIVE" ? new Date(endsAt).getTime() : new Date(target).getTime();
  const diff = Math.max(0, refTime - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);

  const label = status === "LIVE" ? "ends in" : status === "CLOSED" ? "ended" : "starts in";

  return (
    <div className="rounded-md thin-border bg-[color:var(--surface-2)] px-3 py-2">
      <div className="mono text-[9px] uppercase tracking-widest text-[color:var(--muted)] flex items-center gap-1">
        <Timer size={10} /> {label}
      </div>
      <div className="mono text-base font-semibold tabular-nums">
        {status === "CLOSED"
          ? new Date(endsAt).toISOString().slice(0, 10)
          : `${String(d).padStart(2, "0")}:${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`}
      </div>
    </div>
  );
}
