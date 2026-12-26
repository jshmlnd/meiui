"use client";

import { TriangleAlert } from "lucide-react";
import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";
import { boxOf, spring, still } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a bar for each thing.
 * rings: a ring for each thing.
 * stacked: everything in one bar, for things that share a limit.
 * gooey: a drop at the end of each bar, which drags behind.
 * glass: a see-through card.
 */
export type UsageMeterVariant = "default" | "rings" | "stacked" | "gooey" | "glass";
export type Usage = {
  id: string;
  label: string;
  used: number;
  /** Without one there is no end, and only the number shows. With the look stacked, only `total` counts. */
  limit?: number;
  icon?: React.ReactNode;
  /** Any CSS color for this one. */
  color?: string;
  /** Writes its numbers. It wins over the one for all of them. */
  format?: (value: number) => string;
};

export type UsageMeterProps = {
  usage: Usage[];
  title?: string;
  /** Such as "Starts over on January 1". */
  note?: React.ReactNode;
  /** The limit that everything shares, with the look stacked. Without it, the limits are added up. */
  total?: number;
  /** Writes a number, such as (value) => `${value} GB`. */
  format?: (value: number) => string;
  /** From which share on it warns, 0 to 1. */
  warnAt?: number;
  /** Stands below, such as a button to get more. */
  action?: React.ReactNode;
  /** How big the bars and letters are. */
  size?: Size;
  variant?: UsageMeterVariant;
  /** Any CSS color for what is used. Near the limit it still turns yellow, and red at it. */
  color?: string;
  className?: string;
};

const plain = (value: number) => new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(value);
const paints = ["#0EA5E9", "#F59E0B", "#10B981", "#EC4899", "#8B5CF6", "#64748B"];
/** How full something is, 0 to 1, and whether that is worth a warning. */
export function levelOf(used: number, limit: number | undefined, warnAt = 0.8) {
  if (limit === undefined) return { share: 0, level: "fine" as const };
  const share = limit > 0 ? Math.min(1, Math.max(0, used / limit)) : 1;
  return { share, level: share >= 1 ? ("full" as const) : share >= warnAt ? ("near" as const) : ("fine" as const) };
}
const words = { fine: "", near: "Almost used up", full: "Used up" };
const inks = { fine: "", near: "#F59E0B", full: "#DC2626" };

