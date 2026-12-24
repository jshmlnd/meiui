"use client";

import { ArrowLeft, ArrowRight, Lock, RotateCw } from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Tabs } from "radix-ui";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { paint } from "@/registry/mei/tint/tint";

/**
 * tabs: a strip of tabs above the address.
 * compact: one row, where the open tab stretches to hold the address.
 * sidebar: tabs and address in a column beside the page.
 * floating: the page fills the window, with the controls floating over it.
 */
export type BrowserVariant = "tabs" | "compact" | "sidebar" | "floating";
export type BrowserPage = {
  title: string;
  /** Shown in the address bar as it is. */
  url: string;
  /** Anything: a picture, or live components. */
  content: React.ReactNode;
  /** The first letter of the title without it. */
  icon?: React.ReactNode;
};

export type BrowserProps = {
  pages: BrowserPage[];
  variant?: BrowserVariant;
  /** Any CSS color for the frame around the page. Text on it turns black or white to suit. */
  color?: string;
  /** How the window arrives when it scrolls into view. */
  enter?: "tilt" | "rise" | "none";
  /** Seconds before it moves on to the next page; 0 stays. It waits while pointed at, and stops once a visitor picks a page. */
  interval?: number;
  /** What it shows, for screen readers. */
  label?: string;
  className?: string;
};

const arrivals = { tilt: { rotateX: 32, scale: 0.9, y: 40 }, rise: { rotateX: 0, scale: 0.94, y: 56 }, none: { rotateX: 0, scale: 1, y: 0 } };
const spring = { type: "spring" as const, stiffness: 420, damping: 36 };
const still = { duration: 0 };
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

