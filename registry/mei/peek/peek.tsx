"use client";

import { AnimatePresence, motion, useSpring, useTransform, useVelocity, type TargetAndTransition } from "motion/react";
import { Portal } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { paint } from "@/registry/mei/tint/tint";

/**
 * pop: a card that springs out of its link.
 * unfold: a card that swings open like a cover.
 * iris: a card that opens as a growing circle.
 * stack: a card that lands on two others, which fan out behind it.
 * follow: a card that trails the pointer and leans into the movement.
 */
export type PeekVariant = "pop" | "unfold" | "iris" | "stack" | "follow";
export type PeekSide = "top" | "right" | "bottom" | "left";
export type PeekItem = { title: string; note?: string; /** A picture, a video or any component; it fills the top of the card. */ media: React.ReactNode };

export type PeekProps = {
  /** What to show, by the href of a link inside, or by the data-peek attribute of anything else. */
  items: Record<string, PeekItem>;
  /** Your links, laid out any way you like. They share one card, which glides from one to the next. */
  children: React.ReactNode;
  variant?: PeekVariant;
  /** Turns to the other side when there is no room. A follow card stays by the pointer. */
  side?: PeekSide;
  /** From the link to the card, in px. */
  gap?: number;
  /** Width of the card in px. */
  width?: number;
  /** Milliseconds of hovering before it opens. Keyboard focus opens it at once. */
  delay?: number;
  /** Any CSS color for the card. Its text turns black or white to suit. */
  color?: string;
  /** Merged onto the box around the links. */
  className?: string;
  /** Merged onto the card. */
  cardClassName?: string;
};

const EDGE = 12; // px kept free around the card
const MEDIA = 11 / 18; // height of the media to its width
const cardHeight = (width: number) => (width - 14) * MEDIA + 58; // 14 and 58 are its padding, border and caption
const opposite = { top: "bottom", right: "left", bottom: "top", left: "right" } as const;
const clamp = (value: number, size: number, room: number) => Math.max(EDGE, Math.min(room - size - EDGE, value));

function place(link: DOMRect, wanted: PeekSide, gap: number, width: number) {
  const height = cardHeight(width);
  const room = { top: link.top, right: window.innerWidth - link.right, bottom: window.innerHeight - link.bottom, left: link.left };
  const upright = wanted === "top" || wanted === "bottom";
  const need = (upright ? height : width) + gap + EDGE;
  const side = room[wanted] < need && room[opposite[wanted]] > room[wanted] ? opposite[wanted] : wanted;
  const x = side === "right" ? link.right + gap : side === "left" ? link.left - gap - width : link.left + (link.width - width) / 2;
  const y = side === "bottom" ? link.bottom + gap : side === "top" ? link.top - gap - height : link.top + (link.height - height) / 2;
  return { side, x: clamp(x, width, window.innerWidth), y: clamp(y, height, window.innerHeight) };
}

/** Where the card comes from, for each side it can open on. */
const origins = { top: "50% 100%", right: "0% 50%", bottom: "50% 0%", left: "100% 50%" };
const steps = { top: [0, 1], right: [-1, 0], bottom: [0, -1], left: [1, 0] };

function motionOf(variant: PeekVariant, side: PeekSide): { shut: TargetAndTransition; open: TargetAndTransition } {
  const [x, y] = steps[side];
  if (variant === "unfold") return { shut: { rotateX: y * -80, rotateY: x * -80, opacity: 0 }, open: { rotateX: 0, rotateY: 0, opacity: 1 } };
  if (variant === "iris") return { shut: { clipPath: `circle(0% at ${origins[side]})` }, open: { clipPath: `circle(150% at ${origins[side]})` } };
  if (variant === "follow") return { shut: { scale: 0.5, opacity: 0 }, open: { scale: 1, opacity: 1 } };
  if (variant === "stack") return { shut: { y: 36, scale: 0.9, opacity: 0 }, open: { y: 0, scale: 1, opacity: 1 } };
  return { shut: { x: x * 18, y: y * 18, scale: 0.9, opacity: 0 }, open: { x: 0, y: 0, scale: 1, opacity: 1 } };
}

const spring = { type: "spring" as const, stiffness: 420, damping: 30 };
const shell = "rounded-3xl border border-border bg-card text-card-foreground";

