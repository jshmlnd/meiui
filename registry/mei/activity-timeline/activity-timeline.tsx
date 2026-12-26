"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, card, focusRing, glass, spring, still } from "@/registry/mei/app-look/app-look";
import { Avatar } from "@/registry/mei/avatar/avatar";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a line that draws itself as you scroll.
 * cards: every entry is a card.
 * sides: entries take turns on the left and the right.
 * gooey: marks that drip out of the line.
 * compact: one line for each entry.
 */
export type ActivityTimelineVariant = "default" | "cards" | "sides" | "gooey" | "compact";
export type Activity = {
  id: string;
  /** Who did it. */
  who: string;
  /** What they did, after their name, such as "opened a pull request". */
  what: React.ReactNode;
  /** When, in your own words, such as "2 hours ago". */
  when: string;
  /** The exact moment for machines, such as 2026-12-26T14:02. */
  dateTime?: string;
  /** Their picture. Without one their initials show. */
  src?: string;
  /** Shown instead of the picture. */
  icon?: React.ReactNode;
  /** Entries with the same group stand below one heading, such as Today. */
  group?: string;
  /** More about it, shown once the entry is opened. */
  detail?: React.ReactNode;
  /** Any CSS color for its mark. */
  color?: string;
};

export type ActivityTimelineProps = {
  /** The newest first. */
  items: Activity[];
  /** Shows a button for older entries while this is set. Return a promise to keep it busy. */
  onMore?: () => unknown;
  moreLabel?: string;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the entries and letters are. */
  size?: Size;
  variant?: ActivityTimelineVariant;
  /** Any CSS color for the line. */
  color?: string;
  className?: string;
};

