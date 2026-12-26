"use client";

import { Brain, Check, Pencil, Pin, Plus, Search, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, blob, bouncy, boxOf, button, card, focusRing, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { fieldBox, Toggle } from "@/registry/mei/fields/fields";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: one row for each memory.
 * chips: short pills that flow around each other.
 * cards: notes in a grid.
 * gooey: drops that melt together where they meet.
 * glass: a see-through card.
 */
export type MemoryManagerVariant = "default" | "chips" | "cards" | "gooey" | "glass";
export type Memory = {
  id: string;
  text: string;
  /** Where it comes from or when it was kept, such as "Yesterday". */
  note?: string;
  /** Pinned ones come first. */
  pinned?: boolean;
};

export type MemoryManagerProps = {
  memories: Memory[];
  /** Forgets one. It can't be brought back, unless you keep it. */
  onForget: (id: string) => void;
  /** Lets people change the words of one. */
  onEdit?: (id: string, text: string) => void;
  /** Lets people write one themselves. */
  onAdd?: (text: string) => void;
  /** Lets people pin the important ones. */
  onPin?: (id: string, pinned: boolean) => void;
  /** Whether anything is remembered at all. */
  enabled?: boolean;
  /** Shows a switch that turns remembering on and off. */
  onEnabledChange?: (on: boolean) => void;
  title?: string;
  /** How big the memories and letters are. */
  size?: Size;
  variant?: MemoryManagerVariant;
  /** Any CSS color for the pins, the switch and the button. */
  color?: string;
  className?: string;
};

/** What an AI remembers about you, to read, correct and forget. */
export function MemoryManager({ memories, onForget, onEdit, onAdd, onPin, enabled = true, onEnabledChange, title = "Memory", variant = "default", size, color, className }: MemoryManagerProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [query, setQuery] = useState("");
  const [fresh, setFresh] = useState("");
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const move = reduce ? still : spring;
  const gooey = variant === "gooey";
  const pills = variant === "chips" || gooey;
  const cards = variant === "cards";
  const wanted = query.trim().toLowerCase();
  const shown = memories.filter(({ text }) => text.toLowerCase().includes(wanted)).toSorted((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  const save = () => {
    if (!editing) return;
    const text = editing.text.trim();
    if (text && text !== memories.find((one) => one.id === editing.id)?.text) onEdit?.(editing.id, text);
    setEditing(null);
  };

  return (
    <section aria-label={title} style={{ ...tint(color), ...sized(size) }} className={cn("@container flex w-full min-w-0 flex-col overflow-hidden text-sm", boxOf(variant), className)}>
      {gooey && !reduce && <Goo id={id} blur={5} />}
      <header className="flex shrink-0 items-center gap-3 border-b border-border p-3">
        <Brain aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <h3 className="font-medium">{title}</h3>
        <Roll value={memories.length} className="rounded-full bg-foreground/8 px-2 text-xs leading-5 text-muted-foreground" />
        <label className={cn(fieldBox, "ml-auto flex w-40 min-w-24 shrink items-center gap-2 focus-within:ring-2 focus-within:ring-ring")}><Search aria-hidden className="size-4 shrink-0 text-muted-foreground" /><input type="search" aria-label="Find a memory" placeholder="Find" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full min-w-0 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden" /></label>
        {onEnabledChange && <Toggle on={enabled} onChange={onEnabledChange} label="Remember things" />}
      </header>
      <motion.ul initial={false} animate={{ opacity: enabled ? 1 : 0.45 }} transition={{ duration: reduce ? 0 : 0.2 }} className={cn("min-h-0 flex-1 overflow-y-auto", pills ? "flex flex-wrap content-start gap-2 p-3.5" : cards ? "grid content-start gap-2.5 p-3 @lg:grid-cols-2 @3xl:grid-cols-3" : "p-1.5", gooey && "gap-x-0.5 gap-y-1", thinScroll)}>
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((memory) => {
            const edits = editing?.id === memory.id;
            const asks = asking === memory.id;
            return (
              <motion.li
                key={memory.id}
                layout={reduce ? false : "position"}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8, filter: "blur(8px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0, transition: still } : { opacity: 0, scale: 1.14, y: -10, filter: "blur(14px)", transition: { duration: 0.42, ease: "easeOut" } }}
                transition={reduce ? still : gooey ? bouncy : spring}
                className={cn("group/memory relative min-w-0", pills ? "max-w-full" : cards ? ["flex flex-col rounded-xl p-3.5", card] : "flex items-center gap-2 rounded-xl px-2.5 py-2 transition-colors hover:bg-foreground/5")}
              >
                {gooey && <span aria-hidden className="absolute -inset-1.5" style={reduce ? undefined : { filter: `url(#${id})` }}><span className={cn("absolute inset-1.5 rounded-full", blob)} /><motion.span initial={reduce ? false : { scale: 0 }} animate={{ scale: memory.pinned ? 1 : 0 }} transition={reduce ? still : bouncy} className="absolute top-0 left-3 size-4 rounded-full bg-[color-mix(in_oklab,var(--foreground)_9%,var(--card))]" /></span>}
                <div className={cn("relative flex min-w-0 flex-1 gap-1", pills ? "h-9 items-center rounded-full pr-1 pl-3.5" : cards ? "flex-col" : "items-center", variant === "chips" && "border border-border bg-card")}>
                  {edits ? (
                    <input autoFocus aria-label="Memory" value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} onBlur={save} onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") { e.stopPropagation(); setEditing(null); } }} className={cn("min-w-0 flex-1 rounded-md bg-foreground/8 px-2 py-1 ring-2 ring-(--tint,var(--ring)) outline-none max-sm:text-base", pills && "w-72 max-w-full rounded-full")} />
                  ) : (
                    <p className={cn("min-w-0 flex-1", pills ? "truncate" : "text-pretty")}>{memory.text}{memory.note && !pills && <span className={cn("text-xs text-muted-foreground", cards ? "mt-1.5 block" : "ml-2")}>{memory.note}</span>}</p>
                  )}
                  <span className={cn("flex shrink-0 items-center", cards && "-mb-1.5 -ml-1.5 pt-1.5")}>
                    {asks ? (
                      <motion.span key="ask" initial={reduce ? false : { opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={move} className="flex items-center gap-1">
                        <button type="button" autoFocus onClick={() => { setAsking(null); onForget(memory.id); }} onKeyDown={(e) => e.key === "Escape" && setAsking(null)} className={cn("h-7 cursor-pointer rounded-lg bg-red-600 px-2.5 text-xs font-medium text-white hover:bg-red-700", pills && "rounded-full", focusRing)}>Forget</button>
                        <button type="button" aria-label="Keep it" onClick={() => setAsking(null)} className={cn(iconButton, pills && "rounded-full")}><X /></button>
                      </motion.span>
                    ) : (
                      <>
                        {onPin && <button type="button" aria-label={`Pin: ${memory.text}`} aria-pressed={!!memory.pinned} onClick={() => onPin(memory.id, !memory.pinned)} className={cn(iconButton, pills && "rounded-full", !memory.pinned && !pills && "opacity-0 group-focus-within/memory:opacity-100 group-hover/memory:opacity-100 pointer-coarse:opacity-100")}><motion.span initial={false} animate={{ rotate: memory.pinned ? 0 : 40 }} transition={reduce ? still : bouncy} className="flex"><Pin className={cn(memory.pinned && "fill-(--tint,var(--foreground)) text-(--tint,var(--foreground))")} /></motion.span></button>}
                        {onEdit && !edits && <button type="button" aria-label={`Change: ${memory.text}`} onClick={() => setEditing({ id: memory.id, text: memory.text })} className={cn(iconButton, pills && "hidden group-focus-within/memory:grid group-hover/memory:grid pointer-coarse:grid rounded-full", !pills && "opacity-0 group-focus-within/memory:opacity-100 group-hover/memory:opacity-100 pointer-coarse:opacity-100")}><Pencil /></button>}
                        <button type="button" aria-label={`Forget: ${memory.text}`} onClick={() => setAsking(memory.id)} className={cn(iconButton, pills && "rounded-full", !pills && "opacity-0 group-focus-within/memory:opacity-100 group-hover/memory:opacity-100 pointer-coarse:opacity-100")}>{pills ? <X /> : <Trash2 />}</button>
                      </>
                    )}
                  </span>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {!shown.length && <li className="col-span-full w-full py-8 text-center text-muted-foreground">{memories.length ? "Nothing like that is remembered" : "Nothing is remembered yet"}</li>}
      </motion.ul>
      {onAdd && (
        <form onSubmit={(e) => { e.preventDefault(); if (!fresh.trim()) return; onAdd(fresh.trim()); setFresh(""); }} className="flex shrink-0 gap-2 border-t border-border p-2.5">
          <input aria-label="Something to remember" placeholder="Something to remember" disabled={!enabled} value={fresh} onChange={(e) => setFresh(e.target.value)} className={cn(fieldBox, "h-9 disabled:opacity-50", focusRing)} />
          <button type="submit" disabled={!enabled || !fresh.trim()} className={cn(button, accent)}><motion.span key={memories.length} aria-hidden initial={reduce ? false : { rotate: -90 }} animate={{ rotate: 0 }} transition={move} className="flex">{fresh.trim() ? <Check /> : <Plus />}</motion.span>Keep</button>
        </form>
      )}
    </section>
  );
}
