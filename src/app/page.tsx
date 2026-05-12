import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Feed } from "@/components/Feed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const me = await getCurrentUser();
  const posts = await prisma.post.findMany({
    where: { deleted: false },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: {
      author: {
        select: {
          id: true,
          callSign: true,
          verified: true,
          role: true,
          xp: true,
        },
      },
      comments: {
        where: { deleted: false },
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { id: true, callSign: true, verified: true } },
        },
      },
      likes: { select: { userId: true } },
    },
  });

  const data = posts.map((p) => ({
    id: p.id,
    body: p.body,
    imageUrl: p.imageUrl,
    hashtags: p.hashtags ? p.hashtags.split(" ").filter(Boolean) : [],
    createdAt: p.createdAt.toISOString(),
    author: p.author,
    comments: p.comments.map((c) => ({
      id: c.id,
      body: c.body,
      isCorrection: c.isCorrection,
      createdAt: c.createdAt.toISOString(),
      author: c.author,
    })),
    likeCount: p.likes.length,
    likedByMe: me ? p.likes.some((l) => l.userId === me.id) : false,
  }));

  return (
    <div className="px-4 sm:px-6 py-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <div className="mono text-[11px] uppercase tracking-[0.3em] text-[color:var(--accent)]">{"// "}feed</div>
        <h1 className="mt-1 text-2xl font-semibold">English Hub</h1>
        <p className="mt-1 text-sm text-[color:var(--muted)]">
          Share grammar discoveries, literary insights, slang, and ask peers to{" "}
          <span className="text-[color:var(--accent)]">correct your work</span>.
        </p>
      </div>

      {me ? (
        <Feed me={{ id: me.id, callSign: me.callSign, muted: me.muted, role: me.role }} initialPosts={data} />
      ) : (
        <>
          <div className="rounded-xl thin-border bg-[color:var(--surface)] p-5 text-center">
            <p className="text-sm text-[color:var(--muted)]">
              <Link href="/login" className="text-[color:var(--accent)] hover:underline">
                Sign in
              </Link>{" "}
              or{" "}
              <Link href="/signup" className="text-[color:var(--accent-2)] hover:underline">
                create an account
              </Link>{" "}
              to post and interact.
            </p>
          </div>
          <Feed me={null} initialPosts={data} />
        </>
      )}
    </div>
  );
}