/** Who did what, and when. */
export function ActivityTimeline({ items, onMore, moreLabel = "Show older", label = "Activity", variant = "default", size, color, className }: ActivityTimelineProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const { scrollYProgress } = useScroll({ target: box, offset: ["start 0.75", "end 0.75"] });
  const grown = useSpring(scrollYProgress, { stiffness: 120, damping: 26 });
  const sides = variant === "sides";
  const gooey = variant === "gooey";
  const compact = variant === "compact";
  const boxed = variant === "cards" || sides;
  const move = reduce ? still : spring;
  const groups = [...new Set(items.map((item) => item.group))];
  // where the line runs: through the middle of the marks
  const line = cn("w-0.5", sides ? "left-1/2 -ml-px max-sm:left-[calc(var(--spacing)*4-1px)] max-sm:ml-0" : "left-[calc(var(--spacing)*4-1px)]");
  const ordered = groups.flatMap((group) => items.filter((item) => item.group === group));

  return (
    <div ref={box} style={{ ...tint(color), ...sized(size) }} className={cn("relative w-full min-w-0 text-sm", className)}>
      {gooey && !reduce && <Goo id={id} blur={4} />}
      {!compact && !gooey && (
        <>
          <span aria-hidden className={cn("absolute inset-y-3 rounded-full bg-foreground/10", line)} />
          {!reduce && <motion.span aria-hidden style={{ scaleY: grown }} className={cn("absolute inset-y-3 origin-top rounded-full bg-(--tint,color-mix(in_oklab,var(--foreground)_45%,var(--card)))", line)} />}
        </>
      )}
      <div role="feed" aria-label={label} aria-busy={busy || undefined} className="relative">
        {groups.map((group) => (
          <section key={group ?? ""} aria-label={group}>
            {group && <h3 className={cn("relative z-10 w-fit rounded-full bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground ring-1 ring-border", sides ? "mx-auto max-sm:mx-0" : "", "my-2.5 first:mt-0")}>{group}</h3>}
            <AnimatePresence initial={false}>
              {items.filter((item) => item.group === group).map((item, i, own) => {
                const other = sides && ordered.indexOf(item) % 2 === 1;
                const open = opened.includes(item.id);
                const mark = <Avatar name={item.who} src={item.src} icon={item.icon} className={cn("relative", compact ? "size-5 text-[calc(var(--text-xs)-3px)]" : "size-8", item.icon != null && !gooey && "bg-[color-mix(in_oklab,var(--foreground)_10%,var(--card))]")} />;
                const words = (
                  <>
                    <p className="min-w-0 flex-1 text-pretty"><span className="font-medium">{item.who}</span> <span className="text-muted-foreground">{item.what}</span></p>
                    <time dateTime={item.dateTime} className={cn("shrink-0 text-xs leading-5 whitespace-nowrap text-muted-foreground", !compact && !boxed && "max-sm:hidden")}>{item.when}</time>
                    {item.detail && <motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={move} className="flex h-5 items-center text-muted-foreground [&_svg]:size-4"><ChevronDown /></motion.span>}
                  </>
                );
                const row = cn("flex w-full items-start gap-2.5 text-left", !boxed && !compact && "rounded-lg py-1.5", compact && "rounded-lg px-1.5 py-1");
                return (
                  <motion.article
                    key={item.id}
                    aria-label={`${item.who}, ${item.when}`}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={reduce ? { opacity: 0, transition: still } : { opacity: 0, height: 0 }}
                    transition={reduce ? still : { ...spring, damping: 34 }}
                    className={cn("relative", gooey && "overflow-visible")}
                  >
                    <motion.div initial={reduce ? false : { opacity: 0, x: other ? 24 : sides ? -24 : 0, y: sides ? 0 : 14 }} whileInView={{ opacity: 1, x: 0, y: 0 }} viewport={{ once: true, margin: "0px 0px -24px" }} transition={{ ...move, delay: reduce ? 0 : Math.min(i, 5) * 0.05 }} className={cn("relative flex", compact ? "gap-1.5" : "gap-3.5 pb-4", sides && ["w-1/2 max-sm:w-full", other ? "ml-auto pl-4 max-sm:pl-0" : "flex-row-reverse pr-4 max-sm:flex-row max-sm:pr-0"])}>
                      {gooey ? (
                        <span className="relative w-8 shrink-0">
                          <span aria-hidden className="absolute -inset-x-4 -top-1 -bottom-5" style={reduce ? undefined : { filter: `url(#${id})` }}>
                            <span className={cn("absolute left-1/2 w-1.5 -translate-x-1/2 bg-(--tint,color-mix(in_oklab,var(--foreground)_22%,var(--card)))", i ? "top-0" : "top-5", i === own.length - 1 ? "bottom-[calc(100%-var(--spacing)*8)]" : "bottom-0")} />
                            <motion.span initial={reduce ? false : { scale: 0.2, x: "-50%" }} whileInView={{ scale: 1, x: "-50%" }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: reduce ? 0 : 0.1 }} className={cn("absolute top-0 left-1/2 size-10 rounded-full", item.color ? "" : "bg-(--tint,color-mix(in_oklab,var(--foreground)_22%,var(--card)))")} style={item.color ? { background: item.color } : undefined} />
                          </span>
                          {mark}
                        </span>
                      ) : (
                        <span className={cn("relative z-10 h-fit shrink-0 rounded-full", !compact && "ring-4 ring-background", compact && "mt-1", sides && ["absolute top-0", other ? "-left-4 max-sm:static" : "-right-4 max-sm:static"])} style={item.color ? { boxShadow: `0 0 0 2px ${item.color}` } : undefined}>{mark}</span>
                      )}
                      <div className={cn("min-w-0 flex-1", boxed && cn(sides ? glass : card, "rounded-xl p-3 shadow-none"), sides && (other ? "ml-3 max-sm:ml-0" : "mr-3 max-sm:mr-0"))}>
                        {item.detail ? <button type="button" aria-expanded={open} onClick={() => setOpened(open ? opened.filter((one) => one !== item.id) : [...opened, item.id])} className={cn(row, "cursor-pointer", !boxed && "hover:bg-foreground/4", boxed && "rounded-md", focusRing)}>{words}</button> : <div className={row}>{words}</div>}
                        {!compact && !boxed && <span aria-hidden className="block text-xs text-muted-foreground sm:hidden">{item.when}</span>}
                        {item.detail && <Fold open={open} className={cn("pt-2 text-muted-foreground", compact && "pb-2 pl-1.5")}><div className={cn(!boxed && !compact && cn("rounded-xl p-3", blob))}>{item.detail}</div></Fold>}
                      </div>
                    </motion.div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </section>
        ))}
        {!items.length && <p className="py-6 text-center text-muted-foreground">Nothing happened yet</p>}
      </div>
      {onMore && (
        <button
          type="button"
          aria-busy={busy || undefined}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onMore();
            } finally {
              setBusy(false);
            }
          }}
          className={cn("relative z-10 mt-1 flex h-9 cursor-pointer items-center rounded-full border border-border bg-background px-4 font-medium transition-colors hover:bg-[color-mix(in_oklab,var(--foreground)_6%,var(--background))] disabled:opacity-60", sides && "mx-auto max-sm:mx-0", focusRing)}
        >
          {moreLabel}
        </button>
      )}
    </div>
  );
}
