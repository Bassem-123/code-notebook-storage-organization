import { prisma } from "@/lib/db";
import { rankForXp, RANKS } from "@/lib/ranks";
import { BadgeCheck, Crown } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const top = await prisma.user.findMany({
    where: { muted: false },
    orderBy: { xp: "desc" },
    take: 10,
    select: { id: true, callSign: true, xp: true, verified: true, role: true, cefrLevel: true },
  });

  return (
    <div className="px-4 sm:px-6 py-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <div className="mono text-[11px] uppercase tracking-[0.3em] text-[color:var(--accent)]">{"// "}leaderboard</div>
        <h1 className="mt-1 text-2xl font-semibold flex items-center gap-2">
          <Crown size={20} className="text-[color:var(--accent)]" /> Global Top 10
        </h1>
        <p className="mt-1 text-sm text-[color:var(--muted)]">
          XP earned from posting (+5), correcting peers (+10), audio uploads (+15), tournament wins (+50).
        </p>
      </div>

      <ol className="space-y-2">
        {top.map((u, i) => {
          const rank = rankForXp(u.xp);
          return (
            <li
              key={u.id}
              className={[
                "flex items-center gap-3 rounded-xl thin-border bg-[color:var(--surface)] p-4",
                i === 0 && "glow",
              ].filter(Boolean).join(" ")}
            >
              <div className="mono w-8 text-right text-lg font-bold text-[color:var(--muted)]">
                #{i + 1}
              </div>
              <div
                className="grid place-items-center w-10 h-10 rounded-md mono font-semibold"
                style={{ background: rank.color, color: "#000" }}
              >
                {u.callSign.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="mono text-sm truncate">@{u.callSign}</span>
                  {u.verified && <BadgeCheck size={14} className="text-[color:var(--accent)]" />}
                </div>
                <div className="mono text-[10px] text-[color:var(--muted)]">
                  {rank.name} · CEFR {u.cefrLevel}
                </div>
              </div>
              <div className="text-right">
                <div className="mono text-lg font-bold">{u.xp}</div>
                <div className="mono text-[10px] text-[color:var(--muted)]">XP</div>
              </div>
            </li>
          );
        })}
        {top.length === 0 && (
          <li className="rounded-xl thin-border bg-[color:var(--surface)] p-8 text-center text-sm text-[color:var(--muted)]">
            No users yet.
          </li>
        )}
      </ol>

      <section className="mt-8 rounded-xl thin-border bg-[color:var(--surface)] p-5">
        <h2 className="mono text-[11px] uppercase tracking-widest text-[color:var(--muted)]">{"// "}rank_tiers</h2>
        <ul className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2">
          {RANKS.map((r) => (
            <li key={r.slug} className="rounded-md thin-border bg-[color:var(--surface-2)] p-3">
              <div className="text-sm font-semibold" style={{ color: r.color }}>
                {r.name}
              </div>
              <div className="mono text-[10px] text-[color:var(--muted)]">≥ {r.minXp} XP</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
