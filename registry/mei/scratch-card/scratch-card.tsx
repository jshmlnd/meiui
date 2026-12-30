"use client";

import { animate, AnimatePresence, motion, useMotionValue, usePresence, useTransform } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { inkOn, scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * foil: metal that scratches off in rough strokes, with flakes that fall.
 * frost: a fogged window to wipe, which slowly fogs up again.
 * ink: drops that eat their way through, a little wider each.
 * peel: a sticker to pull off by its corner.
 * tear: a strip to pull across, after which the wrapper falls apart.
 */
export type ScratchCardVariant = "foil" | "frost" | "ink" | "peel" | "tear";

export type ScratchCardProps = {
  /** What is below the cover. */
  children: React.ReactNode;
  /** Written on the cover, and what screen readers call it. */
  cover?: string;
  revealed?: boolean;
  defaultRevealed?: boolean;
  /** The cover came off. */
  onRevealedChange?: (revealed: boolean) => void;
  /** How much has to be gone before the rest goes by itself, from 0 to 1. */
  enough?: number;
  size?: Size;
  variant?: ScratchCardVariant;
  /** Any CSS color for the cover. Its text turns black or white to suit. */
  color?: string;
  className?: string;
};

type Spot = { x: number; y: number };
type CoverProps = { variant: ScratchCardVariant; text: string; color: string; enough: number; onEnough: () => void };
export const scratchCardColors: Record<ScratchCardVariant, string> = { foil: "#B4B9C4", frost: "#C4D0DA", ink: "#33333B", peel: "#F2B63C", tear: "#3E4C8A" };
const hold = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const [across, down] = [24, 15]; // a coarse grid says how much is gone, which is far cheaper than counting pixels
const surface = cn("absolute inset-0 z-10 block size-full cursor-grab touch-none rounded-[inherit] select-none active:cursor-grabbing", focusRing);
/** A press by the keyboard or a screen reader, which can't rub. A pointer's click says how many times it was pressed. */
const byKey = (reveal: () => void) => (e: React.MouseEvent) => e.detail === 0 && reveal();

/** Draws the cover, and takes away what is rubbed. */
function rubber(canvas: HTMLCanvasElement, bits: HTMLCanvasElement, { variant, text, enough, onEnough, reduce }: Omit<CoverProps, "color"> & { reduce: boolean }) {
  const ctx = canvas.getContext("2d");
  const dust = bits.getContext("2d");
  const sheet = document.createElement("canvas");
  const rubbed = new Float64Array(across * down).fill(-1e9);
  const flakes: { x: number; y: number; vx: number; vy: number; r: number; turn: number }[] = [];
  const blots: { x: number; y: number; r: number; born: number; seed: number }[] = [];
  const drips: { x: number; y: number; to: number; v: number; r: number }[] = [];
  let [w, h, ratio] = [1, 1, 1];
  let last: Spot | undefined;
  let [frame, touched, fogged] = [0, -1e9, 0];
  let clearing: { at: number; done: () => void } | undefined;
  let over = false;
  const base = getComputedStyle(canvas).color;

  const paint = () => {
    const old = ctx && touched > 0 ? document.createElement("canvas") : undefined;
    if (old) {
      [old.width, old.height] = [canvas.width, canvas.height];
      old.getContext("2d")!.drawImage(canvas, 0, 0);
    }
    [w, h] = [canvas.clientWidth || 1, canvas.clientHeight || 1];
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    for (const [one, x, y] of [[canvas, w, h], [sheet, w, h], [bits, w + 80, h + 160]] as const) [one.width, one.height] = [x * ratio, y * ratio];
    const c = sheet.getContext("2d");
    if (!ctx || !c) return;
    ctx.scale(ratio, ratio);
    dust?.scale(ratio, ratio);
    c.scale(ratio, ratio);
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    const light = c.createLinearGradient(0, 0, w, h);
    const stops = variant === "foil" ? [0.05, 0.42, 0.1, 0.02, 0.38, 0.08] : variant === "frost" ? [0.3, 0.12, 0.24, 0.08] : [0.12, 0];
    stops.forEach((share, i) => light.addColorStop(i / (stops.length - 1), `rgb(255 255 255 / ${share})`));
    c.fillStyle = light;
    c.fillRect(0, 0, w, h);
    if (variant === "foil") {
      // the fine waves printed on tickets, and a little grit
      c.lineWidth = 0.6;
      c.strokeStyle = "rgb(255 255 255 / 0.28)";
      for (let y = -10; y < h + 10; y += 5) {
        c.beginPath();
        for (let x = 0; x <= w; x += 6) c.lineTo(x, y + Math.sin(x / 23 + y / 31) * 5);
        c.stroke();
      }
      for (let i = 0; i < 1500; i++) {
        c.fillStyle = i % 2 ? "rgb(0 0 0 / 0.1)" : "rgb(255 255 255 / 0.22)";
        c.fillRect(Math.random() * w, Math.random() * h, 1, 1);
      }
    } else if (variant === "frost") {
      for (let i = 0; i < 90; i++) {
        const [x, y, r] = [Math.random() * w, Math.random() * h, 16 + Math.random() * 40];
        const soft = c.createRadialGradient(x, y, 0, x, y, r);
        soft.addColorStop(0, `rgb(${i % 3 ? "255 255 255" : "70 90 110"} / 0.09)`);
        soft.addColorStop(1, "transparent");
        c.fillStyle = soft;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    const style = getComputedStyle(canvas);
    c.font = `600 ${style.fontSize} ${style.fontFamily}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.globalAlpha = variant === "frost" ? 0.55 : 0.8;
    c.fillStyle = style.caretColor; // the ink that suits the color, worked out by the browser
    c.fillText(text, w / 2, h / 2, w - 32);
    if (old) ctx.drawImage(old, 0, 0, w, h);
    else ctx.drawImage(sheet, 0, 0, w, h);
  };

  /** Everything drawn in here is taken away. */
  const erase = (draw: (c: CanvasRenderingContext2D) => void) => {
    if (!ctx) return;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    draw(ctx);
    ctx.restore();
  };
  /** A round shape with a wobbly edge. */
  const splat = (c: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number, rough: number) => {
    c.beginPath();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const wobble = 1 + rough * (Math.sin(a * 3 + seed) * 0.5 + Math.sin(a * 7 + seed * 2.3) * 0.3 + Math.sin(a * 13 + seed * 5) * 0.2);
      c.lineTo(x + Math.cos(a) * r * wobble, y + Math.sin(a) * r * wobble);
    }
    c.fill();
  };
  const flake = (x: number, y: number, push = 1) => flakes.length < 260 && flakes.push({ x, y, vx: (Math.random() - 0.5) * 2.4 * push, vy: -Math.random() * 2 * push, r: 0.8 + Math.random() * 2.2, turn: Math.random() * 6 });

  const step = (now: number) => {
    frame = 0;
    if (variant === "frost" && !clearing && now - fogged > 90 && now - touched > 700) {
      fogged = now;
      ctx!.globalAlpha = 0.035;
      ctx!.drawImage(sheet, 0, 0, w, h);
      ctx!.globalAlpha = 1;
    }
    for (const drip of drips) {
      const y = drip.y;
      drip.y += drip.v * (0.5 + Math.abs(Math.sin(drip.y / 9)));
      erase((c) => {
        c.lineWidth = drip.r;
        c.beginPath();
        c.moveTo(drip.x, y);
        c.lineTo(drip.x, drip.y);
        c.stroke();
      });
    }
    drips.splice(0, drips.length, ...drips.filter((one) => one.y < one.to));
    erase((c) => blots.forEach((one) => splat(c, one.x, one.y, one.r * (1 - (1 - hold((now - one.born) / 520, 0, 1)) ** 3), one.seed, 0.16)));
    blots.splice(0, blots.length, ...blots.filter((one) => now - one.born < 520));
    if (clearing) {
      // the rest goes in a circle, from where the hand was
      const share = hold((now - clearing.at) / 460, 0, 1);
      const from = last ?? { x: w / 2, y: h / 2 };
      const r = share ** 1.6 * Math.hypot(w, h) * 1.15;
      erase((c) => splat(c, from.x, from.y, r, 2, variant === "frost" ? 0.03 : 0.1));
      if (variant === "foil") for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const [x, y] = [from.x + Math.cos(a) * r, from.y + Math.sin(a) * r];
        if (x > 0 && x < w && y > 0 && y < h) flake(x, y, 1.6);
      }
      if (share === 1 && !over) {
        over = true;
        ctx!.clearRect(0, 0, w, h);
      }
      if (over && !flakes.length) return clearing.done();
    }
    if (dust) {
      dust.clearRect(0, 0, w + 80, h + 160);
      dust.fillStyle = base;
      for (const one of flakes) {
        one.vy += 0.24;
        one.x += one.vx;
        one.y += one.vy;
        one.turn += 0.2;
        dust.save();
        dust.globalAlpha = hold((h + 110 - one.y) / 70, 0, 1);
        dust.translate(one.x + 40, one.y);
        dust.rotate(one.turn);
        dust.fillRect(-one.r, -one.r * 0.4, one.r * 2, one.r * 0.8);
        dust.restore();
      }
      flakes.splice(0, flakes.length, ...flakes.filter((one) => one.y < h + 110));
    }
    if (clearing || flakes.length || blots.length || drips.length || (variant === "frost" && now - touched < 9000)) go();
  };
  const go = () => { if (ctx && !frame) frame = requestAnimationFrame(step); };

  const size = () => Math.min(w, h) * (variant === "frost" ? 0.17 : variant === "ink" ? 0.2 : 0.12);
  const rub = (to: Spot, now: number) => {
    if (clearing) return;
    const from = last ?? to;
    const r = size();
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const [nx, ny] = length ? [-(to.y - from.y) / length, (to.x - from.x) / length] : [0, 1];
    if (variant === "ink") {
      if (last && length < r * 0.7) return;
      blots.push({ ...to, r: r * (0.75 + Math.random() * 0.6), born: now, seed: Math.random() * 9 });
    } else if (variant === "foil") {
      erase((c) => {
        for (let i = -3; i <= 3; i++) {
          const off = (i / 3) * r * 0.8 + (Math.random() - 0.5) * r * 0.3;
          c.lineWidth = r * (0.22 + Math.random() * 0.3);
          c.beginPath();
          c.moveTo(from.x + nx * off, from.y + ny * off);
          c.lineTo(to.x + nx * off + 0.1, to.y + ny * off);
          c.stroke();
        }
      });
      if (!reduce) for (let i = 0; i < Math.min(5, 1 + length / 7); i++) flake(to.x + (Math.random() - 0.5) * r, to.y + (Math.random() - 0.5) * r);
    } else {
      erase((c) => {
        for (let i = 0; i <= length; i += r / 4) {
          const share = length ? i / length : 1;
          const [x, y] = [from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share];
          const soft = c.createRadialGradient(x, y, r * 0.55, x, y, r);
          soft.addColorStop(0, "#000");
          soft.addColorStop(1, "transparent");
          c.fillStyle = soft;
          c.fillRect(x - r, y - r, r * 2, r * 2);
        }
      });
      if (!reduce && drips.length < 7 && Math.random() < 0.09) drips.push({ x: to.x + (Math.random() - 0.5) * r, y: to.y + r * 0.7, to: Math.min(h + 4, to.y + r + 20 + Math.random() * 90), v: 0.5 + Math.random() * 0.8, r: 2.5 + Math.random() * 2.5 });
    }
    for (let cell = 0; cell < rubbed.length; cell++) {
      const [x, y] = [((cell % across) + 0.5) * (w / across), (Math.floor(cell / across) + 0.5) * (h / down)];
      const along = length ? hold(((x - from.x) * (to.x - from.x) + (y - from.y) * (to.y - from.y)) / length ** 2, 0, 1) : 0;
      if (Math.hypot(x - from.x - (to.x - from.x) * along, y - from.y - (to.y - from.y) * along) < r) rubbed[cell] = now;
    }
    last = to;
    touched = now;
    go();
    if (rubbed.filter((at) => now - at < (variant === "frost" ? 4000 : 1e8)).length / rubbed.length >= enough) onEnough();
  };

  paint();
  const watch = new ResizeObserver(() => (canvas.clientWidth !== Math.round(w) || canvas.clientHeight !== Math.round(h)) && paint());
  watch.observe(canvas);
  return {
    rub,
    lift: () => { last = undefined; },
    clear: (done: () => void) => {
      if (!ctx || reduce) return done();
      clearing ??= { at: performance.now(), done };
      go();
    },
    stop: () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}

function Rubbed({ variant, text, color, enough, onEnough }: CoverProps) {
  const reduce = useReducedMotion();
  const [present, leave] = usePresence();
  const canvas = useRef<HTMLCanvasElement>(null);
  const bits = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof rubber>>(undefined);
  const finger = useRef<number>(undefined);
  const say = useRef(onEnough);
  useEffect(() => { say.current = onEnough; });
  useEffect(() => {
    const made = rubber(canvas.current!, bits.current!, { variant, text, enough, reduce, onEnough: () => say.current() });
    engine.current = made;
    return made.stop;
  }, [variant, text, color, enough, reduce]);
  useEffect(() => { if (!present) engine.current?.clear(leave); }, [present, leave]);
  const rub = (e: React.PointerEvent) => {
    const area = canvas.current!.getBoundingClientRect();
    const seen = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const one of seen.length ? seen : [e]) engine.current?.rub({ x: one.clientX - area.x, y: one.clientY - area.y }, performance.now());
  };
  const up = (e: React.PointerEvent) => {
    if (e.pointerId !== finger.current) return;
    finger.current = undefined;
    engine.current?.lift();
  };
  return (
    <div inert={!present} className={cn("absolute inset-0 rounded-[inherit]", !present && "pointer-events-none")}>
      <button
        type="button"
        aria-label={text}
        onClick={byKey(onEnough)}
        onPointerDown={(e) => {
          if (e.button || finger.current !== undefined) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          finger.current = e.pointerId;
          rub(e);
        }}
        onPointerMove={(e) => e.pointerId === finger.current && rub(e)}
        onPointerUp={up}
        onPointerCancel={up}
        className={cn(surface, "overflow-hidden")}
      >
        <canvas ref={canvas} style={{ color, caretColor: inkOn(color) }} className="block size-full text-lg" />
      </button>
      <canvas ref={bits} aria-hidden className="pointer-events-none absolute top-0 -left-10 z-20 h-[calc(100%+10rem)] w-[calc(100%+5rem)]" />
    </div>
  );
}

const [W, H] = [320, 200]; // the sticker is worked out in these units, whatever its size on the page
/** Folds the sticker so its bottom right corner lies on `p`: what is left of it, and its turned part. */
function fold(p: Spot) {
  const [dx, dy] = [W - p.x, H - p.y];
  const length = Math.hypot(dx, dy) || 1;
  const n = { x: dx / length, y: dy / length };
  const middle = { x: (W + p.x) / 2, y: (H + p.y) / 2 };
  const side = (a: Spot) => (a.x - middle.x) * n.x + (a.y - middle.y) * n.y;
  const cut = (keep: 1 | -1) => {
    const out: Spot[] = [];
    const corners = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 4];
      const [sa, sb] = [side(a) * keep, side(b) * keep];
      if (sa >= 0) out.push(a);
      if (sa * sb < 0) out.push({ x: a.x + ((b.x - a.x) * sa) / (sa - sb), y: a.y + ((b.y - a.y) * sa) / (sa - sb) });
    });
    return out;
  };
  const turned = cut(1);
  const two = (v: number) => v.toFixed(2);
  return {
    left: `polygon(${cut(-1).map((a) => `${two((a.x / W) * 100)}% ${two((a.y / H) * 100)}%`).join(",") || "0 0"})`,
    turned: turned.map((a) => `${two(a.x - 2 * side(a) * n.x)},${two(a.y - 2 * side(a) * n.y)}`).join(" "),
    gone: Math.hypot(dx / W, dy / H) / Math.SQRT2, // how far the corner is on its way to the opposite one
    middle,
  };
}

function Peeled({ text, color, enough, onEnough }: CoverProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [present, leave] = usePresence();
  const x = useMotionValue(W - 30);
  const y = useMotionValue(H - 30);
  const state = useTransform([x, y], ([a, b]: number[]) => fold({ x: a, y: b }));
  const left = useTransform(state, (s) => s.left);
  const turned = useTransform(state, (s) => s.turned);
  const [x1, y1] = [useTransform(state, (s) => s.middle.x), useTransform(state, (s) => s.middle.y)];
  const fade = useTransform(x, [-W * 0.95, -W * 0.35], [0, 1]);
  const pulled = useRef<{ id: number; x: number; y: number; cx: number; cy: number; k: number }>(undefined);
  const rest = (by: number) => {
    animate(x, W - by, reduce ? still : { ...spring, damping: 20 });
    animate(y, H - by, reduce ? still : { ...spring, damping: 20 });
  };
  useEffect(() => {
    if (present) return;
    const off = { duration: reduce ? 0 : 0.5, ease: [0.4, 0, 0.6, 1] as const };
    const all = [animate(x, -W * 1.05, { ...off, onComplete: leave }), animate(y, -H * 1.05, off)];
    return () => all.forEach((one) => one.stop());
  }, [present, leave, x, y, reduce]);
  const up = (e: React.PointerEvent) => {
    if (pulled.current?.id !== e.pointerId) return;
    pulled.current = undefined;
    if (fold({ x: x.get(), y: y.get() }).gone >= enough) onEnough(); // not `state`, which is a frame late
    else rest(30);
  };
  return (
    <div inert={!present} className={cn("absolute inset-0 rounded-[inherit]", !present && "pointer-events-none")}>
      <motion.div aria-hidden style={{ clipPath: left, background: `linear-gradient(135deg, color-mix(in oklab, white 16%, ${color}), ${color})`, color: inkOn(color) }} className="absolute inset-0 grid place-items-center rounded-[inherit] px-6 text-center text-lg font-semibold">
        <span className="absolute inset-2.5 rounded-[1.1rem] border border-dashed border-current opacity-30" />
        {text}
      </motion.div>
      <motion.svg aria-hidden viewBox={`0 0 ${W} ${H}`} style={{ opacity: fade }} className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible drop-shadow-[-6px_-5px_9px_rgb(0_0_0/0.35)]">
        <motion.linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x} y2={y}>
          <stop offset="0" style={{ stopColor: `color-mix(in oklab, black 26%, ${color})` }} />
          <stop offset="0.22" style={{ stopColor: `color-mix(in oklab, white 78%, ${color})` }} />
          <stop offset="0.5" style={{ stopColor: `color-mix(in oklab, white 48%, ${color})` }} />
          <stop offset="1" style={{ stopColor: `color-mix(in oklab, white 62%, ${color})` }} />
        </motion.linearGradient>
        <motion.polygon points={turned} fill={`url(#${id})`} strokeLinejoin="round" />
      </motion.svg>
      <button
        type="button"
        aria-label={text}
        onClick={byKey(onEnough)}
        onPointerEnter={(e) => e.pointerType === "mouse" && !pulled.current && rest(46)}
        onPointerLeave={() => !pulled.current && present && rest(30)}
        onPointerDown={(e) => {
          if (e.button || pulled.current) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          x.stop();
          y.stop();
          pulled.current = { id: e.pointerId, x: x.get(), y: y.get(), cx: e.clientX, cy: e.clientY, k: W / (e.currentTarget.offsetWidth || W) };
        }}
        onPointerMove={(e) => {
          const from = pulled.current;
          if (from?.id !== e.pointerId) return;
          // it can't be pushed out past its own corner
          x.set(Math.min(W - 14, from.x + (e.clientX - from.cx) * from.k));
          y.set(Math.min(H - 14, from.y + (e.clientY - from.cy) * from.k));
        }}
        onPointerUp={up}
        onPointerCancel={up}
        className={surface}
      />
    </div>
  );
}

const teeth = 44;
const zigzag = (up: boolean) => `polygon(${up ? "0 0, 100% 0," : "100% 100%, 0 100%,"} ${Array.from({ length: teeth + 1 }, (_, i) => { const at = up ? teeth - i : i; return `${((at / teeth) * 100).toFixed(2)}% ${up ? (at % 2 ? "100%" : "calc(100% - 4px)") : at % 2 ? "0" : "4px"}`; }).join(",")})`;

function Torn({ text, color, onEnough }: CoverProps) {
  const reduce = useReducedMotion();
  const [present, leave] = usePresence();
  const torn = useMotionValue(0);
  const apart = useMotionValue(0);
  const clip = useTransform(torn, (v) => `inset(0 0 0 ${(v * 100).toFixed(2)}%)`);
  const at = useTransform(torn, (v) => `${(v * 100).toFixed(2)}%`);
  const roll = useTransform(torn, (v) => 14 + v * 14);
  const [top, bottom] = [useTransform(apart, (v) => `translateY(${-v * 125}%) rotate(${-v * 5}deg)`), useTransform(apart, (v) => `translateY(${v * 125}%) rotate(${v * 5}deg)`)];
  const off = useTransform(apart, (v) => `translate(${v * 90}px, ${v * v * 120}px) rotate(${v * 80}deg)`);
  const opacity = useTransform(apart, [0.45, 1], [1, 0]);
  const pulled = useRef<{ id: number; x: number; from: number; width: number }>(undefined);
  useEffect(() => {
    if (present) return;
    if (reduce) return leave();
    const first = animate(torn, 1, { duration: 0.18 * (1 - torn.get()) + 0.02, ease: "easeIn" });
    const then = animate(apart, 1, { duration: 0.38, delay: 0.18 * (1 - torn.get()) + 0.04, ease: [0.3, 0, 0.6, 1], onComplete: leave });
    return () => {
      first.stop();
      then.stop();
    };
  }, [present, leave, reduce, torn, apart]);
  const paper = { background: `linear-gradient(120deg, color-mix(in oklab, white 14%, ${color}), ${color} 60%, color-mix(in oklab, black 14%, ${color}))` };
  const up = (e: React.PointerEvent) => { if (pulled.current?.id === e.pointerId) pulled.current = undefined; };
  return (
    <div inert={!present} className={cn("absolute inset-0 overflow-clip rounded-[inherit]", !present && "pointer-events-none")}>
      <motion.div aria-hidden style={{ clipPath: clip, background: `color-mix(in oklab, white 82%, ${color})`, color: `color-mix(in oklab, black 45%, ${color})` }} className="absolute inset-x-0 top-[38%] flex h-[24%] items-center justify-center gap-2 pl-6 text-sm font-semibold">
        {text}
        <span className="flex text-base leading-none opacity-60"><span>›</span><span>›</span><span>›</span></span>
      </motion.div>
      <motion.div aria-hidden style={{ ...paper, transform: top, opacity, clipPath: zigzag(true) }} className="absolute inset-x-0 top-0 h-[39%] will-change-transform" />
      <motion.div aria-hidden style={{ ...paper, transform: bottom, opacity, clipPath: zigzag(false) }} className="absolute inset-x-0 bottom-0 h-[39%] will-change-transform" />
      {/* the strip rolls up as it comes off */}
      <motion.div aria-hidden style={{ left: at, opacity, transform: off }} className="absolute top-[37%] h-[26%] will-change-transform">
        <motion.span style={{ width: roll, background: `linear-gradient(90deg, color-mix(in oklab, black 22%, ${color}), color-mix(in oklab, white 88%, ${color}) 45%, color-mix(in oklab, white 52%, ${color}))` }} className="absolute inset-y-0 left-0 rounded-md shadow-[4px_2px_10px_rgb(0_0_0/0.4)]" />
      </motion.div>
      <button
        type="button"
        aria-label={text}
        onClick={byKey(onEnough)}
        onPointerDown={(e) => {
          if (e.button || pulled.current) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          pulled.current = { id: e.pointerId, x: e.clientX, from: torn.get(), width: e.currentTarget.offsetWidth || W };
        }}
        onPointerMove={(e) => {
          const pull = pulled.current;
          if (pull?.id !== e.pointerId) return;
          // paper doesn't grow back together
          torn.set(Math.max(torn.get(), hold(pull.from + (e.clientX - pull.x) / pull.width, 0, 1)));
          if (torn.get() < 0.86) return;
          pulled.current = undefined;
          onEnough();
        }}
        onPointerUp={up}
        onPointerCancel={up}
        className={cn(surface, "focus-visible:ring-inset")}
      />
    </div>
  );
}

/** Something hidden below a cover that has to be rubbed, peeled or torn off. */
export function ScratchCard({ children, cover = "Scratch here", revealed, defaultRevealed = false, onRevealedChange, enough = 0.5, variant = "foil", size = "md", color, className }: ScratchCardProps) {
  const [own, setOwn] = useState(defaultRevealed);
  const open = revealed ?? own;
  const box = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  useEffect(() => { asked.current = false; }, [open]);
  const reveal = () => {
    if (open || asked.current) return;
    asked.current = revealed === undefined; // more pointer events can come before the next render
    // the button that had the focus is about to go
    if (box.current?.contains(document.activeElement)) box.current.focus();
    setOwn(true);
    onRevealedChange?.(true);
  };
  const Cover = variant === "peel" ? Peeled : variant === "tear" ? Torn : Rubbed;
  return (
    <div ref={box} tabIndex={-1} style={{ ...sized(size), width: 320 * scaleOf[size] }} className={cn("relative isolate aspect-[8/5] max-w-full rounded-3xl text-card-foreground outline-none", className)}>
      <div inert={!open} className="absolute inset-0 overflow-hidden rounded-[inherit] border border-border bg-card">{children}</div>
      <span role="status" className="sr-only">{open ? "Revealed" : ""}</span>
      <AnimatePresence initial={false}>{!open && <Cover key={variant} variant={variant} text={cover} color={color ?? scratchCardColors[variant]} enough={enough} onEnough={reveal} />}</AnimatePresence>
    </div>
  );
}
