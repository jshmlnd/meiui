"use client";

import { ArrowDown, ArrowUp, CaseSensitive, ChevronRight, Regex, Replace, ReplaceAll, Search, WholeWord, X } from "lucide-react";
import { animate, motion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { boxOf, focusRing, glass, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { fieldBox } from "@/registry/mei/fields/fields";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a bar above the text.
 * popover: a small card that floats over the text.
 * sidebar: every hit in a list beside the text.
 * gooey: a drop that swims from hit to hit.
 * glass: a see-through bar over the text.
 */
export type FindAndReplaceVariant = "default" | "popover" | "sidebar" | "gooey" | "glass";
export type FindOptions = {
  /** "Tea" is not "tea". */
  matchCase?: boolean;
  /** "tea" is not in "steam". */
  wholeWord?: boolean;
  /** What is searched for is a regular expression. */
  regex?: boolean;
};
export type Match = { start: number; end: number };

export type FindAndReplaceProps = {
  text?: string;
  /** The text to search. */
  defaultText?: string;
  /** Something was replaced or typed. */
  onTextChange?: (text: string) => void;
  /** What it searches for at first. */
  defaultQuery?: string;
  defaultReplacement?: string;
  /** Shows the second field, which replaces. */
  replacing?: boolean;
  /** Can be searched, and not changed. */
  readOnly?: boolean;
  /** What the text is, read by screen readers. */
  label?: string;
  /** How big the fields and letters are. */
  size?: Size;
  variant?: FindAndReplaceVariant;
  /** Any CSS color for the hits. */
  color?: string;
  /** Also gives the text its height. */
  className?: string;
};

const MOST = 2000;
const patternOf = (query: string, { matchCase, wholeWord, regex }: FindOptions) => {
  const source = regex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // \b knows only plain letters, so words are told apart by any letter, digit or _
  return new RegExp(wholeWord ? `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])` : source, `gmu${matchCase ? "" : "i"}`);
};
/** Where the text has what is searched for, or null for a regular expression that can't be read. */
// shortcut: a regular expression runs on the page, so a cruel one can hold it up. Run it in a worker if strangers write them.
export function findMatches(text: string, query: string, options: FindOptions = {}): Match[] | null {
  if (!query) return [];
  try {
    const found: Match[] = [];
    for (const hit of text.matchAll(patternOf(query, options))) {
      if (hit[0]) found.push({ start: hit.index, end: hit.index + hit[0].length });
      if (found.length === MOST) break;
    }
    return found;
  } catch {
    return null;
  }
}
/** The text with one hit replaced, or all of them. In a regular expression, $1 is its first group and $& the whole hit. */
export function replaceMatches(text: string, query: string, replacement: string, options: FindOptions = {}, only?: number) {
  let i = -1;
  return text.replace(patternOf(query, options), (hit: string, ...rest: unknown[]) => {
    if (!hit || (++i !== only && only !== undefined)) return hit;
    if (!options.regex) return replacement;
    const groups = rest.slice(0, rest.findIndex((one) => typeof one === "number")) as (string | undefined)[];
    return replacement.replace(/\$([$&]|\d)/g, (all, key: string) => (key === "$" ? "$" : key === "&" ? hit : Number(key) >= 1 && Number(key) <= groups.length ? (groups[Number(key) - 1] ?? "") : all));
  });
}

/** Finds words in a text and replaces them, one by one or all at once. */
export function FindAndReplace({ text, defaultText = "", onTextChange, defaultQuery = "", defaultReplacement = "", replacing = true, readOnly = false, label = "Text", variant = "default", size, color, className }: FindAndReplaceProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultText);
  const [query, setQuery] = useState(defaultQuery);
  const [instead, setInstead] = useState(defaultReplacement);
  const [options, setOptions] = useState<FindOptions>({});
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(replacing);
  const [jumps, setJumps] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const words = text ?? own;
  const found = useMemo(() => findMatches(words, query, options), [words, query, options]);
  const hits = found ?? [];
  const now = Math.min(at, Math.max(0, hits.length - 1));
  const gooey = variant === "gooey";
  const side = variant === "sidebar";
  const floats = variant === "popover" || variant === "glass";
  const move = reduce ? still : spring;

  // the ring sits on the hit, which only the page can say the place of
  useEffect(() => {
    const box = scroller.current;
    const place = () => {
      const hit = box?.querySelector<HTMLElement>("[data-now]");
      for (const el of [ring.current, drop.current]) {
        if (!el) continue;
        if (!hit) { el.style.opacity = "0"; continue; }
        const first = el.style.opacity !== "1";
        const to = { x: hit.offsetLeft - 2, y: hit.offsetTop - 2, width: hit.offsetWidth + 4, height: hit.offsetHeight + 4 };
        el.style.opacity = "1";
        animate(el, to, first || reduce ? still : el === drop.current ? { type: "spring", stiffness: 120, damping: 16 } : { type: "spring", stiffness: 420, damping: 26 });
      }
    };
    place();
    const watch = new ResizeObserver(place);
    if (box) watch.observe(box);
    return () => watch.disconnect();
  }, [now, words, query, options, reduce, gooey]);
  useEffect(() => {
    const box = scroller.current;
    const hit = box?.querySelector<HTMLElement>("[data-now]");
    if (!box || !hit || !jumps) return;
    if (hit.offsetTop < box.scrollTop + 60 || hit.offsetTop > box.scrollTop + box.clientHeight - 40) box.scrollTo?.({ top: hit.offsetTop - box.clientHeight / 2, behavior: reduce ? "auto" : "smooth" });
  }, [now, jumps, reduce]);

  const go = (next: number) => {
    if (!hits.length) return;
    setAt((next + hits.length) % hits.length);
    setJumps(jumps + 1);
  };
  const write = (next: string) => {
    if (readOnly) return;
    setOwn(next);
    onTextChange?.(next);
  };
  const replace = (all: boolean) => {
    if (!hits.length || readOnly) return;
    write(replaceMatches(words, query, instead, options, all ? undefined : now));
    if (all) return setAt(0);
    // what was put in can match again, so it goes on behind it
    const added = replaceMatches(words, query, instead, options, now).length - words.length;
    const next = findMatches(replaceMatches(words, query, instead, options, now), query, options) ?? [];
    const after = next.findIndex(({ start }) => start >= hits[now].end + added);
    setAt(Math.max(0, after));
    setJumps(jumps + 1);
  };
  const option = (key: keyof FindOptions, name: string, icon: React.ReactNode) => <button type="button" aria-label={name} title={name} aria-pressed={!!options[key]} onClick={() => { setOptions({ ...options, [key]: !options[key] }); setAt(0); }} className={cn(iconButton, "size-6 rounded-md", options[key] && "bg-[color-mix(in_oklab,var(--tint,var(--foreground))_18%,transparent)] text-foreground")}>{icon}</button>;
  const tools = (
    <search className={cn("block shrink-0 space-y-1.5 p-2", side ? "" : floats ? cn("absolute top-3 right-3 z-10 w-[min(calc(100%-1.5rem),24rem)] rounded-xl", variant === "glass" ? glass : "border border-border bg-popover shadow-2xl shadow-black/30") : "border-b border-border")}>
      <div className="flex items-center gap-1">
        {!readOnly && <button type="button" aria-expanded={open} aria-label="Replace" onClick={() => setOpen(!open)} className={iconButton}><motion.span initial={false} animate={{ rotate: open ? 90 : 0 }} transition={move} className="flex"><ChevronRight /></motion.span></button>}
        <div className={cn(fieldBox, "flex min-w-0 flex-1 items-center gap-1 pr-1 focus-within:ring-2 focus-within:ring-ring", !found && "border-destructive")}>
          <Search aria-hidden className="mr-1 size-4 shrink-0 text-muted-foreground @max-sm:hidden" />
          <input aria-label="Find" placeholder="Find" value={query} aria-invalid={!found} onChange={(e) => { setQuery(e.target.value); setAt(0); setJumps(jumps + 1); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); go(now + (e.shiftKey ? -1 : 1)); } if (e.key === "Escape" && query) { e.stopPropagation(); setQuery(""); } }} className="w-full min-w-0 bg-transparent outline-none" />
          {option("matchCase", "Match case", <CaseSensitive />)}{option("wholeWord", "Whole word", <WholeWord />)}{option("regex", "Regular expression", <Regex />)}
        </div>
        {!side && <span role="status" className="flex w-16 shrink-0 justify-center text-xs text-muted-foreground">{!query ? "" : !found ? "Can't read" : !hits.length ? "None" : <span className="flex"><Roll value={now + 1} />&nbsp;of&nbsp;<Roll value={hits.length === MOST ? `${MOST}+` : hits.length} /></span>}</span>}
        <button type="button" aria-label="Previous hit" disabled={!hits.length} onClick={() => go(now - 1)} className={iconButton}><ArrowUp /></button>
        <button type="button" aria-label="Next hit" disabled={!hits.length} onClick={() => go(now + 1)} className={iconButton}><ArrowDown /></button>
      </div>
      {!readOnly && (
        <Fold open={open}>
          <div className="flex items-center gap-1 p-0.5 pl-8">
            <input aria-label="Replace with" placeholder="Replace with" value={instead} onChange={(e) => setInstead(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); replace(e.ctrlKey || e.metaKey); } }} className={cn(fieldBox, "flex-1", focusRing)} />
            <button type="button" aria-label="Replace this one" title="Replace this one" disabled={!hits.length} onClick={() => replace(false)} className={iconButton}><Replace /></button>
            <button type="button" aria-label="Replace all" title="Replace all" disabled={!hits.length} onClick={() => replace(true)} className={iconButton}><ReplaceAll /></button>
          </div>
        </Fold>
      )}
    </search>
  );
  const parts: React.ReactNode[] = [];
  let from = 0;
  hits.forEach(({ start, end }, i) => {
    parts.push(words.slice(from, start));
    parts.push(<mark key={i} data-now={i === now ? "" : undefined} className={cn("rounded-[3px] text-inherit transition-colors duration-200", i === now ? "bg-transparent text-(--hit-ink)" : "bg-[color-mix(in_oklab,var(--hit)_28%,transparent)]")}>{words.slice(start, end)}</mark>);
    from = end;
  });
  parts.push(words.slice(from), "​");
  const letters = "block w-full p-4 text-base leading-7 break-words whitespace-pre-wrap";

  return (
    <div style={{ ...tint(color), ...sized(size), "--hit": "var(--tint, #FACC15)", "--hit-ink": "var(--tint-ink, #1C1917)" } as React.CSSProperties} className={cn("@container relative h-80 w-full min-w-0 overflow-hidden text-sm", boxOf(variant), className)}>
      <div className={cn("flex h-full min-h-0 flex-col", side && "@xl:flex-row")}>
      {!side && tools}
      <div ref={scroller} className={cn("min-h-0 min-w-0 flex-1 overflow-y-auto", floats && "pt-22", thinScroll)}>
        <div className="relative min-h-full">
          <span aria-hidden className="pointer-events-none absolute inset-0" style={gooey && !reduce ? { filter: `url(#${id})` } : undefined}>
            {gooey && !reduce && <Goo id={id} blur={4} />}
            {gooey && !reduce && <span ref={drop} className="absolute top-0 left-0 scale-75 rounded-full bg-(--hit) opacity-0" />}
            <span ref={ring} className={cn("absolute top-0 left-0 bg-(--hit) opacity-0", gooey ? "rounded-full" : "rounded-md shadow-md shadow-black/20")} />
          </span>
          {/* the same words behind the field, which carry the marks */}
          <div aria-hidden className={cn(letters, "relative")}>{parts}</div>
          <textarea aria-label={label} readOnly={readOnly} value={words} onChange={(e) => write(e.target.value)} spellCheck={false} className={cn(letters, "absolute inset-0 h-full resize-none overflow-hidden bg-transparent text-transparent caret-foreground outline-none selection:bg-[color-mix(in_oklab,var(--foreground)_22%,transparent)]")} />
        </div>
      </div>
      {side && (
        <aside aria-label="Hits" className="flex min-h-0 flex-col border-border @max-xl:order-first @max-xl:max-h-1/2 @max-xl:border-b @xl:w-72 @xl:shrink-0 @xl:border-l">
          {tools}
          <p role="status" className="flex items-center gap-1 px-3.5 pb-1.5 text-xs text-muted-foreground">{!found ? "This expression can't be read" : <><Roll value={hits.length} /> {hits.length === 1 ? "hit" : "hits"}</>}</p>
          <ul className={cn("min-h-0 flex-1 overflow-y-auto px-1.5 pb-1.5", thinScroll)}>
            {hits.slice(0, 200).map(({ start, end }, i) => (
              <motion.li key={`${i} ${start}`} initial={reduce ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ ...move, delay: reduce ? 0 : Math.min(i, 10) * 0.02 }} className="group/hit relative">
                {i === now && <motion.span aria-hidden layoutId={reduce ? undefined : `${id}hit`} transition={move} className="absolute inset-0 rounded-lg bg-foreground/8" />}
                <button type="button" aria-current={i === now || undefined} onClick={() => go(i)} className={cn("relative block w-full cursor-pointer truncate rounded-lg py-1.5 pr-8 pl-2 text-left text-muted-foreground", focusRing, "focus-visible:ring-inset")}>{words.slice(Math.max(0, start - 14), start).replace(/\s+/g, " ")}<b className="rounded-[3px] bg-[color-mix(in_oklab,var(--hit)_32%,transparent)] font-medium text-foreground">{words.slice(start, end)}</b>{words.slice(end, end + 40).replace(/\s+/g, " ")}</button>
                {!readOnly && open && <button type="button" aria-label={`Replace hit ${i + 1}`} title="Replace" onClick={() => write(replaceMatches(words, query, instead, options, i))} className={cn(iconButton, "absolute top-1/2 right-1 size-6 -translate-y-1/2 opacity-0 group-hover/hit:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100")}><Replace /></button>}
              </motion.li>
            ))}
            {query && found && !hits.length && <li className="flex flex-col items-center gap-2 py-8 text-muted-foreground"><X aria-hidden className="size-5" />Nothing found</li>}
          </ul>
        </aside>
      )}
      </div>
    </div>
  );
}
