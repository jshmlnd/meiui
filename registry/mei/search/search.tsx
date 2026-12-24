"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Search as SearchIcon, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { field as dye } from "@/registry/mei/tint/tint";

/**
 * default: a field whose magnifier leans in on focus.
 * morph: a round button that stretches into a field while its magnifier turns into an X.
 * gooey: a field whose search button pulls off like a drop.
 * typewriter: a field that types out example searches.
 * panel: a field that grows into a list of suggestions.
 */
export type SearchVariant = "default" | "morph" | "gooey" | "typewriter" | "panel";

export type SearchProps = Omit<React.ComponentProps<"input">, "type" | "value" | "defaultValue" | "placeholder" | "ref"> & {
  variant?: SearchVariant;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called on Enter, by the gooey button, and when a suggestion is picked. */
  onSearch?: (value: string) => void;
  /** Typewriter only: give several to type them out in turn. */
  placeholder?: string | string[];
  /** What is being searched, read by screen readers. */
  label?: string;
  /** Panel only: what to pick from. Filtered as the visitor types. */
  suggestions?: string[];
  /** Panel only: shown when nothing matches. */
  emptyLabel?: string;
  /** Any CSS color for the magnifier and the edge while in use; the round button of gooey is filled with it. */
  color?: string;
  /** Merged onto the outer box. With morph, add justify-end to open towards the left. */
  className?: string;
};

const ROW = 40; // height of a suggestion
const still = { duration: 0 };
const spring = { type: "spring" as const, stiffness: 420, damping: 30 };
const round = "flex shrink-0 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring";
const hold = (e: React.MouseEvent) => e.preventDefault(); // pressing a button keeps the cursor in the field

/** Its ring rolls up while the handle grows into the first stroke of an X. */
function Glass({ crossed }: { crossed: boolean }) {
  const reduce = useReducedMotion();
  const move = reduce ? still : { type: "spring" as const, stiffness: 300, damping: 24 };
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="size-[18px]">
      <motion.circle cx={11} cy={11} r={7} initial={false} animate={{ pathLength: crossed ? 0 : 1, opacity: crossed ? 0 : 1 }} transition={reduce ? still : { duration: 0.24 }} />
      <motion.line initial={false} animate={crossed ? { x1: 6, y1: 6, x2: 18, y2: 18 } : { x1: 16, y1: 16, x2: 20.5, y2: 20.5 }} transition={move} />
      <motion.line x1={18} y1={6} x2={6} y2={18} initial={false} animate={{ pathLength: crossed ? 1 : 0, opacity: crossed ? 1 : 0 }} transition={reduce ? still : { duration: 0.2, delay: crossed ? 0.14 : 0 }} />
    </svg>
  );
}

/** Types a text, waits, deletes it and goes on to the next. */
function Typewriter({ texts }: { texts: string[] }) {
  const reduce = useReducedMotion();
  const [{ index, length, back }, set] = useState({ index: 0, length: 0, back: false });
  const text = texts[index % texts.length] ?? "";
  useEffect(() => {
    if (reduce) {
      // shows the first text and leaves it; not while rendering, since the server can't know about the setting
      const timer = setTimeout(() => set({ index: 0, length: texts[0].length, back: false }));
      return () => clearTimeout(timer);
    }
    const done = !back && length >= text.length;
    const timer = setTimeout(
      () => set(done ? { index, length, back: true } : back && length === 0 ? { index: index + 1, length: 0, back: false } : { index, length: length + (back ? -1 : 1), back }),
      done ? 1600 : back ? 28 : 70,
    );
    return () => clearTimeout(timer);
  }, [reduce, texts, text, index, length, back]);
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center overflow-hidden text-base whitespace-pre text-muted-foreground sm:text-sm">
      {text.slice(0, length)}
      <span className="ml-px h-[1.1em] w-0.5 animate-pulse rounded-full bg-foreground/60 motion-reduce:hidden" />
    </span>
  );
}

/** The part of a suggestion that was typed, in bold. */
function Match({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at < 0) return text;
  return <>{text.slice(0, at)}<b className="font-semibold text-foreground">{text.slice(at, at + query.length)}</b>{text.slice(at + query.length)}</>;
}

