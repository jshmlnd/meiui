"use client";

import { Search, Star, WandSparkles, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, blob, bouncy, boxOf, button, card, focusRing, glass, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { fieldBox } from "@/registry/mei/fields/fields";
import { Glide, litFill, litInk } from "@/registry/mei/glide/glide";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: cards in a grid.
 * list: one row for each prompt.
 * palette: short lines, to go through with the arrow keys.
 * gooey: a liquid mark flows to the group you pick.
 * glass: see-through cards.
 */
export type PromptLibraryVariant = "default" | "list" | "palette" | "gooey" | "glass";
export type LibraryPrompt = {
  id: string;
  title: string;
  /** The prompt. {{topic}} becomes a field called topic. */
  text: string;
  /** Prompts with the same group share a tab. */
  group?: string;
  icon?: React.ReactNode;
};

export type PromptLibraryProps = {
  prompts: LibraryPrompt[];
  /** A prompt was sent off, with its fields filled in. */
  onUse: (text: string, prompt: LibraryPrompt) => void;
  favorites?: string[];
  /** The ids of the prompts with a star. They come first. */
  defaultFavorites?: string[];
  onFavoritesChange?: (ids: string[]) => void;
  useLabel?: string;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the cards and letters are. */
  size?: Size;
  variant?: PromptLibraryVariant;
  /** Any CSS color for the picked group, the stars and the button. */
  color?: string;
  className?: string;
};

const SLOT = /\{\{\s*([^{}]+?)\s*\}\}/g;
/** The names of the fields in a prompt, each once. */
export const promptFields = (text: string) => [...new Set([...text.matchAll(SLOT)].map(([, name]) => name))];
/** The prompt with its fields filled in. Fields without a value stay as they are. */
export const fillPrompt = (text: string, values: Record<string, string>) => text.replace(SLOT, (all, name: string) => values[name]?.trim() || all);

/** Prompts to find, fill in and send. The one you press flies down into the box. */
export function PromptLibrary({ prompts, onUse, favorites, defaultFavorites = [], onFavoritesChange, useLabel = "Use prompt", label = "Prompts", variant = "default", size, color, className }: PromptLibraryProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const [own, setOwn] = useState(defaultFavorites);
  const [open, setOpen] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const starred = favorites ?? own;
  const move = reduce ? still : spring;
  const gooey = variant === "gooey";
  const rows = variant === "list" || variant === "palette";
  const chosen = prompts.find((prompt) => prompt.id === open);
  const groups = ["All", ...new Set(prompts.flatMap((prompt) => prompt.group ?? []))];
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = prompts
    .filter((prompt) => (group === "All" || prompt.group === group) && words.every((word) => `${prompt.title} ${prompt.text}`.toLowerCase().includes(word)))
    .toSorted((a, b) => Number(starred.includes(b.id)) - Number(starred.includes(a.id)));
  const fields = chosen ? promptFields(chosen.text) : [];
  const missing = fields.some((name) => !values[name]?.trim());
  const pick = (prompt: LibraryPrompt) => {
    setValues({});
    setOpen(prompt.id);
  };
  const use = () => {
    if (!chosen || missing) return;
    onUse(fillPrompt(chosen.text, values), chosen);
    setOpen(null);
  };
  const star = (one: string) => {
    const next = starred.includes(one) ? starred.filter((other) => other !== one) : [...starred, one];
    setOwn(next);
    onFavoritesChange?.(next);
  };

  return (
    <section ref={box} aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("@container relative flex w-full min-w-0 flex-col overflow-hidden text-sm", boxOf(variant), className)}>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border p-2.5">
        <label className={cn(fieldBox, "flex w-full items-center gap-2 focus-within:ring-2 focus-within:ring-ring @lg:w-52")}><Search aria-hidden className="size-4 shrink-0 text-muted-foreground" /><input type="search" aria-label="Find a prompt" placeholder="Find" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key !== "ArrowDown") return; e.preventDefault(); box.current?.querySelector<HTMLElement>("[data-prompt]")?.focus(); }} className="w-full min-w-0 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden" /></label>
        {groups.length > 1 && (
          <div role="group" aria-label="Groups" className="relative flex max-w-full gap-0.5 overflow-x-auto [scrollbar-width:none]">
            <Glide on={group} gooey={gooey && !reduce} className="rounded-full" />
            {groups.map((name) => <button key={name} type="button" data-glide={name} aria-pressed={group === name} onClick={() => setGroup(name)} className={cn("relative h-8 cursor-pointer rounded-full px-3 font-medium whitespace-nowrap transition-colors", group === name ? [litInk, litFill, "in-data-glided:bg-transparent"] : "text-muted-foreground hover:text-foreground", focusRing, "focus-visible:ring-inset")}>{name}</button>)}
          </div>
        )}
      </div>
      <ul className={cn("min-h-0 flex-1 overflow-y-auto", rows ? "p-1.5" : "grid content-start gap-2.5 p-2.5 @lg:grid-cols-2 @3xl:grid-cols-3", variant === "list" && "space-y-1", thinScroll)}>
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((prompt, i) => {
            const flying = open === prompt.id;
            const on = starred.includes(prompt.id);
            return (
              <motion.li key={prompt.id} layout={reduce ? false : "position"} initial={reduce ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: reduce ? 1 : 0.94, transition: { duration: reduce ? 0 : 0.1 } }} transition={{ ...move, delay: reduce ? 0 : Math.min(i, 9) * 0.02 }} className="group/prompt relative">
                <span aria-hidden className={cn("absolute inset-0 rounded-xl border transition-colors", flying ? "border-dashed border-foreground/25" : "border-transparent")} />
                {!flying && <motion.span aria-hidden layoutId={reduce ? undefined : `${id}${prompt.id}`} transition={move} style={{ borderRadius: 12 }} className={cn("absolute inset-0", rows ? "bg-transparent group-hover/prompt:bg-foreground/6 group-focus-within/prompt:bg-foreground/6" : [variant === "glass" ? "border border-foreground/12 bg-card/50" : gooey ? blob : card, "group-hover/prompt:border-foreground/25"])} />}
                <button
                  type="button"
                  data-prompt=""
                  aria-pressed={flying}
                  onClick={() => pick(prompt)}
                  onKeyDown={(e) => {
                    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
                    if (!step) return;
                    e.preventDefault();
                    const all = [...(box.current?.querySelectorAll<HTMLElement>("[data-prompt]") ?? [])];
                    (all[i + step] ?? (step < 0 ? box.current?.querySelector<HTMLElement>("input") : null))?.focus();
                  }}
                  className={cn("relative flex w-full cursor-pointer rounded-xl text-left transition-opacity", rows ? "items-center gap-3 py-2 pr-11 pl-3" : "h-full flex-col gap-1.5 p-3.5", variant === "palette" && "py-1.5", flying && "opacity-40", focusRing, "focus-visible:ring-inset")}
                >
                  <span className={cn("flex items-center gap-2 font-medium [&_svg]:size-4", rows ? "shrink-0" : "pr-7")}>{prompt.icon && <span aria-hidden className="flex text-muted-foreground">{prompt.icon}</span>}{prompt.title}</span>
                  <span className={cn("text-muted-foreground", rows ? "min-w-0 flex-1 truncate" : "line-clamp-3 text-xs leading-relaxed")}>{prompt.text.split(SLOT).map((part, k) => (k % 2 ? <span key={k} className="rounded bg-foreground/8 px-1 text-foreground">{part}</span> : part))}</span>
                </button>
                <button type="button" aria-label={`Star ${prompt.title}`} aria-pressed={on} onClick={() => star(prompt.id)} className={cn(iconButton, "absolute right-2", rows ? "top-1/2 -translate-y-1/2" : "top-2.5", !on && "opacity-0 group-hover/prompt:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100")}>
                  <motion.span key={String(on)} initial={reduce ? false : { scale: 0.5, rotate: -72 }} animate={{ scale: 1, rotate: 0 }} transition={reduce ? still : bouncy} className="flex"><Star className={cn(on && "fill-(--tint,#F59E0B) text-(--tint,#F59E0B)")} /></motion.span>
                </button>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {!shown.length && <li className="col-span-full py-8 text-center text-muted-foreground">No prompt found</li>}
      </ul>
      <AnimatePresence>
        {chosen && (
          <motion.form
            key={chosen.id}
            aria-label={chosen.title}
            exit={{ opacity: 0, y: reduce ? 0 : 30, transition: { duration: reduce ? 0 : 0.14 } }}
            onSubmit={(e) => { e.preventDefault(); use(); }}
            onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(null); } }}
            className="absolute inset-x-2.5 bottom-2.5 z-10"
          >
            <motion.span aria-hidden layoutId={reduce ? undefined : `${id}${chosen.id}`} transition={reduce ? still : { ...spring, stiffness: 280, damping: 26 }} style={{ borderRadius: 18 }} className={cn("absolute inset-0 shadow-2xl shadow-black/25", variant === "glass" ? cn(glass, "bg-card/85") : card, "border-foreground/20")} />
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduce ? 0 : 0.2, delay: reduce ? 0 : 0.14 }} className="relative p-3.5">
              <div className="flex items-start gap-2">
                <p className="max-h-32 min-w-0 flex-1 overflow-y-auto leading-7">
                  {chosen.text.split(SLOT).map((part, i, all) => {
                    if (i % 2 === 0) return <span key={i}>{part}</span>;
                    // a field that comes up again only shows what is typed in the first
                    const first = all.findIndex((one, k) => k % 2 === 1 && one === part) === i;
                    if (!first) return <span key={i} className="font-medium text-(--tint,var(--foreground))">{values[part]?.trim() || part}</span>;
                    return <input key={i} autoFocus={i === 1} aria-label={part} placeholder={part} value={values[part] ?? ""} onChange={(e) => setValues({ ...values, [part]: e.target.value })} className={cn("mx-0.5 h-6 max-w-full min-w-20 rounded-md border-b-2 border-(--tint,var(--foreground)) bg-foreground/6 px-1.5 field-sizing-content outline-none placeholder:text-muted-foreground focus:bg-foreground/10 max-sm:text-base")} />;
                  })}
                </p>
                <button type="button" aria-label="Put it back" onClick={() => setOpen(null)} className={iconButton}><X /></button>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-3"><span className="text-xs text-muted-foreground">{missing ? "Fill in what is missing" : "Ready"}</span><button type="submit" autoFocus={!fields.length} disabled={missing} className={cn(button, accent, "h-8")}><WandSparkles aria-hidden />{useLabel}</button></div>
            </motion.div>
          </motion.form>
        )}
      </AnimatePresence>
    </section>
  );
}
