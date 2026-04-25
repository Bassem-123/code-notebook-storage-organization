// Local-first store backed by localStorage.
// All notebooks and snippets live here; no server persistence.

export type Snippet = {
  id: string;
  notebookId: string;
  title: string;
  language: string;
  code: string;
  notes?: string;
  tags: string[];
  summary: string;
  breakdown: string;
  useCases: string[];
  example: string;
  tutor?: { tips: string[]; pitfalls: string[]; learn: string[] };
  createdAt: number;
};

export type Notebook = {
  id: string;
  title: string;
  createdAt: number;
};

const NB_KEY = "codex.notebooks.v1";
const SN_KEY = "codex.snippets.v1";

const uid = () =>
  (typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota errors */
  }
}

export const store = {
  getNotebooks(): Notebook[] {
    return read<Notebook[]>(NB_KEY, []);
  },
  getSnippets(): Snippet[] {
    return read<Snippet[]>(SN_KEY, []);
  },
  saveNotebooks(list: Notebook[]) {
    write(NB_KEY, list);
  },
  saveSnippets(list: Snippet[]) {
    write(SN_KEY, list);
  },
  createNotebook(title: string): Notebook {
    const nb: Notebook = { id: uid(), title: title.trim() || "Untitled", createdAt: Date.now() };
    const all = [...this.getNotebooks(), nb];
    this.saveNotebooks(all);
    return nb;
  },
  renameNotebook(id: string, title: string) {
    const all = this.getNotebooks().map((n) => (n.id === id ? { ...n, title: title.trim() || n.title } : n));
    this.saveNotebooks(all);
  },
  deleteNotebook(id: string) {
    this.saveNotebooks(this.getNotebooks().filter((n) => n.id !== id));
    this.saveSnippets(this.getSnippets().filter((s) => s.notebookId !== id));
  },
  createSnippet(s: Omit<Snippet, "id" | "createdAt">): Snippet {
    const snippet: Snippet = { ...s, id: uid(), createdAt: Date.now() };
    this.saveSnippets([snippet, ...this.getSnippets()]);
    return snippet;
  },
  updateSnippet(id: string, patch: Partial<Snippet>) {
    const all = this.getSnippets().map((s) => (s.id === id ? { ...s, ...patch } : s));
    this.saveSnippets(all);
  },
  deleteSnippet(id: string) {
    this.saveSnippets(this.getSnippets().filter((s) => s.id !== id));
  },
};

export { uid };
