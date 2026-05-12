// Seed dev data for English Hub.
// Run: npm run db:seed
import { PrismaClient } from "../src/generated/prisma";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding English Hub...");

  // Badges
  const badges = [
    { slug: "grammar-detective", name: "Grammar Detective", description: "Submitted 10 high-quality corrections.", icon: "search" },
    { slug: "top-translator", name: "Top Translator", description: "Translation challenge winner.", icon: "languages" },
    { slug: "audiophile", name: "Audiophile", description: "Uploaded 5 verified audio snippets.", icon: "audio-lines" },
    { slug: "debate-champion", name: "Debate Champion", description: "Won a Character Debate.", icon: "swords" },
    { slug: "founder", name: "Founder", description: "Among the first 10 users.", icon: "sparkles" },
  ];
  for (const b of badges) {
    await prisma.badge.upsert({
      where: { slug: b.slug },
      create: b,
      update: b,
    });
  }

  // Demo users (only if missing)
  const pw = await bcrypt.hash("password123", 10);
  const users = [
    { email: "admin@english.hub", callSign: "admin_ada", role: "ADMIN" as const, xp: 240, cefrLevel: "C2", verified: true },
    { email: "mod@english.hub", callSign: "mod_marcus", role: "MODERATOR" as const, xp: 180, cefrLevel: "C1", verified: true },
    { email: "ava@english.hub", callSign: "ava_writer", role: "USER" as const, xp: 120, cefrLevel: "B2", verified: false },
    { email: "leo@english.hub", callSign: "leo_linguist", role: "USER" as const, xp: 60, cefrLevel: "B1", verified: false },
    { email: "sara@english.hub", callSign: "sara_voice", role: "USER" as const, xp: 35, cefrLevel: "B2", verified: false },
  ];
  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      create: { ...u, passwordHash: pw, reading: 55, writing: 60, listening: 50, speaking: 45 },
      update: {},
    });
  }
  const ada = await prisma.user.findUniqueOrThrow({ where: { email: "admin@english.hub" } });
  const ava = await prisma.user.findUniqueOrThrow({ where: { email: "ava@english.hub" } });
  const leo = await prisma.user.findUniqueOrThrow({ where: { email: "leo@english.hub" } });

  // Founder badge for ada
  const founder = await prisma.badge.findUniqueOrThrow({ where: { slug: "founder" } });
  await prisma.userBadge.upsert({
    where: { userId_badgeId: { userId: ada.id, badgeId: founder.id } },
    create: { userId: ada.id, badgeId: founder.id },
    update: {},
  });

  // Sample posts
  const existing = await prisma.post.count();
  if (existing === 0) {
    const p1 = await prisma.post.create({
      data: {
        authorId: ava.id,
        body: "Quick grammar tip: 'whom' is the object form of 'who'. Use 'whom' when it's the object of a verb or preposition. #Grammar #Tip",
        hashtags: "grammar tip",
      },
    });
    await prisma.comment.create({
      data: {
        postId: p1.id,
        authorId: leo.id,
        body: "Suggested edit: in modern academic English, 'who' as object is now widely accepted in informal writing. Worth noting!",
        isCorrection: true,
      },
    });
    await prisma.like.create({ data: { postId: p1.id, userId: leo.id } });

    await prisma.post.create({
      data: {
        authorId: leo.id,
        body: "Anyone read Hamlet's 'To be, or not to be' soliloquy this week? Let's unpack 'slings and arrows of outrageous fortune'. #Literature #Shakespeare",
        hashtags: "literature shakespeare",
      },
    });
  }

  // Translation challenge for this week
  const weekOf = new Date();
  weekOf.setUTCHours(0, 0, 0, 0);
  weekOf.setUTCDate(weekOf.getUTCDate() - weekOf.getUTCDay()); // Sunday-start
  const existingChallenge = await prisma.translationChallenge.findFirst({
    where: { weekOf },
  });
  if (!existingChallenge) {
    await prisma.translationChallenge.create({
      data: {
        weekOf,
        sourceLang: "en",
        prompt:
          "Knowledge is of no value unless you put it into practice. — Anton Chekhov\n\nTranslate this aphorism into Arabic, preserving its rhetorical weight.",
        active: true,
      },
    });
  }

  // Debate prompt
  const dayOf = new Date();
  dayOf.setUTCHours(0, 0, 0, 0);
  const existingPrompt = await prisma.debatePrompt.findFirst({ where: { dayOf } });
  if (!existingPrompt) {
    await prisma.debatePrompt.create({
      data: {
        dayOf,
        title: "Hamlet vs Macbeth",
        description:
          "Two tragic heroes meet across centuries. Argue your character's moral stance on ambition, guilt, and fate. Keep your language at CEFR B2.",
        cefrLevel: "B2",
      },
    });
  }

  // Slang phrases
  const slangCount = await prisma.slangPhrase.count();
  if (slangCount === 0) {
    await prisma.slangPhrase.createMany({
      data: [
        { formal: "That is very impressive.", slang: "That's straight fire.", context: "praise" },
        { formal: "I understand completely.", slang: "I feel you.", context: "empathy" },
        { formal: "Let's go.", slang: "Let's bounce.", context: "leaving a place" },
        { formal: "He is a very confident person.", slang: "He's got main character energy.", context: "personality" },
        { formal: "I am exhausted.", slang: "I'm cooked.", context: "fatigue" },
        { formal: "I agree completely.", slang: "Facts. No cap.", context: "agreement" },
      ],
    });
  }

  // Tournament
  const tCount = await prisma.tournament.count();
  if (tCount === 0) {
    const starts = new Date(Date.now() + 1000 * 60 * 60 * 24 * 2);
    const ends = new Date(starts.getTime() + 1000 * 60 * 60 * 2);
    await prisma.tournament.create({
      data: {
        title: "Weekly Quiz Battle — Idioms & Phrasal Verbs",
        description:
          "Live 30-minute quiz testing your idioms and phrasal verbs. Top 3 win XP. Open to B1+ speakers.",
        cefrLevel: "B1",
        prizePool: 300,
        startsAt: starts,
        endsAt: ends,
        status: "UPCOMING",
      },
    });
    const live = new Date(Date.now() - 1000 * 60 * 30);
    const liveEnd = new Date(Date.now() + 1000 * 60 * 90);
    await prisma.tournament.create({
      data: {
        title: "Live Writing Sprint — Academic Abstracts",
        description: "Compose a 200-word academic abstract on a topic of your choice. Best entry wins.",
        cefrLevel: "B2",
        prizePool: 500,
        startsAt: live,
        endsAt: liveEnd,
        status: "LIVE",
      },
    });
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
