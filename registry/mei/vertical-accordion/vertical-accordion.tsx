"use client";

import * as React from "react";
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { Accordion } from "radix-ui";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type VerticalAccordionItem = {
  title: string;
  /** Printed on the cover, and small at the foot of the spine. */
  image: string;
  /** Short text under the title on the cover. */
  category?: string;
  /** Adds a link to the open book. */
  href?: string;
  /** Text of the link. "View project" by default. */
  action?: string;
  /** Color of the spine. The title on it is white, so pick a dark one. */
  color?: string;
  /** Identifies the item; the title when left out. */
  value?: string;
};

export type VerticalAccordionProps = {
  items: VerticalAccordionItem[];
  /** The open book. */
  value?: string;
  /** Starts on the first book when left out. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** What opens a book. With `hover`, clicks, taps and the keyboard work too. */
  openOn?: "hover" | "click";
  /** How many times wider the open book is than a spine. Less where it is narrow, so the spines stay readable. */
  openSize?: number;
  /** What the spines are made of: cloth, leather with gold letters, plain paper, or the book's own picture. */
  variant?: VerticalAccordionVariant;
  /** Any CSS color for all spines, in shades of it. A book's own color wins. */
  color?: string;
  /** Any CSS color for the shelf. */
  shelf?: string;
  className?: string;
};

export type VerticalAccordionVariant = "cloth" | "leather" | "paper" | "photo";

const cloth = ["#14504F", "#A3561F", "#9C3A2A", "#3F6F80", "#2A3463", "#5B5A2C"];
// the raised bands across a leather spine, lit from above
const bands =
  "bg-[linear-gradient(transparent_2.5%,#ffffff40_2.8%,#0007_4%,transparent_4.3%_87%,#ffffff40_87.3%,#0007_88.5%,transparent_88.8%)]";
const heights = [0.95, 0.885, 1, 0.915, 0.965];
const spring = { type: "spring", stiffness: 105, damping: 16 } as const;
const THIN = 30; // a spine any thinner is hard to read and to tap
const OPEN = (80 * Math.PI) / 180; // not quite flat, so the open book keeps its thickness

/** Follows `on` with the spring that moves the whole shelf. */
function useSprung(on: boolean) {
  const reduce = useReducedMotion();
  const progress = useMotionValue(on ? 1 : 0);
  React.useEffect(() => {
    if (reduce) return progress.jump(on ? 1 : 0);
    const run = animate(progress, on ? 1 : 0, spring);
    return () => run.stop();
  }, [on, reduce, progress]);
  return progress;
}

// the cover and the back both run away from the viewer until the book turns
const side = "absolute bottom-0 left-0 h-full w-[calc(var(--c)*var(--cover))] origin-left [transform:rotateY(90deg)]";

