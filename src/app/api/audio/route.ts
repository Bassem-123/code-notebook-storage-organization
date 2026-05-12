import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sanitizeText } from "@/lib/sanitize";
import { saveAudio, UploadError } from "@/lib/uploads";
import { awardXp } from "@/lib/xp";

export async function POST(req: Request) {
  let me;
  try {
    me = await requireUser();
  } catch {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (me.muted) return NextResponse.json({ error: "You are muted" }, { status: 403 });

  const form = await req.formData();
  const titleRaw = form.get("title");
  const categoryRaw = form.get("category");
  const file = form.get("file");

  if (typeof titleRaw !== "string" || typeof categoryRaw !== "string") {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Audio file required" }, { status: 400 });
  }
  const title = sanitizeText(titleRaw, 80);
  const category = sanitizeText(categoryRaw, 32);
  if (!title || !category) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  let fileUrl: string;
  try {
    fileUrl = await saveAudio(file);
  } catch (e) {
    const msg = e instanceof UploadError ? e.message : "Upload failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const snippet = await prisma.audioSnippet.create({
    data: { userId: me.id, title, category, fileUrl },
    include: { user: { select: { id: true, callSign: true, verified: true } } },
  });

  await awardXp(me.id, "AUDIO", undefined, snippet.id);
  await prisma.user.update({
    where: { id: me.id },
    data: { speaking: { increment: 2 }, listening: { increment: 1 } },
  }).catch(() => {});

  return NextResponse.json({
    ok: true,
    snippet: {
      id: snippet.id,
      title: snippet.title,
      category: snippet.category,
      fileUrl: snippet.fileUrl,
      verified: snippet.verified,
      createdAt: snippet.createdAt.toISOString(),
      user: snippet.user,
    },
  });
}
