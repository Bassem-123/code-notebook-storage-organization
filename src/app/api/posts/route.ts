import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sanitizeText, extractHashtags } from "@/lib/sanitize";
import { saveImage, UploadError } from "@/lib/uploads";
import { awardXp } from "@/lib/xp";

export async function POST(req: Request) {
  let me;
  try {
    me = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (me.muted) {
    return NextResponse.json({ error: "You are muted" }, { status: 403 });
  }

  const form = await req.formData();
  const rawBody = form.get("body");
  if (typeof rawBody !== "string") {
    return NextResponse.json({ error: "Body required" }, { status: 400 });
  }
  const body = sanitizeText(rawBody, 1500);
  if (!body) return NextResponse.json({ error: "Body required" }, { status: 400 });

  let imageUrl: string | null = null;
  const file = form.get("image");
  if (file instanceof File && file.size > 0) {
    try {
      imageUrl = await saveImage(file);
    } catch (e) {
      const msg = e instanceof UploadError ? e.message : "Upload failed";
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  }

  const hashtags = extractHashtags(body).join(" ");
  const post = await prisma.post.create({
    data: {
      authorId: me.id,
      body,
      imageUrl,
      hashtags,
    },
    include: {
      author: { select: { id: true, callSign: true, verified: true, role: true, xp: true } },
      comments: true,
      likes: true,
    },
  });

  await awardXp(me.id, "POST", undefined, post.id);
  await prisma.user.update({
    where: { id: me.id },
    data: { writing: { increment: 1 } },
  }).catch(() => {});

  return NextResponse.json({
    ok: true,
    post: {
      id: post.id,
      body: post.body,
      imageUrl: post.imageUrl,
      hashtags: post.hashtags ? post.hashtags.split(" ").filter(Boolean) : [],
      createdAt: post.createdAt.toISOString(),
      author: post.author,
      comments: [],
      likeCount: 0,
      likedByMe: false,
    },
  });
}
