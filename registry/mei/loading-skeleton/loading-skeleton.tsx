"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** What is being waited for. Each one rearranges itself to the room it gets. */
export type LoadingSkeletonVariant = "card" | "list" | "profile" | "article" | "table" | "dashboard";
/**
 * shimmer: one beam of light crosses all blocks together.
 * pulse: everything breathes.
 * wave: blocks lift one after another, from the top left.
 * draw: blocks draw themselves in, line by line.
 */
export type LoadingSkeletonAnimation = "shimmer" | "pulse" | "wave" | "draw";

export type LoadingSkeletonProps = {
  variant?: LoadingSkeletonVariant;
  animation?: LoadingSkeletonAnimation;
  /** Cards, or rows of the list and table. */
  count?: number;
  /** Turn off once `children` are ready: the skeleton dissolves into them. */
  loading?: boolean;
  children?: React.ReactNode;
  /** Your own arrangement of SkeletonBlocks, in place of a variant. */
  skeleton?: React.ReactNode;
  /** Read by screen readers while it loads. */
  label?: string;
  /** Any CSS color for the blocks, which show a light shade of it. */
  color?: string;
  className?: string;
  style?: React.CSSProperties;
};

// kept in the file, so there is nothing to add to your CSS; these run on their own, even while the page is still busy loading
const keyframes = `
@keyframes mei-skeleton-shimmer { from { transform: translateX(-100%) } 70%, to { transform: translateX(100%) } }
@keyframes mei-skeleton-pulse { 50% { opacity: 0.4 } }
@keyframes mei-skeleton-wave { 0%, 45%, to { transform: none; opacity: 0.6 } 20% { transform: translateY(-5px); opacity: 1 } }
@keyframes mei-skeleton-draw { from { clip-path: inset(0 100% 0 0); opacity: 1 } 22%, 78% { clip-path: inset(0); opacity: 1 } 92%, to { clip-path: inset(0); opacity: 0 } }
`;

/** One grey block. Size it with className. */
export function SkeletonBlock({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span
      data-skeleton-block
      style={style}
      className={cn(
        "relative block h-3 overflow-hidden rounded-md bg-[var(--bone,color-mix(in_oklab,var(--foreground)_10%,transparent))] motion-reduce:!animate-none",
        "group-data-[animation=pulse]/skeleton:animate-[mei-skeleton-pulse_1.8s_ease-in-out_infinite]",
        "group-data-[animation=wave]/skeleton:animate-[mei-skeleton-wave_2.2s_ease-in-out_infinite_both] group-data-[animation=wave]/skeleton:[animation-delay:calc(var(--delay,0)*1ms)]",
        "group-data-[animation=draw]/skeleton:animate-[mei-skeleton-draw_3.4s_cubic-bezier(0.4,0,0.2,1)_infinite_both] group-data-[animation=draw]/skeleton:[animation-delay:calc(var(--delay,0)*0.5ms)]",
        // as wide as the whole skeleton and shifted back by the block's place in it, so all blocks show parts of the same beam
        "after:absolute after:inset-y-0 after:left-[calc(var(--x,0)*-1px)] after:hidden after:w-[100cqw] after:bg-linear-[100deg] after:from-transparent after:from-30% after:via-white/70 after:via-50% after:to-transparent after:to-70% dark:after:via-white/15",
        "group-data-[animation=shimmer]/skeleton:after:block group-data-[animation=shimmer]/skeleton:after:animate-[mei-skeleton-shimmer_2.2s_ease-in-out_infinite] motion-reduce:after:!hidden",
        className,
      )}
    />
  );
}

const B = SkeletonBlock;
const times = (n: number, draw: (i: number) => React.ReactNode) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => <Fragment key={i}>{draw(i)}</Fragment>);
const widths = ["w-11/12", "w-4/5", "w-full", "w-2/3", "w-5/6"]; // uneven, like real text
const names = ["w-32", "w-44", "w-28", "w-40", "w-36"];
const box = "rounded-2xl border border-border p-4";

