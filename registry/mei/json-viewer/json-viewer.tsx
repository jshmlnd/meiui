"use client";

import { Check, ChevronRight, ChevronsDownUp, ChevronsUpDown, Copy, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { boxOf, focusRing, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { colorize, InkLine } from "@/registry/mei/code-ink/code-ink";
import { fieldBox } from "@/registry/mei/fields/fields";
import { Glide, litInk } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a tree whose branches unfold.
 * columns: every press opens the next column.
 * raw: the text itself, with colors and line numbers.
 * gooey: a tree with a liquid mark that flows along.
 * glass: a tree on a see-through card.
 */
export type JsonViewerVariant = "default" | "columns" | "raw" | "gooey" | "glass";

export type JsonViewerProps = {
  /** What to show: objects, lists, text, numbers, true, false and null. */
  data: unknown;
  /** What the outermost part is called. */
  name?: string;
  /** How many levels are open at first. */
  depth?: number;
  /** Shows a field that finds keys and values, and opens the way to them. */
  search?: boolean;
  /** The copy button of a value was pressed: its path, such as data.users[0].name, and the value. */
  onCopy?: (path: string, value: unknown) => void;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the rows and letters are. */
  size?: Size;
  variant?: JsonViewerVariant;
  /** Any CSS color for the row you are in and for values that change. */
  color?: string;
  className?: string;
};

type Key = string | number;
type Node = { id: string; path: Key[]; value: unknown; count: number; branch: boolean };
const isBranch = (value: unknown): value is object => typeof value === "object" && value !== null && !(value instanceof Date);
const kids = (value: unknown): [Key, unknown][] => (Array.isArray(value) ? value.map((one, i) => [i, one]) : isBranch(value) ? Object.entries(value) : []);
const idOf = (path: Key[]) => JSON.stringify(path);
/** Such as data.users[0]["full name"]. */
export const pathOf = (name: string, path: Key[]) => path.reduce<string>((all, key) => all + (typeof key === "number" ? `[${key}]` : /^[A-Za-z_$][\w$]*$/.test(key) ? `.${key}` : `[${JSON.stringify(key)}]`), name);
const words = (value: unknown) => (Array.isArray(value) ? `${value.length} ${value.length === 1 ? "item" : "items"}` : isBranch(value) ? `${Object.keys(value).length} ${Object.keys(value).length === 1 ? "key" : "keys"}` : typeof value === "string" ? JSON.stringify(value) : value instanceof Date ? value.toISOString() : String(value));
const ink = (value: unknown) => (typeof value === "string" ? "text-emerald-700 dark:text-emerald-300" : typeof value === "number" ? "text-amber-700 dark:text-amber-300" : typeof value === "boolean" ? "text-violet-700 dark:text-violet-300" : "text-muted-foreground");

/** Every part of the data, from the top down. `into` says which branches to walk into. */
function walk(value: unknown, into: (node: Node) => boolean, path: Key[] = [], out: Node[] = []): Node[] {
  const node = { id: idOf(path), path, value, count: kids(value).length, branch: isBranch(value) };
  out.push(node);
  if (node.branch && into(node)) for (const [key, one] of kids(value)) walk(one, into, [...path, key], out);
  return out;
}

/** A value that lights up when it changes. */
function Value({ value, lit }: { value: unknown; lit?: boolean }) {
  const reduce = useReducedMotion();
  const text = words(value);
  return (
    <span className="relative min-w-0 truncate">
      <AnimatePresence initial={false}>
        {!isBranch(value) && <motion.span key={text} aria-hidden initial={{ opacity: 0.55 }} animate={{ opacity: 0 }} exit={{ opacity: 0, transition: still }} transition={{ duration: reduce ? 0.6 : 1.4 }} className="absolute -inset-x-1 inset-y-0 rounded bg-(--tint,#F59E0B)" />}
      </AnimatePresence>
      <span className={cn("relative", !lit && ink(value))}>{text}</span>
    </span>
  );
}

function CopyValue({ onCopy, what }: { onCopy: () => void; what: string }) {
  const reduce = useReducedMotion();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={`Copy ${what}`}
      onClick={(e) => {
        e.stopPropagation();
        onCopy();
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
      className={cn("ml-auto grid size-6 shrink-0 cursor-pointer place-items-center rounded-md opacity-0 transition-opacity group-hover/node:opacity-70 group-focus/node:opacity-70 hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-70 [&_svg]:size-3.5", focusRing)}
    >
      <motion.span key={String(done)} initial={reduce ? false : { scale: 0.4 }} animate={{ scale: 1 }} transition={spring}>{done ? <Check /> : <Copy />}</motion.span>
    </button>
  );
}

/** Data to look through, with the way to every value. */
// shortcut: it draws every open row, so cut lists of thousands before you show them
export function JsonViewer({ data, name = "data", depth = 2, search = true, onCopy, label = "Data", variant = "default", size, color, className }: JsonViewerProps) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [level, setLevel] = useState(depth);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(idOf([]));
  const [trail, setTrail] = useState<Key[]>([]);
  const gooey = variant === "gooey";
  const raw = variant === "raw";
  const columns = variant === "columns";
  const move = reduce ? still : spring;
  const wanted = query.trim().toLowerCase();
  const isOpen = ({ id, path }: Node) => flipped[id] ?? path.length < level;
  const matches = (node: Node) => `${node.path.at(-1) ?? ""} ${node.branch ? "" : words(node.value)}`.toLowerCase().includes(wanted);
  // while searching, only what was found and the way to it
  const hits = wanted ? walk(data, () => true).filter(matches) : [];
  const way = new Set(hits.flatMap(({ path }) => path.map((_, i) => idOf(path.slice(0, i))).concat(idOf(path))));
  const nodes = wanted ? walk(data, ({ id }) => way.has(id)).filter(({ id }) => way.has(id)) : walk(data, isOpen);
  const stop = nodes.some(({ id }) => id === at) ? at : nodes[0]?.id;
  const copy = ({ path, value }: Pick<Node, "path" | "value">) => {
    navigator.clipboard?.writeText(typeof value === "string" ? value : JSON.stringify(value, null, 2)).catch(() => {});
    onCopy?.(pathOf(name, path), value);
  };
  const focus = (id?: string) => {
    if (id === undefined) return;
    setAt(id);
    box.current?.querySelector<HTMLElement>(`[data-node="${CSS.escape(id)}"]`)?.focus();
  };
  const row = cn("group/node relative flex h-7 w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-lg pr-1 text-left font-mono text-xs", focusRing, "focus-visible:ring-inset");
  const branches = kids(data).length > 0;
  const text = raw ? (JSON.stringify(data, null, 2) ?? "undefined") : "";

  return (
    <div ref={box} style={{ ...tint(color), ...sized(size) }} className={cn("flex w-full min-w-0 flex-col overflow-hidden text-sm", boxOf(variant), className)}>
      <div className="flex shrink-0 items-center gap-1.5 border-b border-border p-2">
        {search && !raw && !columns ? (
          <label className={cn(fieldBox, "flex items-center gap-2 focus-within:ring-2 focus-within:ring-ring")}>
            <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <input type="search" aria-label="Find keys and values" placeholder="Find" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full min-w-0 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden" />
            {wanted && <span role="status" className="shrink-0 text-xs text-muted-foreground tabular-nums">{hits.length} found</span>}
          </label>
        ) : (
          <span className="min-w-0 flex-1 truncate px-1.5 font-mono text-xs text-muted-foreground">{columns ? pathOf(name, trail) : name}</span>
        )}
        {!raw && !columns && branches && (
          <>
            <button type="button" aria-label="Open all" title="Open all" onClick={() => { setFlipped({}); setLevel(Infinity); }} className={iconButton}><ChevronsUpDown /></button>
            <button type="button" aria-label="Close all" title="Close all" onClick={() => { setFlipped({}); setLevel(1); }} className={iconButton}><ChevronsDownUp /></button>
          </>
        )}
        <button type="button" aria-label="Copy everything" title="Copy everything" onClick={() => copy({ path: [], value: data })} className={iconButton}><Copy /></button>
      </div>
      {raw ? (
        <pre tabIndex={0} aria-label={label} className={cn("min-h-0 flex-1 overflow-auto py-2.5 font-mono text-xs leading-5 outline-none", thinScroll)}>
          {colorize(text, "json").map((line, i) => (
            <motion.span key={i} initial={reduce ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ ...move, delay: reduce ? 0 : Math.min(i, 30) * 0.012 }} className="flex w-max min-w-full pr-4 hover:bg-foreground/5">
              <span aria-hidden className="w-10 shrink-0 pr-3 text-right text-muted-foreground/60 select-none">{i + 1}</span>
              <span><InkLine line={line} />{"\n"}</span>
            </motion.span>
          ))}
        </pre>
      ) : columns ? (
        <div role="group" aria-label={label} className={cn("flex min-h-0 flex-1 overflow-x-auto", thinScroll)}>
          <AnimatePresence initial={false} mode="popLayout">
            {Array.from({ length: trail.length + 1 }, (_, c) => {
              const path = trail.slice(0, c);
              const value = path.reduce<unknown>((inside, key) => (inside as Record<Key, unknown> | undefined)?.[key], data);
              const pickAt = (key: Key) => setTrail([...path, key]);
              return (
                <motion.div
                  key={idOf(path)}
                  ref={(el) => { if (el && c && c === trail.length) el.parentElement?.scrollTo?.({ left: el.parentElement.scrollWidth, behavior: reduce ? "auto" : "smooth" }); }}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: -36 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }}
                  transition={move}
                  className={cn("relative w-48 shrink-0 overflow-y-auto border-r border-border p-1.5 last:flex-1 last:border-r-0", thinScroll)}
                >
                  {isBranch(value) ? (
                    <ul className="relative">
                      <Glide on={trail[c] === undefined ? null : idOf([trail[c]])} axis="y" className="rounded-lg" />
                      {kids(value).map(([key, one], i, all) => {
                        const on = trail[c] === key;
                        return (
                          <li key={key} data-glide={idOf([key])} className="relative">
                            <button
                              type="button"
                              aria-current={on || undefined}
                              onClick={() => pickAt(key)}
                              onKeyDown={(e) => {
                                const column = e.currentTarget.closest("ul")!;
                                const to = { ArrowUp: column.querySelectorAll("button")[i - 1], ArrowDown: column.querySelectorAll("button")[i + 1] }[e.key] as HTMLElement | undefined;
                                if (e.key === "ArrowLeft") (column.parentElement!.previousElementSibling?.querySelector("[aria-current]") as HTMLElement | null)?.focus();
                                if (e.key === "ArrowRight" && on) column.parentElement!.nextElementSibling?.querySelector("button")?.focus();
                                if (!to || !all.length) return;
                                e.preventDefault();
                                to.focus();
                              }}
                              className={cn(row, "px-2", on && litInk)}
                            >
                              <span className="shrink-0 font-medium">{key}</span>
                              <span className={cn("ml-auto flex min-w-0", on && "opacity-75")}><Value value={one} lit={on} /></span>
                              {isBranch(one) && <ChevronRight aria-hidden className="size-3.5 shrink-0 opacity-60" />}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="space-y-2 p-1.5">
                      <p className="text-xs text-muted-foreground">{value === null ? "nothing" : typeof value === "boolean" ? "yes or no" : typeof value === "string" ? "text" : typeof value}</p>
                      <p className={cn("font-mono text-xs break-words whitespace-pre-wrap", ink(value))}>{words(value)}</p>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      ) : (
        <div role="tree" aria-label={label} className={cn("relative min-h-0 flex-1 overflow-auto p-1.5", thinScroll)}>
          <Glide on={stop} axis="y" gooey={gooey && !reduce} watch={nodes.map(({ id }) => id).join()} className={cn("inset-x-1.5 rounded-lg", !gooey && "bg-foreground/8")} />
          <AnimatePresence initial={false}>
            {nodes.map((node, i) => {
              const { id, path, value, branch, count } = node;
              const open = branch && (wanted ? way.has(id) && nodes[i + 1]?.path.length === path.length + 1 : isOpen(node));
              const key = path.at(-1);
              const toggle = () => branch && setFlipped({ ...flipped, [id]: !open });
              const lit = gooey && id === stop && !!color;
              return (
                <motion.div key={id} data-glide={id} initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0, x: -10 }} animate={{ height: "auto", opacity: 1, x: 0 }} exit={reduce ? { opacity: 0, transition: still } : { height: 0, opacity: 0 }} transition={reduce ? still : { ...spring, damping: 36 }} className="relative">
                  <div
                    role="treeitem"
                    data-node={id}
                    aria-level={path.length + 1}
                    aria-expanded={branch ? open : undefined}
                    aria-selected={id === stop}
                    tabIndex={id === stop ? 0 : -1}
                    onClick={() => { setAt(id); toggle(); }}
                    onFocus={() => setAt(id)}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return;
                      const parent = nodes.findLastIndex((one, k) => k < i && one.path.length < path.length);
                      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") return void copy(node);
                      const act = { ArrowUp: () => focus(nodes[i - 1]?.id), ArrowDown: () => focus(nodes[i + 1]?.id), Home: () => focus(nodes[0].id), End: () => focus(nodes.at(-1)!.id), ArrowRight: () => (branch && !open ? toggle() : branch && focus(nodes[i + 1]?.id)), ArrowLeft: () => (open && !wanted ? toggle() : focus(nodes[parent]?.id)), Enter: toggle, " ": toggle }[e.key];
                      if (!act) return;
                      e.preventDefault();
                      act();
                    }}
                    style={{ paddingLeft: `calc(var(--spacing) * ${1.5 + path.length * 4})` }}
                    className={cn(row, lit && litInk)}
                  >
                    {path.map((_, d) => <span key={d} aria-hidden style={{ left: `calc(var(--spacing) * ${3.5 + d * 4})` }} className="absolute inset-y-0 w-px bg-foreground/10" />)}
                    <motion.span aria-hidden initial={false} animate={{ rotate: open ? 90 : 0 }} transition={move} className={cn("flex size-4 shrink-0 items-center justify-center text-muted-foreground", !branch && "invisible", lit && "text-current")}><ChevronRight className="size-3.5" /></motion.span>
                    <span className={cn("shrink-0", typeof key === "number" && !lit && "text-muted-foreground")}>{key ?? name}<span className="opacity-50">:</span></span>
                    {branch ? <span className={cn("truncate", !lit && "text-muted-foreground")}>{Array.isArray(value) ? "[ ]" : "{ }"} <span className="opacity-70">{count ? words(value) : "empty"}</span></span> : <Value value={value} lit={lit} />}
                    <CopyValue what={pathOf(name, path)} onCopy={() => copy(node)} />
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {!nodes.length && <p className="py-8 text-center text-muted-foreground">Nothing found</p>}
        </div>
      )}
    </div>
  );
}
