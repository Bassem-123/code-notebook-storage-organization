import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search, Sparkles, BookOpen } from "lucide-react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { AppSidebar } from "@/components/AppSidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SnippetCard } from "@/components/SnippetCard";
import { SnippetSheet } from "@/components/SnippetSheet";
import { AddSnippetDialog } from "@/components/AddSnippetDialog";
import { store, type Notebook, type Snippet } from "@/lib/store";

const Index = () => {
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [openAdd, setOpenAdd] = useState(false);
  const [openSnippet, setOpenSnippet] = useState<Snippet | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Bootstrap from localStorage
  useEffect(() => {
    setNotebooks(store.getNotebooks());
    setSnippets(store.getSnippets());
  }, []);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim().toLowerCase()), 150);
    return () => clearTimeout(t);
  }, [query]);

  // Cmd/Ctrl+K focuses search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const countByNotebook = useMemo(() => {
    const m: Record<string, number> = {};
    for (const s of snippets) m[s.notebookId] = (m[s.notebookId] ?? 0) + 1;
    return m;
  }, [snippets]);

  const filtered = useMemo(() => {
    let list = activeId ? snippets.filter((s) => s.notebookId === activeId) : snippets;
    if (debounced) {
      list = list.filter((s) => {
        const hay = [
          s.title, s.code, s.language, s.summary, s.breakdown,
          ...(s.tags || []),
        ].join(" ").toLowerCase();
        return hay.includes(debounced);
      });
    }
    return list;
  }, [snippets, activeId, debounced]);

  const refreshAll = () => {
    setNotebooks(store.getNotebooks());
    setSnippets(store.getSnippets());
  };

  const activeNotebookTitle = activeId
    ? notebooks.find((n) => n.id === activeId)?.title
    : "All snippets";

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar
          notebooks={notebooks}
          activeId={activeId}
          countByNotebook={countByNotebook}
          totalCount={snippets.length}
          onSelect={setActiveId}
          onCreate={(title) => {
            const nb = store.createNotebook(title);
            setNotebooks(store.getNotebooks());
            setActiveId(nb.id);
          }}
          onRename={(id, title) => { store.renameNotebook(id, title); setNotebooks(store.getNotebooks()); }}
          onDelete={(id) => {
            store.deleteNotebook(id);
            if (activeId === id) setActiveId(null);
            refreshAll();
          }}
        />

        <div className="flex-1 flex flex-col min-w-0">
          {/* Top bar */}
          <header className="sticky top-0 z-20 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
            <div className="flex items-center gap-2 px-3 sm:px-5 h-14">
              <SidebarTrigger className="shrink-0" />
              <div className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground min-w-0">
                <BookOpen className="h-3.5 w-3.5" />
                <span className="truncate">{activeNotebookTitle}</span>
              </div>

              <div className="relative flex-1 max-w-xl mx-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search snippets, languages, tags…"
                  className="w-full h-9 rounded-full border border-input bg-secondary/50 pl-9 pr-16 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:bg-background transition"
                />
                <kbd className="absolute right-2 top-1/2 -translate-y-1/2 hidden sm:inline-flex items-center gap-0.5 rounded border bg-background px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                  ⌘K
                </kbd>
              </div>

              <div className="flex items-center gap-2">
                <Button onClick={() => setOpenAdd(true)} size="sm" className="gap-1.5 shadow-glow">
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">New snippet</span>
                </Button>
                <ThemeToggle />
              </div>
            </div>
          </header>

          {/* Content */}
          <main className="flex-1 px-3 sm:px-5 py-5">
            {snippets.length === 0 ? (
              <EmptyState onAdd={() => setOpenAdd(true)} />
            ) : filtered.length === 0 ? (
              <NoResults query={debounced} onClear={() => setQuery("")} />
            ) : (
              <>
                <div className="flex items-end justify-between mb-4">
                  <div>
                    <h1 className="text-xl font-semibold tracking-tight">{activeNotebookTitle}</h1>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {filtered.length} snippet{filtered.length === 1 ? "" : "s"}
                      {debounced && ` matching “${debounced}”`}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filtered.map((s) => (
                    <SnippetCard
                      key={s.id}
                      snippet={s}
                      notebookTitle={!activeId ? notebooks.find((n) => n.id === s.notebookId)?.title : undefined}
                      onOpen={() => setOpenSnippet(s)}
                      onDelete={() => { store.deleteSnippet(s.id); refreshAll(); }}
                    />
                  ))}
                </div>
              </>
            )}
          </main>
        </div>

        <AddSnippetDialog
          open={openAdd}
          onOpenChange={setOpenAdd}
          notebooks={notebooks}
          activeNotebookId={activeId}
          onCreated={() => refreshAll()}
        />

        <SnippetSheet
          snippet={openSnippet}
          onClose={() => setOpenSnippet(null)}
          onUpdated={(s) => { setOpenSnippet(s); refreshAll(); }}
        />
      </div>
    </SidebarProvider>
  );
};

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-6">
      <div className="h-16 w-16 rounded-2xl gradient-primary flex items-center justify-center text-white shadow-glow mb-5">
        <Sparkles className="h-7 w-7" />
      </div>
      <h2 className="text-2xl font-semibold tracking-tight">Your code, beautifully organised</h2>
      <p className="text-muted-foreground mt-2 max-w-md">
        Paste raw code, upload files, or drop in mixed text — Smart Parsing detects the language and writes a full AI breakdown for every snippet.
      </p>
      <Button onClick={onAdd} className="mt-6 gap-1.5 shadow-glow">
        <Plus className="h-4 w-4" /> Add your first snippet
      </Button>
      <div className="mt-10 grid sm:grid-cols-3 gap-4 max-w-2xl text-left">
        {[
          { t: "Smart Parsing", d: "AI detects language and explains the code with use cases." },
          { t: "AI Tutor", d: "Optimization tips, pitfalls, and what to learn next." },
          { t: "Local & private", d: "Notebooks live in your browser. No account needed." },
        ].map((f) => (
          <div key={f.t} className="rounded-lg border bg-card p-4">
            <div className="text-sm font-medium">{f.t}</div>
            <div className="text-xs text-muted-foreground mt-1">{f.d}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NoResults({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20">
      <Search className="h-8 w-8 text-muted-foreground" />
      <h2 className="mt-4 text-lg font-semibold">No snippets found</h2>
      <p className="text-sm text-muted-foreground mt-1">
        Nothing matches “{query}” here.
      </p>
      <Button variant="outline" size="sm" onClick={onClear} className="mt-4">Clear search</Button>
    </div>
  );
}

export default Index;
