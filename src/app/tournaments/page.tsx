import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TournamentList } from "@/components/TournamentList";

export const dynamic = "force-dynamic";

export default async function TournamentsPage() {
  const me = await getCurrentUser();
  const tournaments = await prisma.tournament.findMany({
    orderBy: [{ status: "asc" }, { startsAt: "asc" }],
    take: 30,
    include: {
      entries: me
        ? { where: { userId: me.id }, select: { id: true } }
        : false,
      _count: { select: { entries: true } },
    },
  });

  return (
    <TournamentList
      me={me ? { id: me.id, role: me.role } : null}
      tournaments={tournaments.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        cefrLevel: t.cefrLevel,
        prizePool: t.prizePool,
        startsAt: t.startsAt.toISOString(),
        endsAt: t.endsAt.toISOString(),
        status: t.status,
        joined: Array.isArray(t.entries) ? t.entries.length > 0 : false,
        entrants: t._count.entries,
      }))}
    />
  );
}
