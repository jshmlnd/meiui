"use client";

import { Inbox } from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";
import { blob, card, glass, spring, still } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: an icon that floats over its shadow.
 * stack: empty cards that lean after the pointer.
 * gooey: drops that circle and melt into each other.
 * orbit: small icons that travel around the large one.
 * grid: a grid on which squares light up.
 */
export type EmptyStateVariant = "default" | "stack" | "gooey" | "orbit" | "grid";

export type EmptyStateProps = {
  title: string;
  /** What it is for, or what to do first. */
  description?: React.ReactNode;
  icon?: React.ReactNode;
  /** More icons, which travel around the large one with orbit and lie on the cards with stack. */
  icons?: React.ReactNode[];
  /** Buttons, such as one that adds the first item. */
  children?: React.ReactNode;
  /** Puts it on a card with a dashed edge, such as a place to drop files. */
  boxed?: boolean;
  /** How big the picture and letters are. */
  size?: Size;
  variant?: EmptyStateVariant;
  /** Any CSS color for the picture. */
  color?: string;
  className?: string;
};

/** What shows where there is nothing yet. */
export function EmptyState({ title, description, icon = <Inbox />, icons = [], children, boxed = false, variant = "default", size, color, className }: EmptyStateProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const lean = { x: useSpring(x, { stiffness: 160, damping: 16 }), y: useSpring(y, { stiffness: 160, damping: 16 }) };
  const turn = useTransform(lean.x, [-1, 1], [-14, 14]);
  const tip = useTransform(lean.y, [-1, 1], [12, -12]);
  const left = useTransform(lean.x, [-1, 1], [-20, -8]);
  const right = useTransform(lean.x, [-1, 1], [8, 20]);
  const ink = "text-(--tint-ink,var(--background))";
  const fill = "bg-(--tint,var(--foreground))";
  const loop = (duration: number) => ({ duration, repeat: Infinity, ease: "easeInOut" as const });

  const art = {
    default: (
      <span className="relative grid size-20 place-items-center">
        <motion.span animate={reduce ? undefined : { y: [0, -9, 0], rotate: [0, -4, 0, 4, 0] }} transition={loop(4.5)} className={cn("grid size-16 place-items-center rounded-2xl shadow-lg [&_svg]:size-7", fill, ink)}>{icon}</motion.span>
        <motion.span animate={reduce ? undefined : { scaleX: [1, 0.72, 1], opacity: [0.28, 0.14, 0.28] }} transition={loop(4.5)} className="absolute -bottom-2.5 h-2 w-14 rounded-full bg-foreground opacity-25 blur-[3px]" />
      </span>
    ),
    stack: (
      <motion.span style={reduce ? undefined : { rotateX: tip, rotateY: turn }} className="relative grid h-28 w-40 place-items-center transform-3d">
        {[left, right].map((angle, i) => <motion.span key={i} style={{ rotate: reduce ? (i ? 12 : -12) : angle, x: i ? 26 : -26, y: 6 }} className="absolute grid h-24 w-19 content-start gap-1.5 rounded-xl border border-border bg-[color-mix(in_oklab,var(--foreground)_5%,var(--card))] p-2.5 text-muted-foreground shadow-md [&_svg]:size-4">{icons[i] ?? <span className="h-4 w-4 rounded bg-foreground/12" />}<span className="h-1.5 rounded-full bg-foreground/12" /><span className="h-1.5 w-2/3 rounded-full bg-foreground/12" /></motion.span>)}
        <motion.span initial={reduce ? false : { y: 24, scale: 0.7 }} animate={{ y: 0, scale: 1 }} transition={reduce ? still : { ...spring, damping: 14 }} style={{ z: 30 }} className={cn("relative grid h-26 w-21 place-items-center rounded-xl shadow-xl [&_svg]:size-7", fill, ink)}>{icon}</motion.span>
      </motion.span>
    ),
    gooey: (
      <span className="relative grid size-32 place-items-center">
        <Goo id={id} blur={7} />
        <span className="absolute inset-0" style={reduce ? undefined : { filter: `url(#${id})` }}>
          <span className={cn("absolute inset-0 m-auto size-16 rounded-full", fill)} />
          {[0, 1, 2, 3].map((i) => (
            <motion.span key={i} className="absolute inset-0" style={{ rotate: i * 90 }} animate={reduce ? undefined : { rotate: [i * 90, i * 90 + 360] }} transition={{ duration: 9 + i * 1.7, repeat: Infinity, ease: "linear" }}>
              <motion.span animate={reduce ? undefined : { y: [-22, -44, -22] }} transition={{ ...loop(3 + i * 0.6), delay: i * 0.4 }} style={{ y: -30 }} className={cn("absolute inset-0 m-auto rounded-full", i % 2 ? "size-5" : "size-7", fill)} />
            </motion.span>
          ))}
        </span>
        <span className={cn("relative [&_svg]:size-7", ink)}>{icon}</span>
      </span>
    ),
    orbit: (
      <span className="relative grid size-40 place-items-center">
        {[1, 0.66].map((part) => <span key={part} className="absolute rounded-full border border-dashed border-foreground/20" style={{ width: `${part * 100}%`, height: `${part * 100}%` }} />)}
        <span className={cn("grid size-14 place-items-center rounded-2xl shadow-lg [&_svg]:size-6", fill, ink)}>{icon}</span>
        {(icons.length ? icons : [null, null, null]).map((small, i, all) => {
          const inner = i % 2 === 1;
          const from = (i / all.length) * 360;
          const spin = { duration: inner ? 14 : 20, repeat: Infinity, ease: "linear" as const };
          const way = inner ? -360 : 360;
          return (
            <motion.span key={i} style={{ rotate: from }} animate={reduce ? undefined : { rotate: [from, from + way] }} transition={spin} className={cn("absolute", inner ? "inset-[17%]" : "inset-0")}>
              <motion.span style={{ rotate: -from, x: "-50%", y: "-50%" }} animate={reduce ? undefined : { rotate: [-from, -from - way] }} transition={spin} className={cn("absolute top-0 left-1/2 grid place-items-center rounded-full border border-border text-foreground [&_svg]:size-4", blob, small ? "size-8" : "size-4")}>{small}</motion.span>
            </motion.span>
          );
        })}
      </span>
    ),
    grid: (
      <span className="relative grid h-32 w-64 max-w-full place-items-center">
        <span className="absolute inset-0 grid grid-cols-10 grid-rows-5 [mask-image:radial-gradient(closest-side,black_30%,transparent)]">
          {Array.from({ length: 50 }, (_, i) => <span key={i} className="relative border-[0.5px] border-foreground/14">{(i * 7) % 11 < 3 && <motion.span animate={reduce ? { opacity: 0.2 } : { opacity: [0, 0.5, 0] }} transition={{ ...loop(2.4 + (i % 4) * 0.7), delay: (i * 13) % 17 / 5 }} className={cn("absolute inset-0 opacity-0", fill)} />}</span>)}
        </span>
        <motion.span initial={reduce ? false : { scale: 0.5 }} animate={{ scale: 1 }} transition={reduce ? still : { ...spring, damping: 13 }} className={cn("relative grid size-16 place-items-center rounded-2xl shadow-lg [&_svg]:size-7", fill, ink)}>{icon}</motion.span>
      </span>
    ),
  }[variant];
  const rise = (i: number) => ({ initial: reduce ? (false as const) : { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: reduce ? still : { ...spring, delay: 0.1 + i * 0.07 } });

  return (
    <section
      aria-labelledby={`${id}-title`}
      onPointerMove={(e) => {
        const { left: from, top, width, height } = e.currentTarget.getBoundingClientRect();
        x.set(((e.clientX - from) / width) * 2 - 1);
        y.set(((e.clientY - top) / height) * 2 - 1);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
      style={{ ...tint(color), ...sized(size) }}
      className={cn("flex w-full min-w-0 flex-col items-center px-6 py-10 text-center text-sm", boxed && ["rounded-2xl border-dashed", variant === "gooey" ? glass : card, "shadow-none"], className)}
    >
      <div aria-hidden className="perspective-[700px]">{art}</div>
      <motion.h3 {...rise(0)} id={`${id}-title`} className="mt-6 text-base font-semibold tracking-tight text-balance">{title}</motion.h3>
      {description && <motion.div {...rise(1)} className="mt-1 max-w-80 text-pretty text-muted-foreground">{description}</motion.div>}
      {children && <motion.div {...rise(2)} className="mt-5 flex flex-wrap justify-center gap-2">{children}</motion.div>}
    </section>
  );
}