/** Shows a preview of a link while the mouse rests on it or the keyboard focuses it. */
export function Peek({ items, children, variant = "pop", side = "right", gap = 12, width = 328, delay = 250, color, className, cardClassName }: PeekProps) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState<{ key: string; side: PeekSide; down: number } | null>(null); // down: 1 when the link is below the last one
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const link = useRef<Element>(null); // the one the card is about
  const done = useRef<Element>(null); // clicked or dismissed: stays shut until the pointer has been elsewhere
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);
  const lean = useSpring(useTransform(useVelocity(x), [-1600, 1600], [-14, 14]), { stiffness: 260, damping: 18 });
  const follow = variant === "follow";
  const open = !!shown && !!items[shown.key];

  const later = (ms: number, then: () => void) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(then, ms);
  };
  const hide = () => {
    clearTimeout(timer.current);
    link.current = null;
    setShown(null);
  };
  const dismiss = (from: Element | null) => {
    done.current = from;
    hide();
  };
  const move = (to: { x: number; y: number }, jump: boolean) => {
    if (jump || reduce) {
      x.jump(to.x);
      y.jump(to.y);
    } else {
      x.set(to.x);
      y.set(to.y);
    }
  };
  const byPointer = (at: { x: number; y: number }) => {
    const height = cardHeight(width);
    const above = at.y - height - gap;
    return { x: clamp(at.x - width / 2, width, window.innerWidth), y: above < EDGE ? clamp(at.y + gap + 12, height, window.innerHeight) : above };
  };
  const show = (to: Element, key: string, pointer?: { x: number; y: number }) => {
    const box = to.getBoundingClientRect();
    const spot = place(box, side, variant === "stack" ? gap + 16 : gap, width); // the cards behind stick out
    const before = link.current?.getBoundingClientRect();
    link.current = to;
    move(follow && pointer ? byPointer(pointer) : spot, !open);
    setShown({ key, side: spot.side, down: before && before.top > box.top ? -1 : 1 });
  };
  const find = (target: EventTarget, within: Element) => {
    const el = (target as Element).closest("a[href], [data-peek]");
    const key = el && (el.getAttribute("data-peek") ?? el.getAttribute("href"));
    return el && key && within.contains(el) && Object.hasOwn(items, key) ? { el, key } : null;
  };

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dismiss(link.current); // the card covers part of the page
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const item = open ? items[shown.key] : null;
  const { shut, open: opened } = motionOf(variant, shown?.side ?? side);
  const still = { shut: { opacity: 0 }, open: { opacity: 1 } };
  return (
    <div
      className={className}
      onPointerOver={(e) => {
        if (e.pointerType !== "mouse") return; // a finger is already opening the link
        const found = find(e.target, e.currentTarget);
        if (found?.el !== done.current) done.current = null;
        if (!found) return later(120, hide); // stays while crossing the gap between two links
        if (done.current || (found.el === link.current && open)) return clearTimeout(timer.current);
        const pointer = { x: e.clientX, y: e.clientY };
        // a moment's rest on a link, so running down a list doesn't start every preview
        later(open ? 90 : delay, () => show(found.el, found.key, pointer));
      }}
      onPointerMove={(e) => follow && open && e.pointerType === "mouse" && move(byPointer({ x: e.clientX, y: e.clientY }), false)}
      onPointerLeave={() => {
        done.current = null;
        later(120, hide);
      }}
      onFocus={(e) => {
        const found = find(e.target, e.currentTarget);
        if (!found || !e.target.matches(":focus-visible")) return;
        clearTimeout(timer.current);
        show(found.el, found.key);
      }}
      onBlur={hide}
      onClick={(e) => dismiss(find(e.target, e.currentTarget)?.el ?? null)}
    >
      {children}
      <Portal.Root>
        <AnimatePresence>
          {item && (
            <motion.div
              aria-hidden // decoration: the link already says where it goes
              data-peek-card={shown!.key}
              style={{ ...paint(color), x, y, width, rotate: follow && !reduce ? lean : 0, perspective: 900 }}
              className="pointer-events-none fixed top-0 left-0 z-50"
              exit={{ opacity: 1, transition: { duration: 0.2 } }} // keeps its place while the card inside leaves
            >
              {variant === "stack" &&
                [-1, 1].map((turn) => (
                  <motion.div
                    key={turn}
                    initial={{ rotate: 0, x: 0, opacity: 0 }}
                    animate={{ rotate: turn * 5, x: turn * 12, opacity: 1 }}
                    exit={{ rotate: 0, x: 0, opacity: 0, transition: { duration: 0.14 } }}
                    transition={reduce ? { duration: 0 } : { ...spring, damping: 16, delay: 0.08 }}
                    className={cn("absolute inset-0 origin-bottom shadow-lg", shell, "bg-muted")}
                  />
                ))}
              <motion.div
                initial={reduce ? still.shut : shut}
                animate={reduce ? still.open : opened}
                exit={{ ...(reduce ? still.shut : shut), transition: { duration: variant === "iris" ? 0.2 : 0.14 } }}
                transition={variant === "iris" ? { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] } : { ...spring, damping: variant === "unfold" ? 20 : 26, opacity: { duration: 0.15 } }}
                style={{ transformOrigin: follow ? "50% 100%" : origins[shown!.side] }}
                className={cn("relative p-1.5", variant !== "iris" && "shadow-2xl", shell, cardClassName)}
              >
                <div inert className="relative aspect-[18/11] overflow-hidden rounded-[18px] bg-background">
                  <AnimatePresence initial={false} custom={shown!.down}>
                    <motion.div
                      key={shown!.key}
                      custom={shown!.down}
                      variants={{ before: (down: number) => ({ y: reduce ? 0 : `${down * 40}%`, opacity: 0 }), now: { y: 0, opacity: 1 }, after: (down: number) => ({ y: reduce ? 0 : `${down * -40}%`, opacity: 0 }) }}
                      initial="before"
                      animate="now"
                      exit="after"
                      transition={reduce ? { duration: 0 } : { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                      className="absolute inset-0"
                    >
                      {item.media}
                    </motion.div>
                  </AnimatePresence>
                </div>
                <div className="flex h-11 items-center justify-between gap-3 px-3 text-sm">
                  <span className="truncate font-semibold">{item.title}</span>
                  {item.note && <span className="shrink-0 text-[13px] text-muted-foreground">{item.note}</span>}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal.Root>
    </div>
  );
}