/** How much of a plan is used. It warns before something runs out. */
export function UsageMeter({ usage, title = "Usage", note, total, format = plain, warnAt = 0.8, action, variant = "default", size, color, className }: UsageMeterProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const flow = reduce ? still : { type: "spring" as const, stiffness: 90, damping: 18 };
  const rings = variant === "rings";
  const gooey = variant === "gooey";
  const fillOf = (one: Usage, level: keyof typeof inks) => inks[level] || one.color || "var(--tint, #0EA5E9)";
  const warning = (level: keyof typeof inks) => level !== "fine" && <motion.span initial={reduce ? false : { scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={reduce ? still : spring} className={cn("inline-flex items-center gap-1 text-xs font-medium", level === "full" ? "text-red-600 dark:text-red-400" : "text-amber-700 dark:text-amber-400")}><TriangleAlert aria-hidden className="size-3.5" /><span className="@max-xs:sr-only">{words[level]}</span></motion.span>;
  const meter = (label: string, used: number, limit: number, level: keyof typeof inks, write: (value: number) => string) => ({ role: "meter", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": limit, "aria-valuenow": Math.min(used, limit), "aria-valuetext": `${write(used)} of ${write(limit)}${words[level] && `, ${words[level].toLowerCase()}`}` }) as const;

  let body: React.ReactNode;
  if (variant === "stacked") {
    const sum = usage.reduce((all, one) => all + one.used, 0);
    const limit = total ?? usage.reduce((all, one) => all + (one.limit ?? 0), 0);
    const { level } = levelOf(sum, limit, warnAt);
    body = (
      <div className="px-5 pb-5">
        <div className="flex items-end gap-2 pb-3"><span className="text-3xl leading-none font-semibold tracking-tight"><Roll value={format(sum)} /></span><span className="mr-auto text-muted-foreground">of {format(limit)}</span>{warning(level)}</div>
        <div {...meter(title, sum, limit, level, format)} className="flex h-3.5 gap-0.5 overflow-hidden rounded-full bg-foreground/8">
          {usage.map((one, i) => <motion.span key={one.id} title={`${one.label}, ${(one.format ?? format)(one.used)}`} initial={reduce ? false : { width: 0 }} animate={{ width: `${(one.used / Math.max(limit, sum, 1e-9)) * 100}%` }} transition={{ ...flow, delay: reduce ? 0 : i * 0.07 }} style={{ background: one.color ?? paints[i % paints.length] }} className="h-full shrink-0" />)}
        </div>
        <ul className="mt-4 grid gap-x-6 gap-y-2 @md:grid-cols-2">{usage.map((one, i) => <li key={one.id} className="flex items-center gap-2.5"><span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: one.color ?? paints[i % paints.length] }} /><span className="mr-auto truncate">{one.label}</span><span className="text-muted-foreground tabular-nums">{(one.format ?? format)(one.used)}</span></li>)}</ul>
      </div>
    );
  } else {
    body = (
      <ul className={cn("px-5 pb-5", rings ? "flex flex-wrap justify-around gap-x-4 gap-y-6 pt-1" : "space-y-5")}>
        {usage.map((one, i) => {
          const write = one.format ?? format;
          const { share, level } = levelOf(one.used, one.limit, warnAt);
          const fill = fillOf(one, level);
          const late = { ...flow, delay: reduce ? 0 : i * 0.08 };
          const attributes = one.limit === undefined ? {} : meter(one.label, one.used, one.limit, level, write);
          if (rings)
            return (
              <li key={one.id} className="flex w-32 flex-col items-center gap-2 text-center">
                <span {...attributes} className="relative grid size-24 place-items-center">
                  <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 -rotate-90"><circle cx="50" cy="50" r="43" fill="none" strokeWidth="9" className="stroke-foreground/8" />{share > 0 && <motion.circle cx="50" cy="50" r="43" fill="none" strokeWidth="9" strokeLinecap="round" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: share }} transition={late} style={{ stroke: fill }} className="transition-[stroke] duration-300" />}</svg>
                  <span aria-hidden className="relative text-lg font-semibold tabular-nums">{one.limit === undefined ? one.icon ?? "∞" : <Roll value={`${Math.round(share * 100)}%`} />}</span>
                </span>
                <span><span className="block font-medium">{one.label}</span><span className="block text-xs text-muted-foreground tabular-nums">{write(one.used)}{one.limit !== undefined && ` of ${write(one.limit)}`}</span></span>
                {warning(level)}
              </li>
            );
          return (
            <li key={one.id}>
              <div className="flex items-center gap-2 pb-2">{one.icon && <span aria-hidden className="flex text-muted-foreground [&_svg]:size-4">{one.icon}</span>}<span className="font-medium">{one.label}</span>{warning(level)}<span className="ml-auto flex whitespace-nowrap text-muted-foreground tabular-nums"><span className="text-foreground"><Roll value={write(one.used)} /></span>{one.limit !== undefined && <>&nbsp;of {write(one.limit)}</>}</span></div>
              {one.limit !== undefined && (gooey ? (
                <span {...attributes} className="relative -my-2 block h-7" style={reduce ? undefined : { filter: `url(#${id})` }}>
                  <span className="absolute inset-x-0 top-2.5 h-2 rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,var(--card))]" />
                  <motion.span initial={reduce ? false : { width: 0 }} animate={{ width: `${share * 100}%` }} transition={late} style={{ background: fill }} className="absolute top-2.5 left-0 h-2 rounded-full transition-[background] duration-300" />
                  <motion.span initial={reduce ? false : { left: "0%" }} animate={{ left: `${share * 100}%` }} transition={reduce ? still : { type: "spring", stiffness: 60, damping: 9, delay: i * 0.08 }} style={{ background: fill }} className="absolute top-1.5 -ml-3.5 size-4 rounded-full transition-[background] duration-300" />
                </span>
              ) : (
                <span {...attributes} className="relative block h-2.5 overflow-hidden rounded-full bg-foreground/8"><motion.span initial={reduce ? false : { width: 0 }} animate={{ width: `${share * 100}%` }} transition={late} style={{ background: fill }} className="absolute inset-y-0 left-0 rounded-full transition-[background] duration-300">{level !== "fine" && !reduce && <motion.span aria-hidden animate={{ x: ["-100%", "300%"] }} transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 1.4, ease: "easeInOut" }} className="absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/50 to-transparent" />}</motion.span></span>
              ))}
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <section aria-label={title} style={{ ...tint(color), ...sized(size) }} className={cn("@container w-full min-w-0 overflow-hidden text-sm", boxOf(variant), className)}>
      {gooey && !reduce && <Goo id={id} blur={3} />}
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 pt-4.5 pb-4"><h3 className="font-medium">{title}</h3>{note && <p className="text-xs text-muted-foreground">{note}</p>}</header>
      {body}
      {action && <footer className="border-t border-border bg-foreground/3 px-5 py-3">{action}</footer>}
    </section>
  );
}