// @md, @2xl and so on follow the width of the skeleton, not of the window
const shapes: Record<LoadingSkeletonVariant, (count: number) => React.ReactNode> = {
  card: (count) => (
    <div className="grid gap-4 @md:grid-cols-2 @3xl:grid-cols-3">
      {times(count, () => (
        <div className="flex gap-4 rounded-2xl border border-border p-3 @md:block">
          <B className="aspect-square h-auto w-24 shrink-0 rounded-xl @md:aspect-video @md:w-full" />
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5 @md:px-1 @md:pt-4 @md:pb-1">
            <B className="h-4 w-3/4" />
            <B />
            <B className="w-1/2" />
            <div className="hidden items-center gap-2.5 pt-3 @md:flex">
              <B className="size-7 rounded-full" />
              <B className="w-24" />
            </div>
          </div>
        </div>
      ))}
    </div>
  ),
  list: (count) => (
    <div className="divide-y divide-border">
      {times(count, (i) => (
        <div className="flex items-center gap-3 py-3.5 @md:gap-4">
          <B className="size-10 shrink-0 rounded-full @md:size-12" />
          <div className="min-w-0 flex-1 space-y-2.5">
            <B className={cn("h-3.5 max-w-full", names[i % 5])} />
            <B className={cn("max-w-2xl", widths[(i + 3) % 5])} />
          </div>
          <B className="hidden w-16 @md:block" />
          <B className="hidden h-8 w-20 rounded-full @2xl:block" />
        </div>
      ))}
    </div>
  ),
  profile: () => (
    <div>
      <B className="h-28 rounded-2xl @md:h-40" />
      <div className="-mt-10 flex flex-col items-center gap-4 @md:-mt-12 @md:flex-row @md:items-end @md:px-6">
        <div className="relative shrink-0 rounded-full bg-background p-1.5">
          <B className="size-20 rounded-full @md:size-28" />
        </div>
        <div className="flex w-full flex-1 flex-col items-center gap-2.5 @md:items-start @md:pb-3">
          <B className="h-5 w-44" />
          <B className="w-28" />
        </div>
        <B className="h-9 w-full rounded-full @md:mb-3 @md:w-28" />
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3 @md:px-6">
        {times(3, () => (
          <div className={cn(box, "space-y-2.5")}><B className="h-5 w-1/2" /><B className="w-4/5" /></div>
        ))}
      </div>
      <div className="mt-6 space-y-3 @md:px-6">{times(3, (i) => <B className={widths[(i + 2) % 5]} />)}</div>
    </div>
  ),
  article: () => (
    <div className="grid gap-10 @3xl:grid-cols-[1fr_15rem]">
      <div>
        <B className="h-7 w-11/12" />
        <B className="mt-3 h-7 w-3/5" />
        <div className="mt-5 flex items-center gap-3"><B className="size-9 rounded-full" /><B className="w-32" /><B className="hidden w-20 @md:block" /></div>
        <B className="mt-6 aspect-video h-auto rounded-2xl @md:aspect-[21/9]" />
        <div className="mt-6 space-y-3">{times(5, (i) => <B className={i === 4 ? "w-2/5" : widths[(i + 2) % 5]} />)}</div>
      </div>
      <div className="hidden space-y-4 @3xl:block">
        <B className="h-4 w-24" />
        {times(4, (i) => (
          <div className="flex items-center gap-3"><B className="size-14 shrink-0 rounded-xl" /><div className="flex-1 space-y-2"><B /><B className={widths[(i + 1) % 5]} /></div></div>
        ))}
      </div>
    </div>
  ),
  table: (count) => {
    // columns step aside until there is room for them
    const row = "grid grid-cols-[1fr_4rem] items-center gap-4 px-4 @md:grid-cols-[2fr_1fr_4rem] @2xl:grid-cols-[2fr_1fr_1fr_1fr_4rem]";
    return (
      <div>
        <div className="mb-4 flex justify-between gap-3"><B className="h-9 w-full max-w-56 rounded-lg" /><B className="h-9 w-24 shrink-0 rounded-lg" /></div>
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
          <div className={cn(row, "h-11 bg-foreground/[0.03]")}><B className="w-16" /><B className="hidden w-14 @md:block" /><B className="hidden w-14 @2xl:block" /><B className="hidden w-14 @2xl:block" /><B className="w-10 justify-self-end" /></div>
          {times(count, (i) => (
            <div className={cn(row, "h-15")}>
              <div className="flex items-center gap-3"><B className="size-8 shrink-0 rounded-lg" /><B className={cn("min-w-0", names[i % 5])} /></div>
              <B className="hidden h-5 w-16 rounded-full @md:block" />
              <B className="hidden w-20 @2xl:block" />
              <B className="hidden w-14 @2xl:block" />
              <B className="w-10 justify-self-end" />
            </div>
          ))}
        </div>
      </div>
    );
  },
  dashboard: () => (
    <div className="grid grid-cols-2 gap-4 @2xl:grid-cols-4">
      {times(4, () => (
        <div className={cn(box, "space-y-3")}><B className="w-3/5" /><B className="h-6 w-4/5" /><B className="h-2.5 w-2/5" /></div>
      ))}
      <div className={cn(box, "col-span-2 @2xl:col-span-3")}>
        <div className="flex justify-between"><B className="h-4 w-28" /><B className="h-4 w-16" /></div>
        <div className="mt-6 flex h-40 items-end gap-2 @md:gap-3">
          {[45, 70, 55, 88, 62, 78, 40, 95, 66, 52, 80, 60].map((height, i) => (
            <B key={i} style={{ height: `${height}%` }} className={cn("flex-1 rounded-t-lg rounded-b-sm", i > 6 && "hidden @md:block")} />
          ))}
        </div>
      </div>
      <div className={cn(box, "col-span-2 space-y-4 @2xl:col-span-1")}>
        <B className="h-4 w-20" />
        {times(4, (i) => <div className="flex items-center gap-3"><B className="size-7 shrink-0 rounded-full" /><B className={widths[(i + 1) % 5]} /></div>)}
      </div>
    </div>
  ),
};