function Book({ item, value, index, openIndex, size, variant, shade, onHover }: { variant: VerticalAccordionVariant; shade?: string; item: VerticalAccordionItem; value: string; index: number; openIndex: number; size: number; onHover?: () => void }) {
  const open = index === openIndex;
  const progress = useSprung(open);

  // all lengths are in spines: a book takes `width` on the shelf, and turns exactly as far as it takes to fill that
  const cover = (size - Math.cos(OPEN)) / Math.sin(OPEN);
  const width = useTransform(progress, (p) => Math.max(0.2, 1 + p * (size - 1)));
  const turn = useTransform(width, (w) => Math.atan2(cover, 1) - Math.acos(Math.min(1, w / Math.hypot(1, cover))));
  const facing = useTransform(turn, (a) => Math.min(1, Math.max(0, Math.sin(a))));
  const text = useTransform(progress, [0.45, 0.95], [0, 1]);

  // 1 while the open book stands before this one, which is then pushed along the shelf; its top lags behind and sways
  const pushed = useVelocity(useSprung(openIndex < index));
  const lean = useSpring(useTransform(() => Math.max(-6, Math.min(6, -2.7 * pushed.get())) * (1 - Math.min(1, Math.max(0, progress.get())))), { stiffness: 150, damping: 13 });

  const dye = item.color ?? (shade ? `color-mix(in oklab, ${shade}, #000 ${[0, 20, 8, 30, 14][index % 5]}%)` : cloth[index % cloth.length]);
  const paper = variant === "paper";
  const color = paper ? `color-mix(in oklab, ${dye} 9%, #F3EDE1)` : variant === "leather" ? `color-mix(in oklab, ${dye}, #000 28%)` : dye;
  const style = {
    "--cover": cover,
    "--tall": heights[index % heights.length],
    "--w": width,
    "--cos": useTransform(turn, Math.cos),
    "--turn": useTransform(turn, (a) => `${a}rad`),
    "--lean": useTransform(lean, (a) => `${a}deg`),
  } as React.ComponentProps<typeof motion.div>["style"];

  return (
    <Accordion.Item value={value} asChild>
      <motion.div
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") onHover?.();
        }}
        style={style}
        className="relative h-full w-[calc(var(--c)*var(--w))] shrink-0 [transform-style:preserve-3d]"
      >
        {/* first, so that Tab goes from a book to its own link; in front of the spine for the focus ring */}
        <Accordion.Header className="absolute inset-x-0 bottom-0 h-[calc(var(--tall)*100%)] [transform:translateZ(1px)]">
          <Accordion.Trigger aria-label={item.title} className="pointer-events-auto block size-full cursor-pointer rounded-[5px] outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset data-[state=open]:pointer-events-none" />
        </Accordion.Header>

        {/* stands on the edge that the spine and the cover share, and turns around it */}
        <div className="absolute bottom-0 left-0 h-[calc(var(--tall)*100%)] w-0 origin-bottom-left [transform-style:preserve-3d] [transform:translateX(calc(var(--c)*var(--cos)))_rotateZ(var(--lean))_rotateY(calc(var(--turn)*-1))]">
          <div aria-hidden className={cn(side, "-ml-[var(--c)]")} style={{ background: `linear-gradient(90deg, ${color}, #000)` }} />

          <div aria-hidden className="absolute top-0 left-[calc(var(--c)*-1)] flex h-full w-[var(--c)] flex-col items-center gap-3 overflow-hidden rounded-[3px] py-5" style={{ background: color, color: paper ? "#2A211A" : variant === "leather" ? "#E8CB8C" : "#fff" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- works outside Next.js too */}
            {variant === "photo" && <img src={item.image} alt="" draggable={false} className="absolute inset-0 size-full object-cover brightness-[0.55]" />}
            {paper && <div className="absolute inset-x-0 bottom-0 h-16" style={{ background: dye }} />}
            {variant === "leather" && <div className={cn("absolute inset-0", bands)} />}
            <div className={cn("absolute inset-0 bg-linear-to-r via-white/15 via-20%", paper ? "from-black/20 to-black/20" : "from-black/45 to-black/35")} />
            <span className="relative min-h-0 flex-1 truncate text-[clamp(0.8rem,calc(var(--c)*0.24),1.25rem)] font-semibold tracking-tight [writing-mode:vertical-rl]">{item.title}</span>
            {/* eslint-disable-next-line @next/next/no-img-element -- works outside Next.js too */}
            <img src={item.image} alt="" draggable={false} className="relative size-6 shrink-0 rounded-full object-cover" />
            <motion.div className="absolute inset-0 bg-black" style={{ opacity: useTransform(facing, [0, 1], [0, 0.55]) }} />
          </div>

          <div className={cn(side, "text-white")}>
            {/* only the picture is clipped: Chrome ignores the pointer on a turned box that clips, and with it the link */}
            <div aria-hidden className="absolute inset-0 overflow-hidden rounded-r-[5px] bg-neutral-900">
              {/* eslint-disable-next-line @next/next/no-img-element -- works outside Next.js too */}
              <img src={item.image} alt="" draggable={false} className="size-full object-cover" />
              <div className="absolute inset-0 bg-linear-to-t from-black/80 to-transparent to-60%" />
              {/* the groove where the cover bends */}
              <div className="absolute inset-y-0 left-0 w-[6%] bg-[linear-gradient(90deg,#0006,#fff3_27%,#0003_53%,#0000)]" />
              <motion.div className="absolute inset-0 bg-black" style={{ opacity: useTransform(facing, [0, 1], [0.72, 0]) }} />
            </div>
            <Accordion.Content forceMount inert={!open} asChild>
              <motion.div style={{ opacity: text }} className="absolute inset-x-0 bottom-0 p-[clamp(0.75rem,4cqw,2.25rem)]">
                {/* hidden from assistive tech: the button above already says it */}
                <p aria-hidden className="text-[clamp(1.125rem,5cqw,3rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-balance">{item.title}</p>
                {(item.category || item.href) && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium @md/accordion:text-sm">
                    {item.category && <span className="text-white/75">{item.category}</span>}
                    {item.category && item.href && <span aria-hidden className="hidden h-px w-5 bg-white/50 @xl/accordion:block" />}
                    {item.href && (
                      <a href={item.href} aria-label={`${item.action ?? "View project"}: ${item.title}`} className={cn("group inline-flex items-center gap-1 rounded-sm -mx-1.5 px-1.5 py-1 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-white", open && "pointer-events-auto")}>
                        {item.action ?? "View project"}
                        <ArrowUpRight aria-hidden className="size-3.5 shrink-0 transition-transform @md/accordion:size-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" />
                      </a>
                    )}
                  </div>
                )}
              </motion.div>
            </Accordion.Content>
          </div>
        </div>
      </motion.div>
    </Accordion.Item>
  );
}

