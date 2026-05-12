import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import { sanitizeText } from "@/lib/sanitize";

const SignupSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(8).max(120),
  callSign: z
    .string()
    .min(3)
    .max(24)
    .regex(/^[a-z0-9_]+$/i, "Letters, numbers, underscores only"),
  cefrLevel: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]).default("B1"),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = SignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }
  const { email, password, callSign, cefrLevel } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: email.toLowerCase() }, { callSign: callSign.toLowerCase() }] },
    select: { id: true, email: true, callSign: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: existing.email === email.toLowerCase() ? "Email already in use" : "Call sign taken" },
      { status: 409 },
    );
  }

  const passwordHash = await hashPassword(password);
  // First user becomes ADMIN (bootstrap).
  const count = await prisma.user.count();
  const role = count === 0 ? "ADMIN" : "USER";

  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      passwordHash,
      callSign: callSign.toLowerCase(),
      displayName: sanitizeText(callSign, 24),
      cefrLevel,
      role,
    },
  });

  await createSession(user.id);
  return NextResponse.json({ ok: true, user: { id: user.id, callSign: user.callSign, role: user.role } });
}
