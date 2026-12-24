"use client";

import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity, type MotionValue } from "motion/react";
import { Tooltip as Primitive } from "radix-ui";
import { createContext, useContext, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { paint, tint } from "@/registry/mei/tint/tint";

/**
 * default: a small label that springs out of its trigger.
 * rich: a card with a picture, a title and a description.
 * shortcut: a label with keys that get pressed as it opens.
 * cursor: a label that follows the pointer and leans into the movement.
 * gooey: a blob that pulls itself out of the trigger, with drops hanging on.
 */
export type TooltipVariant = "default" | "rich" | "shortcut" | "cursor" | "gooey";

export type TooltipProps = {
  /** The text, or the title of a rich tooltip. */
  label: string;
  /** What the tooltip is about: one element that can take focus, such as a button or a link. */
  children: React.ReactElement;
  variant?: TooltipVariant;
  /** Rich only: the text under the title. */
  description?: string;
  /** Rich only: a picture above the title. It is decoration, so screen readers skip it. */
  media?: React.ReactNode;
  /** Shortcut only, such as ["mod", "K"]. mod, shift and alt are shown the way the visitor's system writes them. */
  keys?: string[];
  /** Turns to the other side when there is no room. A cursor tooltip always stays by the pointer. */
  side?: "top" | "right" | "bottom" | "left";
  /** Milliseconds of hovering before it opens. Keyboard focus opens it at once. */
  delay?: number;
  /** Lets the pointer reach what the tooltip covers. For short labels in tight places; people can't hover such a tooltip to read on. */
  passThrough?: boolean;
  /** Any CSS color for the tooltip. Its text turns black or white to suit. */
  color?: string;
  /** Merged onto the tooltip. */
  className?: string;
};

const Grouped = createContext(false);

/** Tooltips inside open without a delay once one of them has been open, as in a toolbar. */
export function TooltipGroup({ delay = 300, children }: { delay?: number; children: React.ReactNode }) {
  return (
    <Grouped value>
      <Primitive.Provider delayDuration={delay}>{children}</Primitive.Provider>
    </Grouped>
  );
}

const mac = { mod: ["⌘", "Command"], shift: ["⇧", "Shift"], alt: ["⌥", "Option"] };
const other = { mod: ["Ctrl", "Control"], shift: ["Shift", "Shift"], alt: ["Alt", "Alt"] };
/** [shown, spoken]. Runs only once a tooltip is open, so never on the server. */
const keyNames = (key: string) => (/Mac|iPhone|iPad/.test(navigator.platform) ? mac : other)[key.toLowerCase() as "mod"] ?? [key, key];

// --p runs from 0 (in the trigger) to 1 (open). The side is only known once Radix has placed the tooltip, so CSS turns --p into a direction.
const towards = "group-data-[side=top]/tip:[--dy:1] group-data-[side=bottom]/tip:[--dy:-1] group-data-[side=left]/tip:[--dx:1] group-data-[side=right]/tip:[--dx:-1]";
const slide = "[translate:calc(var(--dx,0)_*_(1_-_var(--p))_*_16px)_calc(var(--dy,0)_*_(1_-_var(--p))_*_16px)]";
const origin = "[transform-origin:var(--radix-tooltip-content-transform-origin)]";
const dark = "rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground";
const light = "border border-border bg-popover text-popover-foreground shadow-xl";

/** Springs out of the trigger and back into it. */
function Pop({ className, children }: { className?: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={{ "--p": reduce ? 1 : 0, opacity: 0 }}
      animate={{ "--p": 1, opacity: 1 }}
      exit={{ "--p": reduce ? 1 : 0.4, opacity: 0, transition: { duration: 0.14 } }}
      transition={{ type: "spring", stiffness: 520, damping: 22, opacity: { duration: 0.14 } }}
      className={cn("relative [scale:calc(0.7_+_0.3_*_var(--p))]", slide, towards, origin, className)}
    >
      {children}
    </motion.div>
  );
}

function Rich({ label, description, media, className }: Pick<TooltipProps, "label" | "description" | "media" | "className">) {
  const reduce = useReducedMotion();
  const rise = (delay: number) => ({ initial: { opacity: 0, y: reduce ? 0 : 10 }, animate: { opacity: 1, y: 0 }, transition: { type: "spring" as const, stiffness: 300, damping: 24, delay: reduce ? 0 : delay } });
  return (
    <Pop className={cn("w-64 overflow-hidden rounded-2xl text-sm", light, className)}>
      {media && (
        <div className="aspect-video overflow-hidden">
          <motion.div initial={{ scale: reduce ? 1 : 1.25 }} animate={{ scale: 1 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} className="size-full *:size-full *:object-cover">
            {media}
          </motion.div>
        </div>
      )}
      <div className="grid gap-1 p-4">
        <motion.p {...rise(0.04)} className="font-semibold">{label}</motion.p>
        {description && <motion.p {...rise(0.1)} className="leading-relaxed text-pretty text-muted-foreground">{description}</motion.p>}
      </div>
    </Pop>
  );
}

function Shortcut({ label, keys, className }: { label: string; keys: string[]; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <Pop className={cn("flex items-center gap-2.5 rounded-xl py-1.5 pr-1.5 pl-3 text-xs font-medium", light, className)}>
      {label}
      <span className="flex gap-1">
        {keys.map((key, i) => (
          // pressed one after the other; the shadow is the side of the key
          <motion.kbd
            key={i}
            initial={false}
            animate={reduce ? undefined : { y: [0, 2, 0], boxShadow: ["0 2px 0 0 var(--border)", "0 0px 0 0 var(--border)", "0 2px 0 0 var(--border)"] }}
            transition={{ duration: 0.28, delay: 0.16 + i * 0.13 }}
            style={{ boxShadow: "0 2px 0 0 var(--border)" }}
            className="grid h-5.5 min-w-5.5 place-items-center rounded-md border border-border bg-muted px-1.5 font-sans text-[11px] text-foreground"
          >
            {keyNames(key)[0]}
          </motion.kbd>
        ))}
      </span>
    </Pop>
  );
}

/** The pointer in the window, with the point the tooltip is attached to: the middle of the trigger's top edge. */
type Point = { x: number; y: number; middle: number; top: number } | null;
const GAP = 14;

function Cursor({ label, at, className }: { label: string; at: MotionValue<Point>; className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(0, { stiffness: 420, damping: 30 });
  const y = useSpring(0, { stiffness: 420, damping: 30 });
  const lean = useSpring(useTransform(useVelocity(x), [-1400, 1400], [-16, 16]), { stiffness: 260, damping: 16 });

  useLayoutEffect(() => {
    const place = (point: Point, jump: boolean) => {
      if (!point) return; // on its way out: it stays where it is
      const { offsetWidth: width, offsetHeight: height } = ref.current!;
      const half = width / 2 + 8;
      const left = Math.max(half, Math.min(window.innerWidth - half, point.x)) - point.middle;
      // above the pointer, or under it where the window ends
      const bottom = point.y - height - GAP < 8 ? point.y + height + GAP + 10 : point.y - GAP;
      const top = bottom - (point.top - GAP);
      if (jump) {
        x.jump(left);
        y.jump(top);
      } else {
        x.set(left);
        y.set(top);
      }
    };
    place(at.get(), true);
    return at.on("change", (point) => place(point, !!reduce));
  }, [at, reduce, x, y]);

  return (
    <motion.div ref={ref} style={{ x, y, rotate: reduce ? 0 : lean }} className="origin-bottom">
      <motion.div
        initial={{ scale: reduce ? 1 : 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: reduce ? 1 : 0.6, opacity: 0, transition: { duration: 0.12 } }}
        transition={{ type: "spring", stiffness: 480, damping: 22, opacity: { duration: 0.12 } }}
        className={cn("origin-bottom shadow-lg", dark, "rounded-full", className)}
      >
        {label}
      </motion.div>
    </motion.div>
  );
}

function Gooey({ label, className }: { label: string; className?: string }) {
  const id = useId();
  const reduce = useReducedMotion();
  const shut = reduce ? 1 : 0;
  return (
    <motion.div
      // --q is the drops, which leave the trigger first and let go last
      initial={{ "--p": shut, "--q": shut, opacity: 0 }}
      animate={{ "--p": 1, "--q": 1, opacity: 1 }}
      exit={{ "--p": shut, "--q": shut, opacity: 0, transition: { duration: 0.24, ease: "easeIn", opacity: { duration: 0.1, delay: reduce ? 0 : 0.14 } } }}
      transition={{ "--p": { type: "spring", stiffness: 260, damping: 14 }, "--q": { type: "spring", stiffness: 420, damping: 13 }, opacity: { duration: 0.08 } }}
      className={cn("relative px-4 py-2 text-xs font-medium text-primary-foreground", towards, className)}
    >
      <svg aria-hidden className="absolute size-0">
        <filter id={id} x="-50%" y="-100%" width="200%" height="300%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
          <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="goo" />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </svg>
      <span aria-hidden className="absolute inset-0" style={{ filter: `url(#${id})` }}>
        <span className={cn("absolute inset-0 rounded-2xl bg-primary [scale:calc(0.2_+_0.8_*_var(--p))]", slide, origin)} />
        {/* Radix turns this towards the trigger, so down is always the way to it */}
        <Primitive.Arrow asChild width={14} height={12}>
          <svg viewBox="0 0 14 12" className="overflow-visible fill-primary">
            <circle cx="7" cy="1" r="6" className="[translate:0_calc((1_-_var(--q))_*_10px)]" />
            <motion.circle cx="7" r="3" initial={{ cy: 11 }} animate={reduce ? undefined : { cy: [11, 14, 11] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }} />
          </svg>
        </Primitive.Arrow>
      </span>
      <span className={cn("relative inline-block [opacity:var(--p)]", slide)}>{label}</span>
    </motion.div>
  );
}

/** A tooltip on hover and keyboard focus. Touch screens have neither, so never put anything there that people can't do without. */
export function Tooltip({ label, children, variant = "default", description, media, keys = [], side = "top", delay, passThrough = false, color, className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const grouped = useContext(Grouped);
  const at = useMotionValue<Point>(null);
  const cursor = variant === "cursor";

  // read once by screen readers, instead of the decorated copy on screen
  const spoken = () => [label, variant === "rich" && description, variant === "shortcut" && keys.map((key) => keyNames(key)[1]).join(" ")].filter(Boolean).join(". ");
  const track = (e: React.PointerEvent | React.FocusEvent) => {
    if (!cursor) return;
    const box = e.currentTarget.getBoundingClientRect();
    const middle = box.x + box.width / 2;
    if ("clientX" in e) at.set({ x: e.clientX, y: e.clientY, middle, top: box.y });
    else if (!at.get()) at.set({ x: middle, y: box.y, middle, top: box.y }); // keyboard focus: no pointer to follow
  };
  const forget = () => at.set(null);

  const tooltip = (
    <Primitive.Root open={open} onOpenChange={setOpen} delayDuration={delay} disableHoverableContent={cursor || passThrough}>
      <Primitive.Trigger asChild onPointerEnter={track} onPointerMove={track} onPointerLeave={forget} onFocus={track} onBlur={forget}>
        {children}
      </Primitive.Trigger>
      <AnimatePresence>
        {open && (
          <Primitive.Portal forceMount>
            <Primitive.Content
              forceMount
              aria-label={spoken()}
              side={cursor ? "top" : side}
              sideOffset={cursor ? GAP : variant === "gooey" ? 4 : 8}
              avoidCollisions={!cursor}
              collisionPadding={8}
              style={{ ...tint(color), ...paint(color) }}
              // the cursor tooltip takes no room at its starting point, so nothing under it is blocked
              className={cn("group/tip z-50 select-none", (cursor || passThrough) && "pointer-events-none", cursor && "absolute bottom-0 left-0 w-max -translate-x-1/2")}
            >
              {variant === "default" && (
                <Pop className={cn(dark, className)}>
                  {label}
                  <Primitive.Arrow className="-mt-px fill-primary" />
                </Pop>
              )}
              {variant === "rich" && <Rich label={label} description={description} media={media} className={className} />}
              {variant === "shortcut" && <Shortcut label={label} keys={keys} className={className} />}
              {cursor && <Cursor label={label} at={at} className={className} />}
              {variant === "gooey" && <Gooey label={label} className={className} />}
            </Primitive.Content>
          </Primitive.Portal>
        )}
      </AnimatePresence>
    </Primitive.Root>
  );
  return grouped ? tooltip : <Primitive.Provider delayDuration={300}>{tooltip}</Primitive.Provider>;
}
