"use client";

import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { Accordion } from "radix-ui";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type VerticalAccordionItem = {
  title: string;
  /** Shown whole at the top of a closed panel, and filling an open one. */
  image: string;
  /** Small tag above the title. */
  category?: string;
  /** Adds a link to the open panel. */
  href?: string;
  /** Text of the link. "View project" by default. */
  action?: string;
  /** Identifies the item; the title when left out. */
  value?: string;
};

export type VerticalAccordionProps = {
  items: VerticalAccordionItem[];
  /** The open panel. */
  value?: string;
  /** Starts on the first panel when left out. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** What opens a panel. With `hover`, clicks, taps and the keyboard work too. */
  openOn?: "hover" | "click";
  /** How many times wider the open panel is than a closed one. */
  openSize?: number;
  className?: string;
};

/** Slides and fades a part of the open panel in while it opens between `from` and 1. */
function Rise({ progress, from, children }: { progress: MotionValue<number>; from: number; children: React.ReactNode }) {
  const opacity = useTransform(progress, [from, 1], [0, 1]);
  const y = useTransform(progress, [from, 1], [24, 0]);
  return <motion.div style={{ opacity, y }}>{children}</motion.div>;
}

function Panel({ item, value, open, openSize, onHover }: { item: VerticalAccordionItem; value: string; open: boolean; openSize: number; onHover?: () => void }) {
  const reduce = useReducedMotion();
  const [ratio, setRatio] = React.useState(0.7); // the image's height for its width, until it has loaded
  const progress = useMotionValue(open ? 1 : 0); // everything below follows this one spring
  React.useEffect(() => {
    const to = open ? 1 : 0;
    if (reduce) return progress.jump(to);
    const run = animate(progress, to, { type: "spring", stiffness: 170, damping: 22 });
    return () => run.stop();
  }, [open, reduce, progress]);

  const flexGrow = useTransform(progress, (p) => Math.max(0.5, 1 + p * (openSize - 1)));
  const fill = useTransform(progress, [0, 0.9], [0, 1]); // full early, so a bounce never uncovers the bottom
  const shade = useTransform(progress, [0, 1], [0.5, 0]);
  const upright = useTransform(progress, [0, 0.4], [1, 0]);
  const measure = (img: HTMLImageElement | null) => {
    if (img?.naturalWidth) setRatio(img.naturalHeight / img.naturalWidth);
  };

  return (
    <Accordion.Item value={value} asChild>
      <motion.div
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") onHover?.();
        }}
        style={{ flexGrow, "--fill": fill } as React.ComponentProps<typeof motion.div>["style"]}
        // a size container, so the image can mix its own height (from cqw) with the panel's (cqh)
        className="relative min-h-0 min-w-0 basis-0 overflow-hidden rounded-2xl border border-white/10 bg-neutral-950 text-white [container-type:size]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- works outside Next.js too */}
        <img
          ref={measure} // it may have loaded before React did
          onLoad={(e) => measure(e.currentTarget)}
          src={item.image}
          alt=""
          draggable={false}
          className="absolute inset-x-0 top-0 w-full max-w-none object-cover"
          style={{ height: `calc(var(--fill) * 100cqh + (1 - var(--fill)) * ${ratio} * 100cqw)` }}
        />
        <motion.div aria-hidden className="absolute inset-0 bg-black" style={{ opacity: shade }} />
        <motion.div aria-hidden className="absolute inset-0 bg-linear-to-t from-black/80 via-black/10 via-50% to-transparent" style={{ opacity: fill }} />

        <Accordion.Header className="absolute inset-0">
          <Accordion.Trigger className="flex size-full cursor-pointer items-center rounded-2xl px-6 outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset data-[state=open]:cursor-default @xl/accordion:items-end @xl/accordion:justify-center @xl/accordion:px-0 @xl/accordion:pb-8">
            <motion.span style={{ opacity: upright }} className="truncate text-lg font-bold tracking-wider text-white/70 uppercase @xl/accordion:max-h-full @xl/accordion:[writing-mode:vertical-rl]">
              {item.title}
            </motion.span>
          </Accordion.Trigger>
        </Accordion.Header>

        <Accordion.Content forceMount inert={!open} className="pointer-events-none absolute inset-x-0 bottom-0 grid gap-3 p-[clamp(1.25rem,6cqw,2rem)]">
          {item.category && (
            <Rise progress={progress} from={0.45}>
              <span className="inline-block rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide uppercase backdrop-blur-sm">{item.category}</span>
            </Rise>
          )}
          <Rise progress={progress} from={0.55}>
            {/* hidden from assistive tech: the button above already says it */}
            <p aria-hidden className="text-[clamp(1.5rem,9cqw,3rem)] leading-none font-extrabold text-balance uppercase">{item.title}</p>
          </Rise>
          {item.href && (
            <Rise progress={progress} from={0.65}>
              <a href={item.href} aria-label={`${item.action ?? "View project"}: ${item.title}`} className="group pointer-events-auto inline-flex items-center gap-2 rounded-sm py-1 text-sm font-semibold tracking-wider text-white/85 uppercase outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white">
                {item.action ?? "View project"}
                <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" />
              </a>
            </Rise>
          )}
        </Accordion.Content>
      </motion.div>
    </Accordion.Item>
  );
}

/** Upright image panels side by side; one is always open. Where it is narrow, they stack as rows instead. */
export function VerticalAccordion({ items, value, defaultValue, onValueChange, openOn = "hover", openSize = 4, className }: VerticalAccordionProps) {
  const valueOf = (item: VerticalAccordionItem) => item.value ?? item.title;
  const [inner, setInner] = React.useState(defaultValue ?? (items[0] && valueOf(items[0])) ?? "");
  const current = value ?? inner;
  const open = (next: string) => {
    if (next === current) return;
    setInner(next);
    onValueChange?.(next);
  };
  return (
    <div className={cn("@container/accordion h-[37.5rem] w-full", className)}>
      <Accordion.Root type="single" orientation="horizontal" value={current} onValueChange={open} className="flex size-full flex-col gap-2 @xl/accordion:flex-row @4xl/accordion:gap-4">
        {items.map((item) => (
          <Panel key={valueOf(item)} item={item} value={valueOf(item)} open={current === valueOf(item)} openSize={openSize} onHover={openOn === "hover" ? () => open(valueOf(item)) : undefined} />
        ))}
      </Accordion.Root>
    </div>
  );
}
