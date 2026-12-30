"use client";

import { Check } from "lucide-react";
import { motion, useSpring, useTransform } from "motion/react";
import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * bars: color floods out from where you pressed, and settles at each share.
 * split: one strip whose parts push each other aside until each has its share.
 * jars: glasses that fill up, with a surface that sloshes.
 * dots: every dot is a part of the votes, and falls into its pile.
 */
export type PollVariant = "bars" | "split" | "jars" | "dots";

export type PollOption = {
  id: string;
  label: string;
  /** Votes so far, without this visitor's own. */
  votes: number;
};

type Native = Omit<React.ComponentProps<"div">, "children" | "color" | "style" | "defaultValue">;

export interface PollProps extends Native {
  question: string;
  /** Two to five fit well. */
  options: PollOption[];
  /** Id of the option this visitor chose. The results show once there is one. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** The vote is over: shows the results, and takes no more. */
  closed?: boolean;
  /** Follows the number of votes. */
  votesLabel?: string;
  /** Shown instead while nobody can see the results yet. */
  hint?: string;
  variant?: PollVariant;
  size?: Size;
  /** Any CSS color for the chosen option. */
  color?: string;
}

const settle = { type: "spring" as const, stiffness: 90, damping: 16 };
const flood = { type: "spring" as const, stiffness: 120, damping: 19 };
const mine = "bg-(--tint,var(--foreground))";
const box = `relative cursor-pointer text-left text-sm font-medium select-none disabled:cursor-default ${focusRing}`;

/** Whole percents that always add up to 100. */
export function sharesOf(votes: number[]) {
  const total = votes.reduce((a, b) => a + b, 0);
  if (!total) return votes.map(() => 0);
  const exact = votes.map((n) => (n / total) * 100);
  const whole = exact.map(Math.floor);
  const order = exact.map((v, i) => i).sort((a, b) => (exact[b] % 1) - (exact[a] % 1));
  for (let i = 0; i < 100 - whole.reduce((a, b) => a + b, 0); ) whole[order[i % order.length]]++;
  return whole;
}

/** A percent that counts to its value. */
function Percent({ value, reduce, className }: { value: number; reduce: boolean; className?: string }) {
  const count = useSpring(reduce ? value : 0, { stiffness: 90, damping: 20 });
  useEffect(() => { if (reduce) count.jump(value); else count.set(value); }, [value, reduce, count]);
  const text = useTransform(count, (v) => `${Math.round(Math.max(0, v))}%`);
  return <motion.span aria-hidden className={cn("tabular-nums", className)}>{text}</motion.span>;
}

