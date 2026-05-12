import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const AUDIO_TYPES = new Set([
  "audio/webm",
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB

export class UploadError extends Error {}

function extFor(mime: string): string {
  switch (mime) {
    case "image/png": return "png";
    case "image/jpeg": return "jpg";
    case "image/webp": return "webp";
    case "image/gif": return "gif";
    case "audio/webm": return "webm";
    case "audio/mpeg":
    case "audio/mp3": return "mp3";
    case "audio/mp4": return "m4a";
    case "audio/ogg": return "ogg";
    case "audio/wav":
    case "audio/x-wav": return "wav";
    default: return "bin";
  }
}

async function persist(kind: "images" | "audio", file: File): Promise<string> {
  const dir = path.join(UPLOAD_ROOT, kind);
  await mkdir(dir, { recursive: true });
  const id = randomBytes(12).toString("hex");
  const ext = extFor(file.type);
  const filename = `${id}.${ext}`;
  const buf = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, filename), buf);
  return `/uploads/${kind}/${filename}`;
}

export async function saveImage(file: File): Promise<string> {
  if (!IMAGE_TYPES.has(file.type)) {
    throw new UploadError("Unsupported image type");
  }
  if (file.size > MAX_IMAGE_BYTES) throw new UploadError("Image too large (max 5MB)");
  return persist("images", file);
}

export async function saveAudio(file: File): Promise<string> {
  if (!AUDIO_TYPES.has(file.type)) {
    throw new UploadError("Unsupported audio type");
  }
  if (file.size > MAX_AUDIO_BYTES) throw new UploadError("Audio too large (max 15MB)");
  return persist("audio", file);
}