/** A search field. Escape clears it, Enter searches. */
export function Search({
  variant = "default", value, defaultValue = "", onValueChange, onSearch, placeholder = "Search", label = "Search", suggestions = [], emptyLabel = "No results",
  color, className, disabled, onFocus, onBlur, onKeyDown, onChange, ...props
}: SearchProps) {
  const reduce = useReducedMotion();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const [focused, setFocused] = useState(false);
  const [closed, setClosed] = useState(false); // panel: put away with Escape or by picking
  const [active, setActive] = useState(-1);
  const text = value ?? own;
  const query = text.trim();
  const move = reduce ? still : spring;

  const morph = variant === "morph";
  const panel = variant === "panel";
  const open = focused || !!text; // morph and gooey
  const listed = panel && focused && !closed && suggestions.length > 0;
  const found = suggestions.filter((s) => s.toLowerCase().includes(query.toLowerCase()));

  const write = (next: string) => {
    setOwn(next);
    setActive(-1);
    setClosed(false);
    onValueChange?.(next);
  };
  const clear = () => {
    write("");
    input.current?.focus();
  };
  const search = (what: string) => onSearch?.(what.trim());
  const pick = (what: string) => {
    write(what);
    setClosed(true);
    search(what);
  };

  const keys = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      if (listed && found[active] !== undefined) {
        e.preventDefault();
        pick(found[active]);
      } else {
        setClosed(true);
        search(text);
      }
    } else if (e.key === "Escape") {
      if (listed) setClosed(true);
      else if (text) write("");
      else if (morph) opener.current?.focus();
      else return;
      e.preventDefault();
    } else if (panel && (e.key === "ArrowDown" || e.key === "ArrowUp") && found.length) {
      e.preventDefault();
      setClosed(false);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i < 0 && step < 0 ? found.length - 1 : (i + step + found.length) % found.length));
    }
  };

  const hint = Array.isArray(placeholder) ? placeholder : [placeholder];
  const typed = variant === "typewriter";
  const field = (
    <span className="relative flex h-full min-w-0 flex-1 items-center">
      {typed && !text && <Typewriter key={hint.join("\n")} texts={hint} />}
      <input
        {...props}
        ref={input}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label={label}
        disabled={disabled}
        placeholder={typed ? undefined : hint[0]}
        value={text}
        onChange={(e) => {
          onChange?.(e);
          write(e.target.value);
        }}
        onFocus={(e) => {
          onFocus?.(e);
          setFocused(true);
          setClosed(false);
        }}
        onBlur={(e) => {
          onBlur?.(e);
          setFocused(false);
          setActive(-1);
        }}
        onKeyDown={keys}
        {...(morph && !open && { tabIndex: -1, "aria-hidden": true })}
        {...(panel && { role: "combobox", "aria-expanded": listed, "aria-controls": `${id}-list`, "aria-autocomplete": "list" as const, "aria-activedescendant": listed && active >= 0 ? `${id}-${active}` : undefined })}
        // 16px on phones, or iOS zooms in
        className="h-full w-full min-w-0 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed sm:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
    </span>
  );
  const glass = (
    <motion.span aria-hidden initial={false} animate={{ rotate: focused && !reduce ? [0, -18, 0] : 0, scale: focused && !reduce ? 1.1 : 1 }} transition={{ duration: 0.35 }} className={cn("flex shrink-0 transition-colors", focused ? "text-(color:--tint,var(--foreground))" : "text-muted-foreground")}>
      <SearchIcon className="size-[18px]" />
    </motion.span>
  );
  const wipe = (
    <AnimatePresence initial={false}>
      {text && !disabled && (
        <motion.button key="clear" type="button" aria-label="Clear" onMouseDown={hold} onClick={clear} initial={{ scale: reduce ? 1 : 0, rotate: reduce ? 0 : -90, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} exit={{ scale: reduce ? 1 : 0, opacity: 0 }} transition={move} className={cn(round, "size-7 bg-muted text-muted-foreground hover:text-foreground")}>
          <X aria-hidden className="size-3.5" />
        </motion.button>
      )}
    </AnimatePresence>
  );
  const box = cn("w-full max-w-sm", disabled && "opacity-50", className);

  if (morph)
    return (
      <div role="search" style={dye(color)} className={cn("flex", box)}>
        <motion.div
          initial={false}
          animate={{ width: open ? "100%" : "2.75rem" }}
          transition={reduce ? still : { type: "spring", stiffness: 320, damping: 27 }}
          className={cn("relative h-11 min-w-11 overflow-hidden rounded-full border bg-card transition-colors", focused ? "border-ring" : "border-border")}
        >
          <motion.div initial={false} animate={{ opacity: open ? 1 : 0, x: open || reduce ? 0 : 16 }} transition={reduce ? still : { duration: 0.2, delay: open ? 0.08 : 0 }} className={cn("absolute inset-y-0 right-11 left-4.5 flex", !open && "pointer-events-none")}>
            {field}
          </motion.div>
          <button
            ref={opener}
            type="button"
            disabled={disabled}
            aria-label={!open ? label : text ? "Clear" : "Close"}
            aria-expanded={open}
            onMouseDown={hold}
            onClick={() => (!open ? input.current?.focus() : text ? clear() : input.current?.blur())}
            className={cn(round, "absolute top-0 right-0 size-[42px] text-(color:--tint,var(--foreground)) focus-visible:ring-inset")}
          >
            <Glass crossed={open} />
          </button>
        </motion.div>
      </div>
    );

  if (variant === "gooey")
    return (
      <div role="search" style={dye(color)} className={cn("relative h-12", box)}>
        <svg aria-hidden className="absolute size-0">
          <filter id={id} x="-10%" y="-50%" width="120%" height="200%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </svg>
        <span aria-hidden className="absolute inset-0" style={{ filter: `url(#${id})` }}>
          <motion.span initial={false} animate={{ right: open ? 60 : 0 }} transition={reduce ? still : { type: "spring", stiffness: 190, damping: 15 }} className="absolute inset-y-0 left-0 rounded-full bg-muted" />
          <motion.span initial={false} animate={{ scale: open && !reduce ? [0.8, 1.12, 1] : open ? 1 : 0.8 }} transition={{ duration: reduce ? 0 : 0.5 }} className="absolute top-0 right-0 size-12 rounded-full bg-(--tint,var(--muted))" />
        </span>
        <motion.div initial={false} animate={{ right: open ? 70 : 50 }} transition={move} className="absolute inset-y-0 left-5 flex items-center gap-2">
          {field}
          {wipe}
        </motion.div>
        <button type="button" disabled={disabled} aria-label={label} onMouseDown={hold} onClick={() => (text ? search(text) : input.current?.focus())} className={cn(round, "absolute top-0 right-0 size-12 text-(color:--tint-ink,var(--foreground))")}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={text ? "go" : "look"} initial={{ opacity: 0, x: reduce ? 0 : -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduce ? 0 : 10 }} transition={reduce ? still : { duration: 0.16 }} className="flex">
              {text ? <ArrowRight aria-hidden className="size-[18px]" /> : <SearchIcon aria-hidden className="size-[18px]" />}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    );

  return (
    <div role="search" style={dye(color)} className={cn("relative h-12", box)}>
      <div
        className={cn(
          "absolute inset-x-0 top-0 overflow-hidden rounded-3xl border bg-card transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none",
          focused ? "border-ring ring-4 ring-ring/20" : "border-border",
          listed && "z-20 shadow-xl",
        )}
      >
        <div className="flex h-[46px] items-center gap-3 pr-2.5 pl-4">
          {glass}
          {field}
          {wipe}
        </div>
        <AnimatePresence initial={false}>
          {listed && (
            // the height is worked out, not measured: rows that come and go would make a measured one stop and jump
            <motion.div
              key="panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: found.length ? Math.min(found.length * ROW + 17, 256) : 64, opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={reduce ? still : { type: "spring", stiffness: 380, damping: 32, opacity: { duration: 0.18 } }}
              className="relative overflow-hidden"
            >
              <ul id={`${id}-list`} role="listbox" aria-label="Suggestions" className={cn("relative max-h-64 border-t border-border p-2 [scrollbar-width:thin]", found.length * ROW + 17 > 256 ? "overflow-y-auto overscroll-contain" : "overflow-hidden")}>
                <AnimatePresence mode="popLayout">
                  {found.map((s, i) => (
                    <motion.li
                      key={s}
                      id={`${id}-${i}`}
                      role="option"
                      aria-selected={i === active}
                      ref={i === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                      layout={reduce ? false : "position"}
                      initial={{ opacity: 0, y: reduce ? 0 : 14 }}
                      animate={{ opacity: 1, y: 0, transition: reduce ? still : { ...spring, delay: 0.04 + Math.min(i, 6) * 0.03 } }}
                      exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }}
                      transition={reduce ? still : spring}
                      onMouseDown={hold}
                      onPointerMove={() => setActive(i)}
                      onClick={() => pick(s)}
                      style={{ height: ROW }}
                      className="relative flex cursor-pointer items-center rounded-2xl text-sm text-muted-foreground"
                    >
                      {i === active && <motion.span layoutId={`${id}-row`} aria-hidden transition={reduce ? still : { type: "spring", stiffness: 600, damping: 42 }} className="absolute inset-0 rounded-2xl bg-muted" />}
                      <span className="relative truncate px-3"><Match text={s} query={query} /></span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              <p role="status" className={cn("pointer-events-none absolute inset-x-0 top-0 grid h-16 place-items-center text-sm text-muted-foreground transition-opacity duration-200 motion-reduce:transition-none", found.length ? "opacity-0" : "opacity-100")}>{!found.length && emptyLabel}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
