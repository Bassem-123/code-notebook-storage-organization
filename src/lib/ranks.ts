export type Rank = {
  slug: string;
  name: string;
  minXp: number;
  color: string;
};

export const RANKS: Rank[] = [
  { slug: "novice", name: "Novice", minXp: 0, color: "#9CA3AF" },
  { slug: "apprentice", name: "Apprentice Linguist", minXp: 100, color: "#34D399" },
  { slug: "scholar", name: "Scholar", minXp: 300, color: "#60A5FA" },
  { slug: "wordsmith", name: "Wordsmith", minXp: 700, color: "#A78BFA" },
  { slug: "polyglot", name: "Polyglot", minXp: 1500, color: "#F472B6" },
  { slug: "legendary", name: "Legendary Linguist", minXp: 3000, color: "#FBBF24" },
];

export function rankForXp(xp: number): Rank {
  let current = RANKS[0];
  for (const r of RANKS) {
    if (xp >= r.minXp) current = r;
  }
  return current;
}

export function nextRank(xp: number): Rank | null {
  const idx = RANKS.findIndex((r) => xp < r.minXp);
  return idx === -1 ? null : RANKS[idx];
}

export function rankProgress(xp: number): { pct: number; toNext: number } {
  const cur = rankForXp(xp);
  const nxt = nextRank(xp);
  if (!nxt) return { pct: 100, toNext: 0 };
  const span = nxt.minXp - cur.minXp;
  const into = xp - cur.minXp;
  return { pct: Math.min(100, Math.round((into / span) * 100)), toNext: nxt.minXp - xp };
}
