"use client";

import { Command } from "cmdk";
import { ArrowUpRight, CornerDownLeft, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PALETTE_EVENT } from "./events";

type Item = { t: string; h: string; s: string; k: "page" | "file" | "notice" | "action" };

const isExternal = (href: string) => /^https?:\/\//.test(href) || href.startsWith("tel:") || href.startsWith("/wp-content/");

/**
 * Ctrl/Cmd + K (or "/"): searches every page, notice and document title (BRIEF.md §4).
 * The index is a static JSON file fetched the first time the palette opens, so it costs nothing on load.
 */
export function CommandPalette({ actions, initialOpen = false }: { actions: Item[]; initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<Item[] | null>(null);
  const router = useRouter();

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "/" && !typing && !open) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener(PALETTE_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(PALETTE_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open || index) return;
    fetch("/search-index.json")
      .then((r) => r.json() as Promise<Item[]>)
      .then(setIndex)
      .catch(() => setIndex([]));
  }, [open, index]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const go = useCallback(
    (item: Item) => {
      setOpen(false);
      if (isExternal(item.h)) window.open(item.h, item.h.startsWith("tel:") ? "_self" : "_blank", "noopener");
      else router.push(item.h);
    },
    [router],
  );

  const pages = useMemo(() => (index ?? []).filter((i) => i.k === "page"), [index]);
  const files = useMemo(() => (index ?? []).filter((i) => i.k === "file"), [index]);
  const q = query.trim();

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Search MREM"
      loop
      className="palette"
      overlayClassName="palette-overlay"
      contentClassName="palette-content"
      filter={(value, search, keywords) => {
        const hay = (value + " " + (keywords?.join(" ") ?? "")).toLowerCase();
        const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
        if (!terms.every((t) => hay.includes(t))) return 0;
        const title = value.toLowerCase();
        return title.startsWith(terms[0]) ? 1 : title.includes(terms[0]) ? 0.8 : 0.5;
      }}
    >
      <div className="palette-input-row">
        <Command.Input value={query} onValueChange={setQuery} placeholder="Search pages, notices and documents" className="palette-input" />
        <kbd className="palette-esc">Esc</kbd>
      </div>
      <Command.List className="palette-list" data-lenis-prevent>
        <Command.Empty className="palette-empty">
          {index === null ? "Loading the index…" : `Nothing matches “${q}”. Try a department, a notice or a document name.`}
        </Command.Empty>
        <Command.Group heading="Do it now" className="palette-group">
          {actions.map((a) => (
            <Row key={a.t} item={a} onSelect={go} />
          ))}
        </Command.Group>
        {q ? (
          <>
            <Command.Group heading="Pages" className="palette-group">
              {pages.map((p) => (
                <Row key={p.h} item={p} onSelect={go} />
              ))}
            </Command.Group>
            <Command.Group heading="Documents" className="palette-group">
              {files.map((f) => (
                <Row key={f.h} item={f} onSelect={go} />
              ))}
            </Command.Group>
          </>
        ) : null}
      </Command.List>
      <div className="palette-foot" aria-hidden>
        <span>
          <kbd>↑</kbd> <kbd>↓</kbd> to move
        </span>
        <span>
          <kbd>
            <CornerDownLeft size={11} strokeWidth={2} />
          </kbd>{" "}
          to open
        </span>
        <span className="ml-auto">{index ? `${index.length} pages and documents` : ""}</span>
      </div>
    </Command.Dialog>
  );
}

function Row({ item, onSelect }: { item: Item; onSelect: (i: Item) => void }) {
  const ext = isExternal(item.h);
  return (
    <Command.Item value={`${item.t} ${item.h}`} keywords={[item.s]} onSelect={() => onSelect(item)} className="palette-item">
      {item.k === "file" ? <FileText aria-hidden size={16} strokeWidth={1.5} className="shrink-0 text-bone-faint" /> : null}
      <span className="min-w-0 flex-1 truncate">{item.t}</span>
      <span className="palette-meta">
        {item.s}
        {ext && item.k !== "file" ? <ArrowUpRight aria-hidden size={13} strokeWidth={1.75} /> : null}
      </span>
    </Command.Item>
  );
}
