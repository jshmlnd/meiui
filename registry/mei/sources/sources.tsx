"use client";

import { ExternalLink } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { HoverCard } from "radix-ui";
import { createContext, useContext, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { colorOf } from "@/registry/mei/avatar/avatar";
import { blob, bouncy, card, focusRing, glass, spring, still } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { PopPanel } from "@/registry/mei/pop-panel/pop-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: numbered cards in a row.
 * stack: icons on top of each other, which fan out into a list.
 * list: rows with what each source says.
 * gooey: numbers that hang together like drops.
 * glass: see-through cards.
 */
export type SourcesVariant = "default" | "stack" | "list" | "gooey" | "glass";
export type Source = {
  title: string;
  url: string;
  /** What it says, in a sentence or two. */
  snippet?: string;
  /** Its picture. Without one it gets a letter: loading every site's own icon would tell those sites who reads this. */
  icon?: React.ReactNode;
};

export type SourcesProps = {
  /** In the order of their numbers. */
  sources: Source[];
  /** The answer, with Citation marks in it. They point to the sources below. */
  children?: React.ReactNode;
  /** What stands above the sources. */
  title?: string;
  /** How big the cards, marks and letters are. */
  size?: Size;
  variant?: SourcesVariant;
  /** Any CSS color for the numbers you point at. */
  color?: string;
  className?: string;
};

const Shared = createContext<{ sources: Source[]; near: number; setNear: (n: number) => void; variant: SourcesVariant; color?: string; size?: Size }>({ sources: [], near: 0, setNear: () => {}, variant: "default" });
/** Only addresses that open a page: no javascript: or data:. */
const link = (url: string) => {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" || protocol === "http:" ? { href: url, site: hostname.replace(/^www\./, "") } : { site: url };
  } catch {
    return { site: url };
  }
};

function Face({ source, className }: { source: Source; className?: string }) {
  const { site } = link(source.url);
  return <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center overflow-hidden rounded-full text-[calc(var(--text-xs)-2px)] font-semibold text-white [&_img]:size-full [&_svg]:size-3", source.icon != null && "bg-foreground/10 text-foreground", className)} style={source.icon != null ? undefined : { background: `color-mix(in oklab, ${colorOf(site)} 82%, black)` }}>{source.icon ?? site[0]?.toUpperCase()}</span>;
}

