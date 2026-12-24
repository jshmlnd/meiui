"use client";

import { AppWindow, Search } from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Tabs } from "radix-ui";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { tint } from "@/registry/mei/tint/tint";

/**
 * sidebar: the views in a column, by name.
 * rail: a narrow strip of icons with small names below them.
 * toolbar: the views in the middle of the title bar.
 * palette: a search field on top that finds and opens the views.
 */
export type ApplicationVariant = "sidebar" | "rail" | "toolbar" | "palette";
export type ApplicationView = {
  title: string;
  icon: React.ReactNode;
  /** Anything: a picture, or live components. */
  content: React.ReactNode;
  /** A small number or word beside the title, such as unread messages. */
  badge?: string | number;
};

export type ApplicationProps = {
  /** The app's name: in the window, and what screen readers call it. */
  name: string;
  /** The app's icon, which the window opens from and folds back into. */
  icon?: React.ReactNode;
  views: ApplicationView[];
  variant?: ApplicationVariant;
  /** Any CSS color for the icon and the open view. Components inside that use the primary color take it too. */
  color?: string;
  /** How the window arrives when it scrolls into view. */
  enter?: "launch" | "rise" | "none";
  /** Seconds before it moves on to the next view; 0 stays. It waits while pointed at, and stops once a visitor picks a view. */
  interval?: number;
  className?: string;
};

