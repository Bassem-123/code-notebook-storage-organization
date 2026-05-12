import { rankForXp, nextRank, rankProgress } from "@/lib/ranks";

export function RankBadge({ xp }: { xp: number }) {
  const cur = rankForXp(xp);
  const nxt = nextRank(xp);
  const { pct, toNext } = rankProgress(xp);
  return (
    <div className="rounded-lg thin-border bg-[color:var(--surface-2)]/70 p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="mono text-[10px] uppercase tracking-widest text-[color:var(--muted)]">{"// "}rank</div>
          <div className="text-lg font-semibold" style={{ color: cur.color }}>
            {cur.name}
          </div>
        </div>
        <div className="text-right">
          <div className="mono text-[10px] uppercase tracking-widest text-[color:var(--muted)]">{"// "}xp</div>
          <div className="mono text-lg font-semibold">{xp}</div>
        </div>
      </div>
      <div className="mt-3 h-1.5 rounded-full bg-[color:var(--surface)] overflow-hidden">
        <div
          className="h-full transition-all"
          style={{ width: `${pct}%`, background: cur.color, boxShadow: `0 0 12px ${cur.color}` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between mono text-[10px] text-[color:var(--muted)]">
        <span>{pct}%</span>
        <span>{nxt ? `${toNext} XP to ${nxt.name}` : "MAX RANK"}</span>
      </div>
    </div>
  );
}