/** The number of a source, inside the answer. It shows the source when you point at it. */
export function Citation({ n, className }: { /** The number of the source, from 1. */ n: number; className?: string }) {
  const { sources, near, setNear, variant, color, size } = useContext(Shared);
  const [open, setOpen] = useState(false);
  const source = sources[n - 1];
  if (!source) return null;
  const { href, site } = link(source.url);
  const on = near === n;
  return (
    <HoverCard.Root open={open} onOpenChange={(next) => { setOpen(next); setNear(next ? n : 0); }} openDelay={120} closeDelay={120}>
      <HoverCard.Trigger asChild>
        <a href={href} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Source ${n}: ${source.title}`} className={cn("mx-0.5 inline-grid h-4 min-w-4 -translate-y-0.5 place-items-center rounded-full px-1 align-middle text-[calc(var(--text-xs)-2px)] leading-none font-semibold no-underline transition-[background-color,color,scale] duration-200", on ? "scale-115 bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))" : "bg-foreground/12 text-foreground", focusRing, className)}>{n}</a>
      </HoverCard.Trigger>
      <AnimatePresence>
        {open && (
          <HoverCard.Portal forceMount>
            <HoverCard.Content forceMount asChild sideOffset={6} collisionPadding={8}>
              <PopPanel variant={variant === "gooey" || variant === "glass" ? variant : "default"} color={color} size={size} className="w-72 origin-[var(--radix-hover-card-content-transform-origin)] p-3.5">
                <span className="flex items-center gap-2 text-xs text-muted-foreground"><Face source={source} /><span className="truncate">{site}</span></span>
                <span className="mt-2 block font-medium text-pretty">{source.title}</span>
                {source.snippet && <span className="mt-1 line-clamp-3 block text-muted-foreground">{source.snippet}</span>}
              </PopPanel>
            </HoverCard.Content>
          </HoverCard.Portal>
        )}
      </AnimatePresence>
    </HoverCard.Root>
  );
}

/** Where an answer comes from: numbered marks in the text, and the sources they stand for. */
export function Sources({ sources, children, title = "Sources", variant = "default", size, color, className }: SourcesProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [near, setNear] = useState(0);
  const [fanned, setFanned] = useState(false);
  const move = reduce ? still : spring;
  const stack = variant === "stack";
  const gooey = variant === "gooey";
  const rows = variant === "list" || stack;

  const entry = (source: Source, i: number) => {
    const { href, site } = link(source.url);
    const on = near === i + 1;
    const point = { onPointerEnter: () => setNear(i + 1), onPointerLeave: () => setNear(0), onFocus: () => setNear(i + 1), onBlur: () => setNear(0) };
    const number = <span className={cn("grid h-4 min-w-4 shrink-0 place-items-center rounded-full px-1 text-[calc(var(--text-xs)-2px)] font-semibold transition-colors duration-200", on ? "bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))" : "bg-foreground/12")}>{i + 1}</span>;
    return (
      <motion.li key={`${source.url}${i}`} initial={reduce ? false : stack ? { opacity: 0, y: -14 * (i + 1), scale: 0.9 } : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...move, delay: reduce ? 0 : i * 0.045 }} className={cn(!rows && !gooey && "min-w-40 flex-1 basis-40")}>
        {gooey ? (
          <a {...point} href={href} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Source ${i + 1}: ${source.title}`} className={cn("relative flex h-9 items-center rounded-full px-3 font-medium", focusRing)}>
            <span className={cn("transition-colors", on && "text-(--tint-ink,var(--background))")}>{i + 1}</span>
            <motion.span initial={false} animate={{ width: on ? "auto" : 0, opacity: on ? 1 : 0 }} transition={reduce ? still : bouncy} className={cn("overflow-hidden", on && "text-(--tint-ink,var(--background))")}><span className="block max-w-56 truncate pl-2 whitespace-nowrap">{source.title}</span></motion.span>
          </a>
        ) : (
          <a {...point} href={href} target="_blank" rel="noopener noreferrer nofollow" className={cn("group/source block h-full rounded-xl p-3 transition-[background-color,translate] duration-200", rows ? "flex gap-3 px-2.5 py-2 hover:bg-foreground/6" : ["border hover:-translate-y-0.5 motion-reduce:hover:translate-y-0", variant === "glass" ? glass : card, on && "border-(--tint,color-mix(in_oklab,var(--foreground)_45%,transparent))"], rows && on && "bg-foreground/6", focusRing)}>
            {rows ? (
              <>
                <span className="flex h-5 items-center">{number}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2"><span className="truncate font-medium">{source.title}</span><ExternalLink aria-hidden className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/source:opacity-100" /></span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground"><Face source={source} className="size-4" />{site}</span>
                  {source.snippet && <span className="mt-1 line-clamp-2 block text-muted-foreground">{source.snippet}</span>}
                </span>
              </>
            ) : (
              <>
                <span className="line-clamp-2 min-h-10 font-medium text-pretty">{source.title}</span>
                <span className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Face source={source} /><span className="min-w-0 flex-1 truncate">{site}</span>{number}</span>
              </>
            )}
          </a>
        )}
      </motion.li>
    );
  };

  return (
    <Shared.Provider value={{ sources, near, setNear, variant, color, size }}>
      <div style={{ ...tint(color), ...sized(size) }} className={cn("w-full min-w-0 space-y-3 text-sm", className)}>
        {children && <div className="leading-relaxed">{children}</div>}
        <section aria-label={title}>
          {stack ? (
            <button type="button" aria-expanded={fanned} aria-controls={id} onClick={() => setFanned(!fanned)} className={cn("flex h-9 w-fit cursor-pointer items-center gap-2.5 rounded-full border border-border bg-card pr-3.5 pl-2 transition-colors hover:bg-foreground/6", focusRing)}>
              <span aria-hidden className="flex">
                {sources.slice(0, 4).map((source, i) => <motion.span key={i} initial={false} animate={{ marginLeft: i ? (fanned ? 2 : -7) : 0, rotate: fanned ? 0 : (i - 1) * 6 }} transition={reduce ? still : bouncy} className="flex rounded-full ring-2 ring-card"><Face source={source} /></motion.span>)}
              </span>
              <span className="font-medium">{sources.length} {title.toLowerCase()}</span>
            </button>
          ) : <h3 className="mb-2 text-xs font-medium text-muted-foreground">{title}</h3>}
          {stack ? <AnimatePresence initial={false}>{fanned && <motion.ul key="list" id={id} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }} className="mt-1.5">{sources.map(entry)}</motion.ul>}</AnimatePresence>
            : gooey ? (
              <div className="relative w-fit max-w-full">
                {!reduce && <Goo id={id} blur={4} />}
                {/* the letters stay sharp in it, since the filter lays them on top of what melts */}
                <ul className="flex flex-wrap" style={reduce ? undefined : { filter: `url(#${id})` }}>
                  {sources.map((source, i) => <span key={i} role="presentation" className={cn("-ml-0.5 rounded-full transition-colors duration-200 first:ml-0", near === i + 1 ? "bg-(--tint,var(--foreground))" : blob)}>{entry(source, i)}</span>)}
                </ul>
              </div>
            ) : <ul className={cn(rows ? "-mx-2.5" : "flex flex-wrap gap-2")}>{sources.map(entry)}</ul>}
        </section>
      </div>
    </Shared.Provider>
  );
}
