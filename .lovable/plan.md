
# Code Notebook Web App — Plan

A sleek, local-first code notebook. No accounts. Snippets and notebooks live in the browser. AI handles language detection, breakdowns, and tutoring.

## What you'll get

- **Notebooks sidebar** — create, rename, delete notebooks with custom titles. Active notebook stays highlighted. Collapsible to an icon rail.
- **Dashboard of snippet cards** — clean grid of snippet cards inside the active notebook. Each card shows title, language badge, preview, tags, and actions.
- **Add snippet flow** — modal with three input modes:
  1. Paste raw code
  2. Upload one or more files (`.txt` plus common code extensions: `.js .ts .tsx .py .rb .go .rs .java .cs .cpp .c .php .swift .kt .sql .sh .json .yml .html .css .md`)
  3. Paste mixed text containing code + explanation — the parser extracts code blocks (fenced ``` or heuristic) and stores explanation as notes
- **Smart Parsing (AI)** — on save, an edge function:
  - Detects programming language
  - Generates: short title, tags, what the code does, key use cases, a practical example, and a one-line summary
  - Returns structured JSON via tool calling
- **Snippet detail view** — opens in a side sheet / dedicated page:
  - Syntax-highlighted code (Shiki or `react-syntax-highlighter` with Prism, indigo-accented theme matched to light/dark)
  - **Copy Code** button (with copied toast)
  - Tabs: *Breakdown*, *Use cases*, *Example*, *AI Tutor*
  - **AI Tutor** tab — on demand, calls AI for optimization tips, common pitfalls, and learning path suggestions
- **Powerful search bar** — top of dashboard. Filters across title, code, language, tags, breakdown text. Live filtering with debounced input. `Cmd/Ctrl+K` shortcut opens it focused.
- **Dark / light mode toggle** — top-right, persisted in localStorage. Code theme switches with it.
- **Responsive UX** — sidebar collapses to icon rail on tablet, becomes a Sheet drawer on mobile. Cards reflow 1/2/3 columns.

## Visual direction

Modern indigo accent on a minimal base.
- Primary: indigo `247 84% 60%` (light) / `243 75% 68%` (dark)
- Neutral surfaces, subtle 1px borders, generous spacing, Inter for UI, JetBrains Mono for code
- Smooth fade/slide transitions on cards and sheets
- All colors as HSL tokens in `index.css`; semantic Tailwind tokens in `tailwind.config.ts`

## Screens

```text
┌────────────┬────────────────────────────────────────────┐
│ Notebooks  │ [Search........]   [+ New snippet] [☼/☾]   │
│ • All      │────────────────────────────────────────────│
│ • Algos ●  │ ┌──────────┐ ┌──────────┐ ┌──────────┐     │
│ • React    │ │ Title    │ │ Title    │ │ Title    │     │
│ • SQL      │ │ ts • tag │ │ py • tag │ │ sql • tag│     │
│ + New nb   │ │ preview… │ │ preview… │ │ preview… │     │
│            │ └──────────┘ └──────────┘ └──────────┘     │
└────────────┴────────────────────────────────────────────┘
```

Snippet detail (sheet from right):

```text
[← back]  Title                          [Copy code]
[language badge]  [tags]
┌─ Code (highlighted, scrollable) ──────────────────┐
└───────────────────────────────────────────────────┘
[ Breakdown | Use cases | Example | AI Tutor ]
```

## Technical details

**Stack additions**
- Lovable Cloud (enabled) — only to host edge functions; no DB, no auth
- Lovable AI Gateway via two edge functions:
  - `parse-snippet` — language detect + structured breakdown (tool calling, `google/gemini-3-flash-preview`)
  - `tutor-snippet` — optimization & learning tips (called on demand from AI Tutor tab)
- Client libs: `react-syntax-highlighter` (Prism), `react-markdown`, `zod` (validate AI JSON), `sonner` toasts, `lucide-react` icons

**Local storage model** (in `localStorage`, wrapped in a small store)
```ts
type Snippet = {
  id: string;
  notebookId: string;
  title: string;
  language: string;
  code: string;
  notes?: string;          // explanation extracted from mixed text
  tags: string[];
  summary: string;
  breakdown: string;       // markdown
  useCases: string[];
  example: string;         // markdown / code
  tutor?: { tips: string[]; pitfalls: string[]; learn: string[] };
  createdAt: number;
};
type Notebook = { id: string; title: string; createdAt: number };
```

**Parsing pipeline**
1. User pastes/uploads → split into one or more snippets (fenced-block detection for mixed text; one snippet per file for uploads)
2. For each snippet, call `parse-snippet` edge function with code + optional notes
3. Edge function calls Lovable AI with a structured tool schema → returns `{language, title, tags, summary, breakdown, useCases, example}`
4. Save to localStorage and render card

**Edge function shape**
- Validates input length (max ~20k chars), handles 429/402, surfaces friendly toast errors
- `verify_jwt = false` in `supabase/config.toml` (no auth in app)

**Search**
- In-memory filter over snippets in the active notebook (or All), matching title/tags/language/code/breakdown, case-insensitive, debounced 150ms

**Theme**
- `next-themes`-style toggle (custom hook), `class="dark"` on `<html>`, persisted
- Two Prism themes (light + dark) swapped via the same flag

**Files to create**
- `src/pages/Index.tsx` — layout shell with `SidebarProvider`, header (search + add + theme toggle), grid
- `src/components/AppSidebar.tsx`, `NotebookList.tsx`, `SnippetCard.tsx`, `SnippetGrid.tsx`
- `src/components/AddSnippetDialog.tsx` — tabs for Paste / Upload / Mixed text
- `src/components/SnippetSheet.tsx` — detail view with tabs
- `src/components/AITutorPanel.tsx`
- `src/components/ThemeToggle.tsx`, `src/hooks/useTheme.ts`
- `src/lib/store.ts` — localStorage CRUD for notebooks/snippets
- `src/lib/parseMixed.ts` — fenced-code extraction
- `src/lib/highlight.tsx` — syntax highlighter wrapper
- `supabase/functions/parse-snippet/index.ts`
- `supabase/functions/tutor-snippet/index.ts`
- Update `src/index.css` and `tailwind.config.ts` with indigo design tokens
- Update `src/pages/Index.tsx` (replace placeholder)

## Out of scope (for v1)

- Accounts / cloud sync (you chose local-only — easy to add later)
- Sharing snippets via URL
- Editing code in a full editor (we display + copy; edits happen by re-creating the snippet)
- Auto-title/tagging beyond what Smart Parsing already returns
- Chat-with-snippet

Reply with **go** (or any tweaks) and I'll build it.