/** Books on a shelf; one is always turned to show its cover. */
export function VerticalAccordion({ items, value, defaultValue, onValueChange, openOn = "hover", openSize = 9, variant = "cloth", color, shelf = "#4A4036", className }: VerticalAccordionProps) {
  const valueOf = (item: VerticalAccordionItem) => item.value ?? item.title;
  const [inner, setInner] = React.useState(defaultValue ?? (items[0] && valueOf(items[0])) ?? "");
  const current = value ?? inner;
  const open = (next: string) => {
    if (next === current) return;
    setInner(next);
    onValueChange?.(next);
  };
  const others = items.length - 1;
  const gaps = others * 3;
  const root = React.useRef<HTMLDivElement>(null);
  const [room, setRoom] = React.useState(Infinity);
  React.useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);
  const size = Math.max(2, Math.min(openSize, (room - gaps) / THIN - others));
  return (
    <div ref={root} className={cn("@container/accordion relative h-[37.5rem] w-full [perspective:1700px] [perspective-origin:50%_36%]", className)}>
      <Accordion.Root
        type="single"
        orientation="horizontal"
        value={current}
        onValueChange={open}
        // Lets the pointer through to the link, which lies further back in space.
        // --c is the thickness of a book: what is left after the gaps, shared by the spines and the open book
        style={{ "--gaps": `${gaps}px`, "--spines": others + size } as React.CSSProperties}
        className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex gap-[3px] [transform-style:preserve-3d] [--c:calc((100cqw-var(--gaps))/var(--spines))]"
      >
        {items.map((item, i) => (
          <Book key={valueOf(item)} item={item} value={valueOf(item)} index={i} openIndex={items.findIndex((other) => valueOf(other) === current)} size={size} variant={variant} shade={color} onHover={openOn === "hover" ? () => open(valueOf(item)) : undefined} />
        ))}
      </Accordion.Root>
      <div aria-hidden style={{ backgroundImage: `linear-gradient(${shelf}, color-mix(in oklab, ${shelf}, #000 50%))` }} className="absolute inset-x-0 bottom-0 h-6 rounded-[3px] shadow-[0_18px_30px_-12px_rgb(0_0_0/0.7),inset_0_1px_rgb(255_255_255/0.18)]" />
    </div>
  );
}