const Dots = () => (
  <span aria-hidden className="flex shrink-0 gap-1.5 px-1.5">
    {[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-foreground/20" />)}
  </span>
);
const Icon = ({ page }: { page: BrowserPage }) => (
  <span aria-hidden className="relative grid size-4 shrink-0 place-items-center overflow-hidden rounded-[5px] bg-foreground/15 text-[10px] font-semibold uppercase [&_svg]:size-3">{page.icon ?? page.title[0]}</span>
);

/** A browser window with working tabs around your own pages. */
export function Browser({ pages, variant = "tabs", color, enter = "tilt", interval = 5, label = "Browser", className }: BrowserProps) {
  const reduce = useReducedMotion();
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const arrived = useInView(ref, { amount: 0.3, once: true });
  // the pages visited in order, and where the back and forward buttons are among them
  const [{ trail, at, loads, way }, set] = useState({ trail: [0], at: 0, loads: 0, way: 0 });
  const [typed, setTyped] = useState(0);
  const [waits, setWaits] = useState(false);
  const [taken, setTaken] = useState(false);

  const index = Math.min(trail[at], pages.length - 1);
  const page = pages[index];
  const first = pages[0]?.url.length ?? 0;
  const ready = reduce || typed >= first; // the first address is typed before anything loads
  const move = reduce ? still : spring;

  // a click reaches Radix twice, by the press and by the focus: only the first counts
  const visit = (next: number) => set((s) => next === s.trail[s.at] ? s : ({ trail: [...s.trail.slice(0, s.at + 1), next].slice(-50), at: Math.min(s.at + 1, 49), loads: s.loads + 1, way: Math.sign(next - s.trail[s.at]) }));
  const step = (by: number) => {
    setTaken(true);
    set((s) => ({ ...s, at: s.at + by, loads: s.loads + 1, way: by }));
  };

  useEffect(() => {
    if (!arrived || ready) return;
    const t = setTimeout(() => setTyped((n) => n + 1), typed ? 25 + Math.random() * 45 : 500);
    return () => clearTimeout(t);
  }, [arrived, ready, typed]);

  useEffect(() => {
    if (reduce || !ready || !inView || waits || taken || !interval || pages.length < 2) return;
    const t = setTimeout(() => visit((index + 1) % pages.length), interval * 1000);
    return () => clearTimeout(t);
  }, [reduce, ready, inView, waits, taken, interval, index, pages.length]);

  if (!page) return null;

  const nav = (
    <span className="flex shrink-0">
      {([["Back", ArrowLeft, at < 1, () => step(-1)], ["Forward", ArrowRight, at > trail.length - 2, () => step(1)], ["Reload", RotateCw, false, () => step(0)]] as const).map(([name, Glyph, off, press]) => (
        <button key={name} type="button" aria-label={name} disabled={off || !ready} onClick={press} className={cn("group grid size-8 place-items-center rounded-full text-muted-foreground transition-colors not-disabled:hover:bg-foreground/10 not-disabled:hover:text-foreground disabled:opacity-40", ring)}>
          <Glyph className={cn("size-4 transition-transform duration-300 motion-reduce:transition-none", name === "Back" && "group-active:-translate-x-1", name === "Forward" && "group-active:translate-x-1", name === "Reload" && "group-active:rotate-90")} />
        </button>
      ))}
    </span>
  );
  const address = (
    <>
      <Lock aria-hidden className="size-3 shrink-0 text-muted-foreground" />
      <span className="sr-only">{page.url}</span>
      <span aria-hidden className="truncate">
        {ready ? page.url : pages[0].url.slice(0, typed)}
        {!ready && <span className="ml-px inline-block h-[1.1em] w-px animate-pulse bg-foreground align-text-bottom" />}
      </span>
    </>
  );
  const bar = <span className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-full bg-muted px-3 text-[13px]">{address}</span>;
  // measured only when the page changes: while the window is still tilted it would be measured wrong
  const marker = (shape: string) => <motion.span layoutId={`${id}-tab`} layoutDependency={index} transition={move} className={cn("absolute inset-0", shape)} />;
  // one row in which the open tab is also the address bar
  const pills = (
    <Tabs.List aria-label="Pages" className="flex min-w-0 flex-1 justify-center gap-1">
      {pages.map((p, i) => (
        <Tabs.Trigger key={i} value={String(i)} asChild>
          <motion.button layout layoutDependency={index} transition={move} style={{ borderRadius: 16 }} aria-label={p.title} className={cn("flex h-8 min-w-0 items-center gap-2 px-2 text-[13px]", i === index ? "w-72 bg-muted px-3" : "shrink-0 text-muted-foreground hover:text-foreground", ring)}>
            <motion.span layout="position" layoutDependency={index} transition={move} className="flex min-w-0 items-center gap-2">
              {i === index ? address : <Icon page={p} />}
            </motion.span>
          </motion.button>
        </Tabs.Trigger>
      ))}
    </Tabs.List>
  );
  const frame = paint(color);

  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      onPointerEnter={() => setWaits(true)}
      onPointerLeave={() => setWaits(false)}
      onFocus={() => setWaits(true)}
      onBlur={() => setWaits(false)}
      className={cn("@container flex aspect-[16/11] w-full max-w-4xl flex-col perspective-[1400px]", className)}
    >
      <Tabs.Root value={String(index)} onValueChange={(v) => { setTaken(true); visit(Number(v)); }} orientation={variant === "sidebar" ? "vertical" : "horizontal"} asChild>
        <motion.div
          key={enter}
          initial={arrivals[enter]}
          animate={arrived || reduce ? arrivals.none : undefined}
          transition={reduce ? still : { type: "spring", stiffness: 70, damping: 15 }}
          className={cn("relative flex min-h-0 flex-1 origin-bottom overflow-hidden rounded-xl border bg-background text-foreground shadow-2xl shadow-black/25", variant === "sidebar" ? "flex-row" : "flex-col")}
        >
          {variant === "tabs" && (
            <div style={frame} className="bg-card text-foreground">
              <div className="flex items-end gap-2 bg-foreground/8 px-2 pt-2">
                <span className="mb-3"><Dots /></span>
                <Tabs.List aria-label="Pages" className="flex min-w-0 flex-1">
                  {pages.map((p, i) => (
                    <Tabs.Trigger key={i} value={String(i)} className={cn("relative flex h-9 max-w-52 min-w-0 flex-1 items-center gap-2 rounded-t-lg px-3 text-[13px] transition-colors", i === index ? "text-foreground" : "text-muted-foreground hover:text-foreground", ring)}>
                      {/* two small curves join the open tab to the bar below */}
                      {i === index && marker("rounded-t-lg bg-card before:absolute before:bottom-0 before:-left-2 before:size-2 before:bg-[radial-gradient(circle_at_0_0,transparent_0.5rem,var(--card)_calc(0.5rem+0.5px))] after:absolute after:-right-2 after:bottom-0 after:size-2 after:bg-[radial-gradient(circle_at_100%_0,transparent_0.5rem,var(--card)_calc(0.5rem+0.5px))]")}
                      <span className="relative flex min-w-0 items-center gap-2"><Icon page={p} /><span className="truncate @max-md:hidden">{p.title}</span></span>
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>
              </div>
              <div className="flex items-center gap-1.5 border-b p-1.5">{nav}{bar}</div>
            </div>
          )}
          {variant === "compact" && <div style={frame} className="flex items-center gap-2 border-b bg-card p-2 text-foreground"><Dots /><span className="@max-md:hidden">{nav}</span>{pills}</div>}
          {variant === "sidebar" && (
            <div style={frame} className="flex w-48 shrink-0 flex-col gap-2 bg-card p-2 text-foreground @max-lg:w-12">
              <span className="flex h-8 items-center justify-between @max-lg:hidden"><Dots />{nav}</span>
              <span className="flex @max-lg:hidden">{bar}</span>
              <Tabs.List aria-label="Pages" className="mt-1 flex flex-col gap-0.5">
                {pages.map((p, i) => (
                  <Tabs.Trigger key={i} value={String(i)} className={cn("relative flex h-8 items-center rounded-lg px-2 text-[13px] transition-colors", i === index ? "text-foreground" : "text-muted-foreground hover:text-foreground", ring)}>
                    {i === index && marker("rounded-lg bg-foreground/12")}
                    <span className="relative flex min-w-0 items-center gap-2"><Icon page={p} /><span className="truncate @max-lg:sr-only">{p.title}</span></span>
                  </Tabs.Trigger>
                ))}
              </Tabs.List>
            </div>
          )}
          <div className={cn("relative min-h-0 min-w-0 flex-1 overflow-hidden bg-background", variant === "sidebar" && "border-l")}>
            {ready && !reduce && (
              <motion.span key={loads} aria-hidden style={{ backgroundColor: color ?? "var(--primary)" }} initial={{ scaleX: 0, opacity: 1 }} animate={{ scaleX: [0, 0.65, 1], opacity: [1, 1, 0] }} transition={{ duration: 0.9, times: [0, 0.5, 1], ease: "easeOut" }} className="absolute inset-x-0 top-0 z-10 h-0.5 origin-left" />
            )}
            <AnimatePresence initial={!reduce} custom={way}>
              {ready && (
                <Tabs.Content key={`${index} ${loads}`} value={String(index)} forceMount asChild>
                  <motion.div
                    custom={way}
                    variants={{
                      from: (w: number) => ({ x: `${w * 12}%`, y: w ? 0 : 16, opacity: 0, filter: "blur(8px)" }),
                      here: { x: 0, y: 0, opacity: 1, filter: "blur(0px)" },
                      gone: (w: number) => ({ x: `${w * -12}%`, opacity: 0, filter: "blur(8px)" }),
                    }}
                    initial="from"
                    animate="here"
                    exit="gone"
                    transition={reduce ? still : { duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className={cn("absolute inset-0 overflow-y-auto [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] [scrollbar-width:thin]", ring, "focus-visible:ring-inset")}
                  >
                    {page.content}
                  </motion.div>
                </Tabs.Content>
              )}
            </AnimatePresence>
          </div>
          {variant === "floating" && (
            <motion.div style={frame} initial={{ x: "-50%", y: 80 }} animate={{ x: "-50%", y: arrived || reduce ? 0 : 80 }} transition={reduce ? still : { type: "spring", stiffness: 160, damping: 18, delay: 0.25 }} className="absolute bottom-3 left-1/2 z-20 flex w-[min(30rem,calc(100%-1.5rem))] items-center gap-1 rounded-full border bg-card/85 p-1 text-foreground shadow-xl shadow-black/25 backdrop-blur-xl">
              {/* on a narrow window the address needs the room */}
              <span className="@max-md:hidden">{nav}</span>{pills}
            </motion.div>
          )}
        </motion.div>
      </Tabs.Root>
    </div>
  );
}