/** Tells every block where it sits, which times the wave and lines up the beam. */
function Blocks({ animation, children }: { animation: LoadingSkeletonAnimation; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!;
    const observer = new ResizeObserver(() => {
      const home = el.getBoundingClientRect();
      const places = [...el.querySelectorAll<HTMLElement>("[data-skeleton-block]")].map((block) => [block, block.getBoundingClientRect()] as const);
      for (const [block, { left, top }] of places) {
        block.style.setProperty("--x", `${Math.round(left - home.left)}`);
        block.style.setProperty("--delay", `${Math.round((left - home.left) * 0.8 + (top - home.top) * 2)}`);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={root} aria-hidden data-animation={animation} className="group/skeleton @container w-full">
      <style href="mei-skeleton" precedence="default">{keyframes}</style>
      {children}
    </div>
  );
}

/** Stands in for content that is on its way, then dissolves into it. */
export function LoadingSkeleton({ variant = "card", animation = "shimmer", count = variant === "card" ? 3 : 5, loading = true, children, skeleton, label = "Loading", color, className, style }: LoadingSkeletonProps) {
  const reduce = useReducedMotion();
  const quick = { duration: reduce ? 0 : 0.35 };
  return (
    <div aria-busy={loading} style={color ? ({ "--bone": `color-mix(in oklab, ${color} 28%, transparent)`, ...style } as React.CSSProperties) : style} className={cn("relative w-full", className)}>
      <span role="status" className="sr-only">{loading && label}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        {loading ? (
          <motion.div key="skeleton" initial={{ opacity: 0 }} animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }} exit={{ opacity: 0, filter: reduce ? "blur(0px)" : "blur(8px)", scale: reduce ? 1 : 0.985 }} transition={quick}>
            <Blocks key={skeleton ? "own" : `${variant}-${count}`} animation={animation}>{skeleton ?? shapes[variant](count)}</Blocks>
          </motion.div>
        ) : (
          <motion.div key="content" initial={{ opacity: 0, y: reduce ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26, delay: 0.08 }}>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
