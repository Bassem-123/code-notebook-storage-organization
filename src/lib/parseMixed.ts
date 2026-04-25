// Extract code blocks from mixed text. Supports fenced ``` blocks; if none found,
// returns the whole text as a single snippet with no notes.

export type ExtractedBlock = { code: string; language?: string; notes?: string };

export function extractCodeBlocks(input: string): ExtractedBlock[] {
  const text = input.trim();
  if (!text) return [];

  const fenceRe = /```([a-zA-Z0-9+#._-]*)\n?([\s\S]*?)```/g;
  const matches: { lang: string; code: string; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = fenceRe.exec(text)) !== null) {
    matches.push({ lang: m[1] || "", code: m[2].trim(), start: m.index, end: m.index + m[0].length });
  }

  if (matches.length === 0) {
    return [{ code: text }];
  }

  const blocks: ExtractedBlock[] = [];
  let cursor = 0;
  for (let i = 0; i < matches.length; i++) {
    const before = text.slice(cursor, matches[i].start).trim();
    const afterIdx = i === matches.length - 1 ? text.length : matches[i + 1].start;
    const after = text.slice(matches[i].end, afterIdx).trim();
    const notes = [before, after].filter(Boolean).join("\n\n").trim();
    blocks.push({
      code: matches[i].code,
      language: matches[i].lang || undefined,
      notes: notes || undefined,
    });
    cursor = matches[i].end;
  }
  return blocks.filter((b) => b.code.length > 0);
}

const EXT_TO_LANG: Record<string, string> = {
  js: "javascript", jsx: "jsx", ts: "typescript", tsx: "tsx",
  py: "python", rb: "ruby", go: "go", rs: "rust",
  java: "java", cs: "csharp", cpp: "cpp", cc: "cpp", c: "c",
  php: "php", swift: "swift", kt: "kotlin",
  sql: "sql", sh: "bash", bash: "bash", zsh: "bash",
  json: "json", yml: "yaml", yaml: "yaml",
  html: "html", css: "css", md: "markdown", txt: "text",
};

export function langFromFilename(name: string): string | undefined {
  const ext = name.split(".").pop()?.toLowerCase();
  return ext ? EXT_TO_LANG[ext] : undefined;
}