const here = { scaleX: 1, scaleY: 1, y: 0, opacity: 1, filter: "blur(0px)" };
const below = { ...here, scaleX: 0.94, scaleY: 0.94, y: 56 };
const folded = { ...here, scaleX: 0.06, scaleY: 0.06, opacity: 0, filter: "blur(6px)" }; // inside the icon
const still = { duration: 0 };
const slide = { type: "spring" as const, stiffness: 420, damping: 36 };
// it shoots up first and widens after, and goes back the other way around
const opening = { scaleY: { type: "spring", stiffness: 190, damping: 21 }, scaleX: { type: "spring", stiffness: 110, damping: 17 }, y: { type: "spring", stiffness: 110, damping: 17 }, opacity: { duration: 0.12 }, filter: { duration: 0.3 } } as const;
const folding = { duration: 0.42, ease: [0.6, 0, 0.8, 0.3], scaleX: { duration: 0.32, ease: [0.4, 0, 0.6, 1] }, opacity: { duration: 0.1, delay: 0.32 } } as const;
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The window of a desktop app, with working views and an icon to open it from. */
export function Application({ name, icon = <AppWindow />, views, variant = "sidebar", color, enter = "launch", interval = 5, className }: ApplicationProps) {
  const reduce = useReducedMotion();
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLButtonElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const arrived = useInView(ref, { amount: 0.3, once: true });
  const [{ at, way }, set] = useState({ at: 0, way: 0 });
  const [picked, setPicked] = useState<{ open: boolean; enter: string }>(); // nobody opened or folded it yet
  const [query, setQuery] = useState("");
  const [waits, setWaits] = useState(false);
  const [taken, setTaken] = useState(false);

  const index = Math.min(at, views.length - 1);
  const view = views[index];
  // another entrance starts over
  const known = picked?.enter === enter ? picked.open : undefined;
  const open = known ?? (reduce || enter !== "launch");
  const launching = known === undefined && !open && arrived;
  const palette = variant === "palette";
  const wanted = palette ? query.trim().toLowerCase() : "";
  const found = views.map((v, i) => ({ v, i })).filter(({ v }) => v.title.toLowerCase().includes(wanted));

  const visit = (next: number) => set((s) => (next === s.at ? s : { at: next, way: Math.sign(next - s.at) }));
  const fold = (on: boolean) => {
    setPicked({ open: !on, enter });
    // the button that was pressed goes away, so its counterpart takes the focus
    requestAnimationFrame(() => (on ? iconRef.current : windowRef.current?.querySelector<HTMLElement>("[data-fold]"))?.focus({ preventScroll: true }));
  };

  useEffect(() => {
    if (!launching) return;
    const t = setTimeout(() => setPicked({ open: true, enter }), 1000); // two bounces of the icon
    return () => clearTimeout(t);
  }, [launching, enter]);

  useEffect(() => {
    if (reduce || !open || !inView || waits || taken || !interval || views.length < 2) return;
    const t = setTimeout(() => visit((index + 1) % views.length), interval * 1000);
    return () => clearTimeout(t);
  }, [reduce, open, inView, waits, taken, interval, index, views.length]);

  if (!view) return null;

  const dots = (
    <button type="button" data-fold aria-label={`Minimize ${name}`} onClick={() => fold(true)} className={cn("group flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2", ring)}>
      {[0, 1, 2].map((i) => (
        <span key={i} className="grid size-2.5 shrink-0 place-items-center rounded-full bg-foreground/20 transition-colors group-hover:bg-foreground/35">
          {i === 1 && <span className="h-px w-1.5 bg-background opacity-0 transition-opacity group-hover:opacity-100" />}
        </span>
      ))}
    </button>
  );
  const trigger = (shape: string, title: string, badgeShape: string, list = found) =>
    list.map(({ v, i }) => (
      <Tabs.Trigger key={i} value={String(i)} className={cn("relative flex items-center transition-colors", shape, i === index ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground", ring)}>
        {/* measured only when the view changes: while the window springs open it would be measured shrunk */}
        {i === index && <motion.span layoutId={`${id}-view`} layoutDependency={index} transition={reduce ? still : slide} className="absolute inset-0 rounded-[inherit] bg-primary" />}
        <span aria-hidden className="relative grid size-4 shrink-0 place-items-center [&_svg]:size-4">{v.icon}</span>
        <span className={cn("relative truncate", title)}>{v.title}</span>
        {v.badge !== undefined && <span className={cn("relative rounded-full px-1.5 text-[11px] leading-4 tabular-nums", i === index ? "bg-primary-foreground/20" : "bg-foreground/10", badgeShape)}>{v.badge}</span>}
      </Tabs.Trigger>
    ));
  const row = "h-8 gap-2 rounded-lg px-2.5 text-[13px] @max-lg:justify-center";

  return (
    <div
      ref={ref}
      role="group"
      aria-label={name}
      style={tint(color)}
      onPointerEnter={() => setWaits(true)}
      onPointerLeave={() => setWaits(false)}
      onFocus={() => setWaits(true)}
      onBlur={() => setWaits(false)}
      className={cn("@container relative flex aspect-[16/11] min-h-80 w-full max-w-4xl flex-col", className)}
    >
      <Tabs.Root value={String(index)} onValueChange={(v) => { setTaken(true); visit(Number(v)); }} orientation={variant === "toolbar" ? "horizontal" : "vertical"} asChild>
        <motion.div
          ref={windowRef}
          key={enter}
          inert={!open}
          initial={enter === "launch" ? folded : enter === "rise" ? below : here}
          animate={!open ? folded : arrived || reduce || known ? here : undefined}
          transition={reduce ? still : open ? opening : folding}
          className={cn("flex min-h-0 flex-1 origin-[50%_calc(100%-2rem)] overflow-hidden rounded-xl border bg-background text-foreground shadow-2xl shadow-black/25", variant === "toolbar" || palette ? "flex-col" : "flex-row")}
        >
          {variant === "sidebar" && (
            <div className="flex w-48 shrink-0 flex-col gap-3 border-r bg-muted/60 p-2 @max-lg:w-14">
              <span className="flex @max-lg:-mx-1 @max-lg:justify-center">{dots}</span>
              <Tabs.List aria-label="Views" className="flex flex-col gap-0.5">{trigger(row, "@max-lg:sr-only", "ml-auto @max-lg:hidden")}</Tabs.List>
            </div>
          )}
          {variant === "rail" && (
            <div className="flex w-20 shrink-0 flex-col items-center gap-3 border-r bg-muted/60 p-2 @max-lg:w-14">
              <span className="-mx-1 flex">{dots}</span>
              <Tabs.List aria-label="Views" className="flex w-full flex-col gap-1">{trigger("w-full flex-col justify-center gap-1 rounded-xl px-1 py-2 text-[11px] leading-tight", "max-w-full @max-lg:sr-only", "absolute top-0.5 right-1 @max-lg:hidden")}</Tabs.List>
            </div>
          )}
          {variant === "toolbar" && (
            <div className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b bg-muted/60 p-1.5">
              {/* the grid would stretch it */}
              <span className="flex">{dots}</span>
              <Tabs.List aria-label="Views" className="flex gap-0.5">{trigger("h-8 gap-2 rounded-lg px-3 text-[13px]", "@max-lg:sr-only", "@max-lg:hidden")}</Tabs.List>
            </div>
          )}
          {palette && (
            <div className="flex shrink-0 items-center gap-2 border-b px-2 py-2.5">
              {dots}
              <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <input
                type="text"
                value={query}
                placeholder={`Search ${name}`}
                aria-label={`Search ${name}`}
                onChange={(e) => {
                  setTaken(true);
                  setQuery(e.target.value);
                  const first = views.findIndex((v) => v.title.toLowerCase().includes(e.target.value.trim().toLowerCase()));
                  if (e.target.value.trim() && first >= 0) visit(first);
                }}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowDown") return;
                  e.preventDefault();
                  windowRef.current?.querySelector<HTMLElement>("[role=tab][data-state=active], [role=tab]")?.focus();
                }}
                className="h-7 min-w-0 flex-1 bg-transparent text-base caret-primary outline-none placeholder:text-muted-foreground"
              />
            </div>
          )}
          <div className={cn("flex min-h-0 min-w-0 flex-1", !palette && "flex-col")}>
            {palette && (
              <div className="w-52 shrink-0 border-r p-2 @max-lg:w-14">
                <Tabs.List aria-label="Views" className="flex flex-col gap-0.5">{trigger(row, "@max-lg:sr-only", "ml-auto @max-lg:hidden")}</Tabs.List>
                <p role="status" className="px-2.5 text-[13px] wrap-anywhere text-muted-foreground @max-lg:px-0 @max-lg:text-center">{!found.length && "No view by that name"}</p>
              </div>
            )}
            {(variant === "sidebar" || variant === "rail") && (
              <div aria-hidden className="relative h-11 shrink-0 overflow-hidden border-b text-sm font-semibold">
                {/* the old title rolls out as the new one rolls in */}
                <AnimatePresence initial={false} custom={way}>
                  <motion.span key={index} custom={way} variants={{ from: (w: number) => ({ y: `${w * 100}%` }), here: { y: 0 }, gone: (w: number) => ({ y: `${w * -100}%` }) }} initial="from" animate="here" exit="gone" transition={reduce ? still : slide} className="absolute inset-0 flex items-center px-4">{view.title}</motion.span>
                </AnimatePresence>
              </div>
            )}
            <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
              <AnimatePresence initial={false} custom={way}>
                <Tabs.Content key={index} value={String(index)} forceMount asChild>
                  <motion.div
                    custom={way}
                    variants={{
                      from: (w: number) => ({ [variant === "toolbar" ? "x" : "y"]: w * 32, opacity: 0, filter: "blur(8px)" }),
                      here: { x: 0, y: 0, opacity: 1, filter: "blur(0px)" },
                      gone: (w: number) => ({ [variant === "toolbar" ? "x" : "y"]: w * -32, opacity: 0, filter: "blur(8px)" }),
                    }}
                    initial="from"
                    animate="here"
                    exit="gone"
                    transition={reduce ? still : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className={cn("absolute inset-0 overflow-y-auto [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] [scrollbar-width:thin]", ring, "focus-visible:ring-inset")}
                  >
                    {view.content}
                  </motion.div>
                </Tabs.Content>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </Tabs.Root>
      <div className={cn("absolute inset-x-0 bottom-0 grid justify-center", open && "pointer-events-none")}>
        <motion.button
          ref={iconRef}
          type="button"
          aria-label={`Open ${name}`}
          inert={open}
          onClick={() => fold(false)}
          initial={false}
          animate={open ? { scale: 0.5, opacity: 0, y: 0 } : { scale: 1, opacity: 1, y: launching ? [0, -44, 0, -20, 0] : 0 }}
          transition={reduce ? still : { type: "spring", stiffness: 420, damping: 22, opacity: { duration: 0.12 }, y: launching ? { duration: 0.95, times: [0, 0.28, 0.56, 0.78, 1], ease: ["easeOut", "easeIn", "easeOut", "easeIn"] } : still }}
          className={cn("grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-xl shadow-black/25 [&_svg]:size-8", ring, "focus-visible:ring-offset-2 focus-visible:ring-offset-background")}
        >
          {icon}
        </motion.button>
      </div>
    </div>
  );
}
