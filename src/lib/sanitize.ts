import DOMPurify from "isomorphic-dompurify";

// Strip all HTML — we render user content as plain text, never as HTML.
// This keeps the XSS surface area minimal.
export function sanitizeText(input: string, maxLength = 5000): string {
  if (typeof input !== "string") return "";
  const cleaned = DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true,
  });
  return cleaned.trim().slice(0, maxLength);
}

const HASHTAG_RE = /#([A-Za-z][A-Za-z0-9_]{0,31})/g;

export function extractHashtags(text: string): string[] {
  const tags = new Set<string>();
  for (const m of text.matchAll(HASHTAG_RE)) {
    tags.add(m[1].toLowerCase());
  }
  return [...tags];
}
