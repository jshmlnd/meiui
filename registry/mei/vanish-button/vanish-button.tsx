"use client";

import { Trash2, Undo2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { useWidth } from "@/registry/mei/fit-width/use-width";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * dust: breaks into grains that blow away, starting where it was pressed.
 * shred: is cut into strips that drop.
 * crumple: is crushed into a ball and thrown out.
 * suck: is pulled into a hole at its end, narrow side first.
 */
export type VanishButtonVariant = "dust" | "shred" | "crumple" | "suck";

type Native = Omit<React.ComponentProps<"button">, "children" | "color" | "style" | "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart">;

export interface VanishButtonProps extends Native {
  /** What it does, such as "Delete draft". */
  children?: React.ReactNode;
  icon?: React.ReactNode;
  /** Says that it is gone, while it can still be taken back. */
  goneLabel?: string;
  undoLabel?: string;
  /** Called once the time to undo is over. This is where to really delete. */
  onConfirm?: () => void;
  /** Pressed, and called before the time to undo starts. */
  onVanish?: () => void;
  onUndo?: () => void;
  /** Seconds to undo. */
  undoTime?: number;
  /** ms from the end of the time to undo until the button comes back. 0 stays gone. */
  resetAfter?: number;
  variant?: VanishButtonVariant;
  size?: Size;
  /** Any CSS color for the button. */
  color?: string;
}

const skin = "rounded-xl bg-(--tint,color-mix(in_oklab,var(--foreground)_10%,var(--background))) text-(--tint-ink,var(--foreground))";
/** The same for every visit: no real chance, so the server and the browser agree. */
const random = (n: number) => { const v = Math.sin(n * 91.7 + 13.3) * 43758.5453; return v - Math.floor(v); };

/** Paints the button as grains on a canvas, and lets the wind take them. */
function Dust({ from, box, face, onDone }: { from: number; box: { width: number; height: number }; face: React.ReactNode; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), model = useRef<HTMLSpanElement>(null);
  const done = useRef(onDone);
  useEffect(() => void (done.current = onDone));
  useEffect(() => {
    const el = canvas.current;
    const pen = el?.getContext("2d");
    const like = model.current;
    if (!el || !pen || !like) return done.current();
    const { width, height } = box;
    const pad = 70;
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    el.width = (width + pad * 2) * sharp;
    el.height = (height + pad * 2) * sharp;
    pen.scale(sharp, sharp);
    const style = getComputedStyle(like);
    const colors = [style.backgroundColor, style.color];
    // draws the words once in a corner, to see which grains belong to a letter
    const at = like.getBoundingClientRect(), zoom = at.width / width || 1;
    const words = document.createTreeWalker(like, NodeFilter.SHOW_TEXT), place = document.createRange();
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    pen.textBaseline = "middle";
    while (words.nextNode()) {
      place.selectNodeContents(words.currentNode);
      const spot = place.getBoundingClientRect();
      pen.fillText(words.currentNode.textContent ?? "", (spot.x - at.x) / zoom, (spot.y + spot.height / 2 - at.y) / zoom);
    }
    for (const icon of like.querySelectorAll("svg")) {
      const spot = icon.getBoundingClientRect();
      pen.save();
      pen.translate((spot.x - at.x) / zoom, (spot.y - at.y) / zoom);
      pen.scale(spot.width / zoom / 24, spot.height / zoom / 24);
      pen.lineWidth = 2;
      for (const line of icon.querySelectorAll("path")) pen.stroke(new Path2D(line.getAttribute("d") ?? ""));
      pen.restore();
    }
    const drawn = pen.getImageData(0, 0, Math.ceil(width * sharp), Math.ceil(height * sharp));
    const gap = 2;
    const columns = Math.ceil(width / gap), rows = Math.ceil(height / gap);
    const round = parseFloat(style.borderTopLeftRadius) || 0;
    const grains = Array.from({ length: columns * rows }, (_, i) => {
      const x = (i % columns) * gap, y = Math.floor(i / columns) * gap;
      const ink = drawn.data[(Math.min(drawn.height - 1, Math.round((y + 1) * sharp)) * drawn.width + Math.min(drawn.width - 1, Math.round((x + 1) * sharp))) * 4 + 3] > 90;
      return { x, y, ink, wait: (Math.abs(x - from) / width) * 0.3 + random(i + 7) * 0.1, out: Math.hypot(Math.max(0, round - x - 1, x + 1 - width + round), Math.max(0, round - y - 1, y + 1 - height + round)) > round, vx: 26 + random(i + 1) * 80, vy: -16 - random(i + 2) * 62, turn: random(i + 3) * 6.3, life: 0.42 + random(i + 4) * 0.34 };
    }).filter((grain) => !grain.out);
    let frame = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const time = (now - start) / 1000;
      pen.clearRect(0, 0, width + pad * 2, height + pad * 2);
      let left = 0;
      for (const ink of [false, true]) {
        pen.fillStyle = colors[ink ? 1 : 0];
        for (const g of grains) {
          if (g.ink !== ink) continue;
          const t = Math.max(0, time - g.wait), share = t / g.life;
          if (share >= 1) continue;
          left++;
          pen.globalAlpha = t ? 1 - share ** 2 : 1;
          const r = ink ? 1.15 - share * 0.4 : 1.5 - share * 0.8;
          pen.beginPath();
          pen.arc(pad + g.x + gap / 2 + g.vx * t * (0.4 + t) + Math.sin(g.turn + t * 9) * 5 * t, pad + g.y + gap / 2 + g.vy * t * (0.3 + t * 1.2), r, 0, 7);
          pen.fill();
        }
      }
      if (left) frame = requestAnimationFrame(draw);
      else done.current();
    };
    draw(start);
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [box, from]);
  return (
    <>
      <span ref={model} className={cn("invisible absolute inset-0", skin)}>{face}</span>
      <canvas ref={canvas} style={{ width: box.width + 140, height: box.height + 140 }} className="absolute -top-[70px] -left-[70px] max-w-none" />
    </>
  );
}

/** The way out. It is drawn over the bar that takes its place, and removes itself. */
function Leaving({ variant, from, box, face, onDone }: { variant: VanishButtonVariant; from: number; box: { width: number; height: number }; face: React.ReactNode; onDone: () => void }) {
  if (variant === "dust") return <Dust from={from} box={box} face={face} onDone={onDone} />;
  if (variant === "shred") {
    const strips = Math.max(6, Math.round(box.width / 11));
    return Array.from({ length: strips }, (_, i) => {
      const a = random(i), b = random(i + 20);
      return (
        <motion.span key={i} initial={{ y: 0 }} animate={{ y: [0, 8 + a * 8, 66 + b * 44], x: [0, 0, (a - 0.5) * 26], rotate: [0, 0, (b - 0.5) * 70], opacity: [1, 1, 0] }} transition={{ duration: 0.68, times: [0, 0.28, 1], ease: ["easeOut", "easeIn"], delay: i === strips - 1 ? 0.16 : a * 0.16 }} onAnimationComplete={i === strips - 1 ? onDone : undefined} style={{ clipPath: `inset(0 ${(100 - ((i + 1) / strips) * 100).toFixed(3)}% 0 ${((i / strips) * 100).toFixed(3)}%)`, transformOrigin: `${((i + 0.5) / strips) * 100}% 50%` }} className={cn("absolute inset-0", skin)}>{face}</motion.span>
      );
    });
  }
  if (variant === "suck") {
    return (
      <motion.span
        initial={{ clipPath: "polygon(0% 0%, 50% 0%, 100% 0%, 100% 100%, 50% 100%, 0% 100%)", x: 0 }}
        animate={{ clipPath: ["polygon(0% 0%, 50% 0%, 100% 0%, 100% 100%, 50% 100%, 0% 100%)", "polygon(0% 0%, 50% 9%, 100% 44%, 100% 56%, 50% 91%, 0% 100%)", "polygon(0% 34%, 50% 42%, 100% 48%, 100% 52%, 50% 58%, 0% 66%)"], x: ["0%", "14%", "100%"], scaleX: [1, 1.06, 0.7] }}
        transition={{ duration: 0.46, times: [0, 0.42, 1], ease: ["easeOut", "easeIn"] }}
        onAnimationComplete={onDone}
        className={cn("absolute inset-0", skin)}
      >{face}</motion.span>
    );
  }
  // eleven corners that end up on an uneven ball
  const ring = (ball: number) => `polygon(${Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [w, h] = [box.width / 2, box.height / 2];
    const edge = Math.min(w / Math.abs(c || 1e-6), h / Math.abs(s || 1e-6)); // on the edge of the button
    const r = edge * (1 - ball) + (15 + random(i + 40) * 5) * ball + (ball && ball < 1 ? (random(i + 60) - 0.5) * 22 : 0);
    return `${(w + c * r).toFixed(1)}px ${(h + s * r).toFixed(1)}px`;
  }).join(",")})`;
  return (
    <motion.span initial={{ y: 0 }} animate={{ x: [0, 0, 0, 74], y: [0, 0, -34, 66], rotate: [0, -18, 30, 250], scale: [1, 1, 1, 0.6], opacity: [1, 1, 1, 0] }} transition={{ duration: 0.86, times: [0, 0.38, 0.6, 1], ease: ["easeOut", "easeOut", "easeIn"] }} onAnimationComplete={onDone} className="absolute inset-0">
      <motion.span initial={{ clipPath: ring(0) }} animate={{ clipPath: [ring(0), ring(0.55), ring(1)] }} transition={{ duration: 0.34, times: [0, 0.55, 1], ease: "easeOut" }} className={cn("absolute inset-0 !rounded-none", skin)}>
        <motion.span initial={{ scale: 1 }} animate={{ scale: 0.55, opacity: 0.4 }} transition={{ duration: 0.3 }} className="absolute inset-0">{face}</motion.span>
        {/* creases */}
        <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="absolute inset-0 bg-[conic-gradient(from_20deg_at_47%_44%,rgb(0_0_0/0.38),rgb(255_255_255/0.3)_9%,rgb(0_0_0/0.16)_21%,rgb(255_255_255/0.24)_30%,rgb(0_0_0/0.42)_44%,rgb(255_255_255/0.1)_52%,rgb(0_0_0/0.3)_66%,rgb(255_255_255/0.34)_74%,rgb(0_0_0/0.2)_88%,rgb(0_0_0/0.38))]" />
      </motion.span>
    </motion.span>
  );
}

/** Deletes with a flourish, and gives you a moment to take it back. */
export function VanishButton({ children = "Delete", icon = <Trash2 />, goneLabel = "Deleted", undoLabel = "Undo", onConfirm, onVanish, onUndo, undoTime = 5, resetAfter = 2000, variant = "dust", size, color, disabled, className, ...props }: VanishButtonProps) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"idle" | "undo" | "gone">("idle");
  const [leaving, setLeaving] = useState<{ from: number; box: { width: number; height: number } }>();
  const [left, setLeft] = useState(undoTime);
  const [returned, setReturned] = useState(false); // it has been away, so it may arrive
  const [inner, width, placed] = useWidth<HTMLSpanElement>();
  const undo = useRef<HTMLButtonElement>(null), first = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false); // only when the button that had the focus is replaced
  const hadFocus = useRef(false); // when the time ran out
  const confirm = useRef(onConfirm);
  useEffect(() => void (confirm.current = onConfirm));

  useEffect(() => {
    if (phase !== "undo") return;
    const end = Date.now() + undoTime * 1000;
    const tick = setInterval(() => {
      const rest = Math.ceil((end - Date.now()) / 1000);
      setLeft(Math.max(0, rest));
      if (rest > 0) return;
      clearInterval(tick);
      hadFocus.current = document.activeElement === undo.current;
      setPhase("gone");
      confirm.current?.();
    }, 200);
    return () => clearInterval(tick);
  }, [phase, undoTime]);
  useEffect(() => {
    if (phase !== "gone" || !resetAfter) return;
    const wait = setTimeout(() => {
      // not if the person has gone on to something else
      moveFocus.current = hadFocus.current && [document.body, undo.current].includes(document.activeElement as HTMLElement);
      setPhase("idle");
    }, resetAfter);
    return () => clearTimeout(wait);
  }, [phase, resetAfter]);
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (phase === "undo" ? undo : first).current?.focus();
  }, [phase]);

  const face = <span className="flex h-11 items-center justify-center gap-2 px-4 whitespace-nowrap">{icon}{children}</span>;

  return (
    <motion.span initial={false} animate={{ width: width || "auto" }} transition={placed && !reduce ? spring : still} style={{ ...sized(size), ...tint(color) } as React.CSSProperties} className={cn("relative inline-block h-11 text-sm font-medium select-none [&_svg]:size-4", phase === "gone" && "pointer-events-none", className)}>
      <span ref={inner} className="inline-block">
        {phase === "idle" ? (
          <motion.button
            key="idle"
            {...props}
            ref={first}
            type="button"
            disabled={disabled}
            initial={returned && !reduce ? { opacity: 0, scale: 0.9 } : false}
            animate={{ opacity: disabled ? 0.5 : 1, scale: 1 }}
            transition={{ ...spring, opacity: { duration: 0.16 } }}
            whileTap={reduce ? undefined : { scale: 0.97 }}
            onClick={(e) => {
              props.onClick?.(e);
              const box = e.currentTarget.getBoundingClientRect();
              const { offsetWidth, offsetHeight } = e.currentTarget;
              // a press of a key has no place, so it starts at the icon
              const from = e.detail ? ((e.clientX - box.x) / (box.width || 1)) * offsetWidth : 24;
              if (!reduce) setLeaving({ from, box: { width: offsetWidth, height: offsetHeight } });
              moveFocus.current = document.activeElement === e.currentTarget;
              setLeft(undoTime);
              setReturned(true);
              setPhase("undo");
              onVanish?.();
            }}
            className={cn("block cursor-pointer touch-manipulation disabled:pointer-events-none", skin, focusRing, "focus-visible:ring-offset-2 focus-visible:ring-offset-background")}
          >{face}</motion.button>
        ) : (
          <motion.span key="undo" initial={{ opacity: 0 }} animate={{ opacity: phase === "gone" ? 0 : 1 }} transition={{ duration: 0.16, delay: phase === "gone" || reduce ? 0 : { dust: 0.3, shred: 0.4, crumple: 0.36, suck: 0.42 }[variant] }} className="flex h-11 items-center gap-3 rounded-xl pr-1.5 pl-4 whitespace-nowrap text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]">
            {goneLabel}
            <motion.button
              ref={undo}
              type="button"
              disabled={phase === "gone"}
              initial={reduce ? false : { scale: 0.7 }}
              animate={{ scale: 1 }}
              whileTap={reduce ? undefined : { scale: 0.94 }}
              transition={{ ...bouncy, delay: 0.36 }}
              onClick={() => {
                moveFocus.current = true;
                setLeaving(undefined);
                setPhase("idle");
                onUndo?.();
              }}
              className={cn("relative flex h-8 cursor-pointer items-center gap-1.5 overflow-hidden rounded-lg bg-foreground/10 px-2.5 text-foreground transition-colors duration-150 hover:bg-foreground/16", focusRing)}
            >
              {/* runs out with the time */}
              <motion.span aria-hidden initial={{ scaleX: 1 }} animate={{ scaleX: 0 }} transition={{ duration: undoTime, ease: "linear" }} className="absolute inset-0 origin-left bg-foreground/10" />
              <Undo2 className="relative" /><span className="relative">{undoLabel}</span>
              <span aria-hidden className="relative min-w-[1ch] text-center text-muted-foreground tabular-nums"><Roll value={left} /></span>
            </motion.button>
          </motion.span>
        )}
      </span>
      <AnimatePresence>{leaving && phase === "undo" && <motion.span key="leaving" aria-hidden exit={{ opacity: 0, transition: { duration: 0.1 } }} style={{ width: leaving.box.width, height: leaving.box.height }} className="pointer-events-none absolute top-0 left-0 z-10"><Leaving variant={variant} from={leaving.from} box={leaving.box} face={face} onDone={() => setLeaving(undefined)} /></motion.span>}</AnimatePresence>
      <span role="status" className="sr-only">{phase === "undo" ? goneLabel : ""}</span>
    </motion.span>
  );
}
