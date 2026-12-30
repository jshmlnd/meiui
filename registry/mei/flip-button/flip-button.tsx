"use client";

import { AnimatePresence, animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * cube: a block that turns to its other side, the way the pointer came in.
 * coin: spins around like a tossed coin and lands on the other side.
 * blinds: slats that turn one after the other, starting at the pointer.
 * peel: the top lifts at the corner like a sticker, and comes off when pressed.
 * door: opens on the side of the pointer and shows what is behind it.
 */
export type FlipButtonVariant = "cube" | "coin" | "blinds" | "peel" | "door";

type Native = Omit<React.ComponentProps<"button">, "color" | "style">;

export interface FlipButtonProps extends Native {
  /** What the other side says, such as a price or "Let's go". */
  back: React.ReactNode;
  /** Makes it a link instead of a button. */
  href?: string;
  target?: string;
  rel?: string;
  variant?: FlipButtonVariant;
  size?: Size;
  /** Any CSS color for the other side. */
  color?: string;
}

type Side = "top" | "right" | "bottom" | "left";
const SLATS = 7;
const turn = { type: "spring" as const, stiffness: 260, damping: 25 };
const words = "flex size-full items-center justify-center gap-2 px-6";
const faceFront = "bg-[linear-gradient(color-mix(in_oklab,var(--foreground)_9%,var(--background)),color-mix(in_oklab,var(--foreground)_13%,var(--background)))] text-foreground shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_12%,transparent)]";
const faceBack = "bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))";

/** A button with something on its other side. */
export function FlipButton({ back, href, target, rel, variant = "cube", size, color, className, children, onPointerEnter, onPointerLeave, onPointerDown, onClick, onFocus, onBlur, ...props }: FlipButtonProps) {
  const reduce = useReducedMotion();
  const [over, setOver] = useState(false);
  const [side, setSide] = useState<Side>("bottom");
  const [at, setAt] = useState(0.5); // where the pointer came in, across the button
  const [gone, setGone] = useState(false); // peel: taken off, until a new one is put on
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const spin = useMotionValue(0), toss = useMotionValue(0);
  const turned = useRef(0);
  const lift = useSpring(0, { stiffness: 230, damping: 21 });
  useEffect(() => () => clearTimeout(wait.current), []);
  useEffect(() => void (reduce ? lift.jump(over ? 1 : 0) : lift.set(over ? 1 : 0)), [lift, over, reduce]);

  // the corner folds over a line that wanders in from the lower right
  const fold = useTransform(lift, (v) => v * 30 + 0.01);
  const rest = useTransform(fold, (v) => `polygon(0 0, 100% 0, 100% calc(100% - ${v * 1.02}px), calc(100% - ${v}px) 100%, 0 100%)`);
  const flap = useTransform(fold, (v) => `${v}px`);

  const comesFrom = (e: React.PointerEvent): [Side, number] => {
    const box = e.currentTarget.getBoundingClientRect();
    const [x, y] = [(e.clientX - box.x) / (box.width || 1), (e.clientY - box.y) / (box.height || 1)];
    const edges: [Side, number][] = [["left", x * box.width], ["right", (1 - x) * box.width], ["top", y * box.height], ["bottom", (1 - y) * box.height]];
    return [edges.sort((a, b) => a[1] - b[1])[0][0], x];
  };
  const show = (to: boolean, from?: [Side, number]) => {
    if (from) {
      setSide(from[0]);
      setAt(from[1]);
    }
    setOver(to);
    if (variant === "coin" && !reduce) {
      // always on in the same direction: there and back it makes full turns
      turned.current += to ? 540 : 180;
      animate(spin, turned.current, { duration: to ? 0.62 : 0.4, ease: [0.3, 0.1, 0.25, 1] });
      animate(toss, [toss.get(), to ? -18 : -6, 0], { duration: to ? 0.56 : 0.36, ease: ["easeOut", "easeIn"] });
    }
  };

  const Tag = (href === undefined ? "button" : "a") as "button";
  const face = "absolute inset-0 rounded-[inherit]";
  const upright = side === "top" || side === "bottom";

  return (
    <Tag
      {...props}
      {...(href === undefined ? { type: props.type ?? "button" } : ({ href, target, rel } as object))}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (e.pointerType !== "touch") show(true, comesFrom(e));
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        if (over) show(false, variant === "cube" ? undefined : comesFrom(e));
      }}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        // a finger has no hover: it turns on the press, and back after a while
        if (e.pointerType !== "touch" || over) return;
        show(true, comesFrom(e));
        clearTimeout(wait.current);
        wait.current = setTimeout(() => show(false), 1600);
      }}
      onClick={(e) => {
        onClick?.(e);
        if (variant !== "peel" || gone || reduce) return;
        setGone(true);
        clearTimeout(wait.current);
        wait.current = setTimeout(() => setGone(false), 900);
      }}
      onFocus={(e) => {
        onFocus?.(e);
        if (e.currentTarget.matches(":focus-visible")) show(true, ["bottom", 0]);
      }}
      onBlur={(e) => {
        onBlur?.(e);
        if (over) show(false);
      }}
      style={{ ...sized(size), ...tint(color) }}
      className={cn("group relative inline-block h-11 shrink-0 cursor-pointer touch-manipulation rounded-xl text-sm font-medium whitespace-nowrap no-underline select-none perspective-[700px] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4", focusRing, "focus-visible:ring-offset-4 focus-visible:ring-offset-background", className)}
    >
      {/* as wide as the wider side. The front is read out, then the back. */}
      <span className="invisible grid h-full *:col-start-1 *:row-start-1" aria-hidden><span className={words}>{children}</span><span className={words}>{back}</span></span>
      <span className="sr-only">{children}, {back}</span>

      <span aria-hidden className="absolute inset-0 rounded-[inherit] transform-3d">
        {reduce ? (
          <>
            <span className={cn(face, faceFront)}><span className={words}>{children}</span></span>
            <span className={cn(face, faceBack, "transition-opacity duration-150", !over && "opacity-0")}><span className={words}>{back}</span></span>
          </>
        ) : variant === "cube" ? (
          // half as deep as it is long in the direction it turns
          <span className={cn("@container-size absolute inset-0 rounded-[inherit] transform-3d [--deep:22px]", !upright && "[--deep:calc(var(--wide)/2)]")} ref={(el) => void el?.style.setProperty("--wide", `${el.offsetWidth}px`)}>
            <motion.span key={side} initial={{ rotateX: 0, rotateY: 0 }} animate={{ rotateX: over ? (side === "top" ? -90 : side === "bottom" ? 90 : 0) : 0, rotateY: over ? (side === "left" ? 90 : side === "right" ? -90 : 0) : 0 }} transition={turn} style={{ transformOrigin: "50% 50% calc(var(--deep) * -1)" }} className="absolute inset-0 rounded-[inherit] transform-3d">
              <span className={cn(face, faceFront, "backface-hidden")}><span className={words}>{children}</span><motion.span initial={false} animate={{ opacity: over ? 0.5 : 0 }} transition={turn} className={cn(face, "bg-black")} /></span>
              <span style={{ transformOrigin: "50% 50% calc(var(--deep) * -1)", transform: { top: "rotateX(90deg)", bottom: "rotateX(-90deg)", left: "rotateY(-90deg)", right: "rotateY(90deg)" }[side] }} className={cn(face, faceBack, "backface-hidden")}><span className={words}>{back}</span></span>
            </motion.span>
          </span>
        ) : variant === "coin" ? (
          <motion.span style={{ rotateX: spin, y: toss }} className="absolute inset-0 rounded-full transform-3d">
            {/* its edge, seen while it turns */}
            {[-2.4, -1.2, 0, 1.2, 2.4].map((z) => <span key={z} style={{ transform: `translateZ(${z}px)` }} className="absolute inset-0 rounded-full bg-[color-mix(in_oklab,var(--foreground)_38%,var(--background))]" />)}
            <span style={{ transform: "translateZ(3px)" }} className={cn(face, faceFront, "rounded-full backface-hidden")}><span className={words}>{children}</span></span>
            <span style={{ transform: "rotateX(180deg) translateZ(3px)" }} className={cn(face, faceBack, "rounded-full backface-hidden")}><span className={words}>{back}</span></span>
          </motion.span>
        ) : variant === "blinds" ? (
          Array.from({ length: SLATS }, (_, i) => (
            <motion.span key={i} initial={false} animate={{ rotateY: over ? 180 : 0 }} transition={{ ...turn, stiffness: 230, damping: 22, delay: Math.abs((i + 0.5) / SLATS - at) * 0.24 }} style={{ left: `${(i / SLATS) * 100}%`, width: `${100 / SLATS}%` }} className="absolute inset-y-0 transform-3d">
              {[children, back].map((text, n) => (
                // each slat is a window on the whole side
                <span key={n} className={cn("absolute inset-y-0 -inset-x-[0.6px] overflow-hidden backface-hidden", n && "rotate-y-180")}>
                  <span style={{ width: `calc((100% - 1.2px) * ${SLATS})`, left: `calc((100% - 1.2px) * ${-i} + 0.6px)` }} className={cn("absolute inset-y-0 rounded-xl", n ? faceBack : faceFront)}><span className={words}>{text}</span></span>
                </span>
              ))}
            </motion.span>
          ))
        ) : variant === "door" ? (
          <>
            <span className={cn(face, faceBack, "shadow-[inset_0_3px_10px_rgb(0_0_0/0.45)]")}><motion.span initial={false} animate={{ scale: over ? 1 : 0.9, opacity: over ? 1 : 0 }} transition={turn} className={words}>{back}</motion.span></span>
            {/* the hinge is on the far side, so it swings away from the pointer */}
            <motion.span key={at < 0.5 ? "right" : "left"} initial={{ rotateY: 0 }} animate={{ rotateY: over ? (at < 0.5 ? 84 : -84) : 0 }} transition={{ ...turn, stiffness: over ? 150 : 260, damping: over ? 23 : 28 }} style={{ transformOrigin: at < 0.5 ? "100% 50%" : "0% 50%" }} className={cn(face, faceFront, "transform-3d")}><span className={cn(words, "backface-hidden")}>{children}</span></motion.span>
          </>
        ) : (
          <>
            <span className={cn(face, faceBack)}><span className={words}>{back}</span></span>
            <AnimatePresence initial={false}>
              {!gone && (
                <motion.span key="top" initial={{ opacity: 0, scale: 1.06, y: -6 }} animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }} exit={{ x: -34, y: -46, rotate: -16, opacity: 0, transition: { duration: 0.42, ease: [0.3, 0, 0.6, 1], opacity: { duration: 0.18, delay: 0.24 } } }} transition={turn} style={{ transformOrigin: "0% 0%" }} className={face}>
                  <motion.span style={{ clipPath: rest }} className={cn(face, faceFront)}><span className={words}>{children}</span></motion.span>
                  <motion.span style={{ width: flap, height: flap }} className="absolute right-0 bottom-0 rounded-tl-lg bg-[linear-gradient(135deg,color-mix(in_oklab,var(--foreground)_38%,var(--background)),color-mix(in_oklab,var(--foreground)_20%,var(--background))_38%,color-mix(in_oklab,var(--foreground)_30%,var(--background))_50%,transparent_50.5%)] drop-shadow-[-2px_-2px_3px_rgb(0_0_0/0.35)]" />
                </motion.span>
              )}
            </AnimatePresence>
          </>
        )}
      </span>
    </Tag>
  );
}