const Tick = ({ on, reduce, className }: { on: boolean; reduce: boolean; className?: string }) => (
  <motion.span aria-hidden initial={false} animate={{ scale: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={reduce ? still : on ? { ...bouncy, delay: 0.1 } : { duration: 0.12 }} className={cn("grid size-4 shrink-0 place-items-center rounded-full bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background)) [&_svg]:size-2.5 [&_svg]:stroke-[4]", className)}><Check /></motion.span>
);

/** The surface of what is in a glass: a wave that calms down. */
function Slosh({ share, chosen, reduce, high }: { share: number; chosen: boolean; reduce: boolean; high: number }) {
  const level = useSpring(0, { stiffness: 70, damping: 11 });
  const wave = useSpring(0, { stiffness: 60, damping: 5 });
  useEffect(() => {
    if (reduce) return level.jump(share);
    level.set(share);
    wave.jump(1);
    wave.set(0);
  }, [share, reduce, level, wave]);
  const d = useTransform([level, wave], ([l, w]: number[]) => {
    const top = high - Math.min(1, Math.max(0, l)) * (high - 6);
    const bump = reduce ? 0 : w * 9;
    return `M0 ${top + bump}C25 ${top + bump * 1.6} 35 ${top - bump * 1.6} 50 ${top - bump * 0.4}S80 ${top - bump * 1.5} 100 ${top - bump}V${high}H0Z`;
  });
  return <svg aria-hidden viewBox={`0 0 100 ${high}`} preserveAspectRatio="none" className="absolute inset-0 size-full"><motion.path d={d} className={cn("transition-[fill] duration-300", chosen ? "fill-(--tint,var(--foreground))" : "fill-foreground/16")} /></svg>;
}

/** Asks one question, and shows what everyone else thinks as soon as you have answered. */
export function Poll({ question, options, value, defaultValue, onValueChange, closed = false, votesLabel = "votes", hint = "Vote to see the results", variant = "bars", size = "md", color, className, ...props }: PollProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultValue);
  const [from, setFrom] = useState({ x: 0, id: "" }); // where the flood starts
  const chosen = value ?? own;
  const shown = closed || options.some((one) => one.id === chosen);
  const votes = options.map((one) => one.votes + (one.id === chosen ? 1 : 0));
  const total = votes.reduce((a, b) => a + b, 0);
  const shares = sharesOf(votes);
  const most = Math.max(...votes);
  const place = options.findIndex((one) => one.id === from.id);
  const k = scaleOf[size];

  const vote = (option: PollOption, e: React.MouseEvent<HTMLButtonElement>) => {
    if (closed || option.id === chosen) return;
    const area = e.currentTarget.getBoundingClientRect();
    setFrom({ id: option.id, x: e.detail && area.width ? Math.round(((e.clientX - area.left) / area.width) * 100) : 0 });
    setOwn(option.id);
    onValueChange?.(option.id);
  };
  const choice = (option: PollOption, i: number) => ({
    type: "button" as const,
    disabled: closed,
    "aria-pressed": option.id === chosen,
    "aria-label": shown ? `${option.label}, ${shares[i]}%` : option.label,
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => vote(option, e),
  });
  const wait = (i: number) => (reduce || place < 0 ? 0 : Math.abs(i - place) * 0.05);

  return (
    <div {...props} role="group" aria-labelledby={`${id}q`} style={{ ...sized(size), ...tint(color) }} className={cn("w-full text-foreground", className)}>
      <p id={`${id}q`} className="mb-4 text-base font-semibold text-balance">{question}</p>

      {variant === "bars" && (
        <div className="grid gap-2">
          {options.map((option, i) => {
            const on = option.id === chosen;
            const start = option.id === from.id ? from.x : 0;
            return (
              <motion.button key={option.id} {...choice(option, i)} whileTap={reduce || closed ? undefined : { scale: 0.985 }} className={cn(box, "flex h-11 w-full items-center gap-2.5 overflow-hidden rounded-xl bg-foreground/5 px-3.5 transition-colors", !shown && "hover:bg-foreground/9")}>
                {shown && <motion.span aria-hidden initial={reduce ? false : { left: `${start}%`, right: `${100 - start}%` }} animate={{ left: "0%", right: `${100 - shares[i]}%` }} transition={reduce ? still : { ...flood, delay: wait(i) }} className={cn("absolute inset-y-0 rounded-xl transition-colors duration-300", on ? "bg-[color-mix(in_oklab,var(--tint,var(--foreground))_30%,transparent)]" : "bg-foreground/8")} />}
                <span className="relative min-w-0 truncate">{option.label}</span>
                <Tick on={on} reduce={reduce} className="relative" />
                {shown && <Percent value={shares[i]} reduce={reduce} className={cn("relative ml-auto", votes[i] < most && "text-muted-foreground")} />}
              </motion.button>
            );
          })}
        </div>
      )}

      {variant === "split" && (
        <div className="flex h-60 flex-col gap-1">
          {options.map((option, i) => {
            const on = option.id === chosen;
            return (
              <motion.button key={option.id} {...choice(option, i)} initial={false} animate={{ flexGrow: shown ? Math.max(shares[i], 1) : 100 / options.length }} transition={reduce ? still : { ...settle, delay: wait(i) }} style={{ flexBasis: 0 }} className={cn(box, "flex min-h-8 items-center gap-2 overflow-hidden rounded-lg px-4 transition-colors duration-300 first:rounded-t-2xl last:rounded-b-2xl", on ? [mine, "text-(--tint-ink,var(--background))"] : "bg-foreground/10", !on && !closed && "hover:bg-foreground/15")}>
                <span className="min-w-0 truncate">{option.label}</span>
                <Tick on={on} reduce={reduce} className="bg-(--tint-ink,var(--background)) text-(--tint,var(--foreground))" />
                {shown && <Percent value={shares[i]} reduce={reduce} className="ml-auto" />}
              </motion.button>
            );
          })}
        </div>
      )}

      {(variant === "jars" || variant === "dots") && (
        <div className="flex gap-2.5">
          {options.map((option, i) => {
            const on = option.id === chosen;
            const wide = 5, rows = 12;
            const balls = shown ? Math.round((shares[i] / Math.max(...shares, 1)) * Math.min(wide * rows, Math.max(...shares))) : 0;
            return (
              <motion.button key={option.id} {...choice(option, i)} whileTap={reduce || closed ? undefined : { scale: 0.97 }} className={cn(box, "group/jar flex min-w-0 flex-1 flex-col items-center gap-2 rounded-2xl text-center")}>
                {/* outside, so it can be read over any filling */}
                <span className={cn("h-6 text-base font-semibold", votes[i] < most && "text-muted-foreground")}>{shown && <Percent value={shares[i]} reduce={reduce} />}</span>
                <span className={cn("relative block h-40 w-full overflow-hidden transition-colors", variant === "jars" ? "rounded-t-lg rounded-b-3xl border-2 border-t-0 border-foreground/15 group-enabled/jar:group-hover/jar:border-foreground/30" : "rounded-2xl bg-foreground/4 group-enabled/jar:group-hover/jar:bg-foreground/7")}>
                  {variant === "jars" ? shown && <Slosh share={shares[i] / 100} chosen={on} reduce={reduce} high={150} /> : (
                    <span className="absolute inset-x-1.5 bottom-1.5 flex h-full flex-wrap-reverse content-start justify-center" style={{ margin: "0 auto", maxWidth: `${wide * 13 * k}px` }}>
                      {Array.from({ length: balls }, (_, n) => <motion.span key={n} initial={reduce ? false : { y: -170 * k }} animate={{ y: 0 }} transition={reduce ? still : { type: "spring", stiffness: 190, damping: 17, delay: wait(i) + n * 0.011 }} className="aspect-square p-px" style={{ width: `${100 / wide}%` }}><span className={cn("block size-full rounded-full transition-colors duration-300", on ? mine : "bg-foreground/22")} /></motion.span>)}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">{option.label}</span>
                <Tick on={on} reduce={reduce} />
              </motion.button>
            );
          })}
        </div>
      )}

      <motion.p key={shown ? "votes" : "hint"} initial={reduce ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={reduce ? still : { ...spring, opacity: { duration: 0.16 } }} className="mt-3 text-xs text-muted-foreground tabular-nums">{shown ? `${total.toLocaleString("en-US")} ${votesLabel}` : hint}</motion.p>
      <span role="status" className="sr-only">{shown ? options.map((one, i) => `${one.label} ${shares[i]}%`).join(", ") : ""}</span>
    </div>
  );
}
