"use client";

// Shared by ID Card and Visa Card.
import { useCallback, useEffect, useRef, useState } from "react";
import { animate, motionValue, useInView, useMotionValue, useSpring, useTransform, useVelocity, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { useScene } from "@/registry/mei/mockup/use-scene";
import type { CardLook, Photo } from "./card-art";

export type CardMockupProps = {
  /** What the card is made of and what is printed on it. */
  look: CardLook;
  /** Address of the photo on it. */
  photo?: string;
  /** Which way it faces, in degrees: 0 is the front, 180 the back. */
  turn: number;
  /** How far it is seen from above, in degrees. */
  tilt: number;
  /** idle: swings on its strap, or floats. flip: shows its front and back in turn. */
  motion: "idle" | "flip" | "spin" | "none";
  /** What it shows, for screen readers. */
  label: string;
  className?: string;
};

const held = { stiffness: 480, damping: 38 }, letGo = { x: { stiffness: 55, damping: 3.2 }, y: { stiffness: 120, damping: 9 } };
const FLIP = 4.5; // seconds a side is shown
const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

export function CardMockup({ look, photo, turn, tilt, motion, label, className }: CardMockupProps) {
  const reduce = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const inView = useInView(canvas);
  const { scene, failed } = useScene(canvas, () => {
    // `typeof window` keeps three.js out of the server's copy of the page
    if (typeof window !== "undefined") return import("./card-scene").then((m) => m.createCard);
  }, "card");
  const hangs = look.kind === "id" && look.hanger !== "none";
  const pulls = look.kind === "id";

  const [turned, setTurned] = useState(0); // what the visitor added
  const drag = useRef<{ x: number; y: number; from: number; moved: boolean } | null>(null);
  const clock = useRef(0);
  const shownTurn = useSpring(turn - 160, { stiffness: 70, damping: 15 }); // arrives turning
  const shownTilt = useSpring(tilt, { stiffness: 90, damping: 18 });
  // where the card is pulled to, in cm; it swings for a while once let go. A badge drops in from above
  const x = useMotionValue(hangs ? 2.5 : 0);
  const y = useMotionValue(hangs ? 9 : 0);
  // the card lags behind the place it hangs from
  const speed = useVelocity(x);
  const lag = useSpring(useTransform(speed, (v) => clamp(v * -0.75, -28, 28)), { stiffness: 90, damping: 7 });
  // leans towards the pointer
  const [lean] = useState(() => ({ x: motionValue(0), y: motionValue(0) }));
  const leanX = useSpring(lean.x, { stiffness: 120, damping: 16 }), leanY = useSpring(lean.y, { stiffness: 120, damping: 16 });

  const redraw = useRef(() => {}); // for a change while it stands still
  const printed = JSON.stringify(look);
  useEffect(() => {
    if (!scene) return;
    let gone = false, image: Photo = photo ? "loading" : undefined;
    const paint = () => {
      if (gone) return;
      scene.paint(JSON.parse(printed) as CardLook, image);
      redraw.current();
    };
    paint();
    if (document.fonts?.status === "loading") void document.fonts.ready.then(paint);
    if (photo) {
      const loading = Object.assign(new Image(), { crossOrigin: "anonymous", src: photo });
      loading.onload = () => { image = loading; paint(); };
      loading.onerror = () => { image = undefined; paint(); };
    }
    return () => { gone = true; };
  }, [scene, printed, photo]);

  useEffect(() => {
    if (!inView || !scene) return;
    for (const [value, to] of [[shownTurn, turn + turned], [shownTilt, tilt]] as const) if (reduce) value.jump(to); else value.set(to);
  }, [inView, scene, reduce, turn, turned, tilt, shownTurn, shownTilt]);
  const pull = useCallback((value: MotionValue<number>, to: number, spring: typeof held) => {
    if (reduce) value.jump(to);
    else animate(value, to, { type: "spring", ...spring });
  }, [reduce]);
  const release = useCallback(() => {
    drag.current = null;
    pull(x, 0, letGo.x);
    pull(y, 0, letGo.y);
  }, [pull, x, y]);
  useEffect(() => {
    if (!inView || !scene) return;
    release();
    return () => { x.stop(); y.stop(); };
  }, [inView, scene, release, x, y]);

  useEffect(() => {
    const el = canvas.current!;
    if (!scene || !inView) return;
    const moves = !reduce && motion !== "none";
    const draw = () => {
      const t = moves ? clock.current : 0, idle = moves && motion !== "spin";
      const around = !moves ? 0 : motion === "spin" ? t * 40 : motion === "flip" ? 180 * (Math.floor(t / FLIP) + ease(clamp((t % FLIP) - FLIP + 1.1, 0, 1.1) / 1.1)) : Math.sin(t * 0.7) * (hangs ? 11 : 4);
      const sway = idle && hangs ? Math.sin(t * 1.25) * 0.4 : 0;
      const lift = !hangs && idle ? Math.sin(t * 1.1) * 0.16 : 0;
      const side = x.get() + sway;
      scene.draw({
        turn: shownTurn.get() + around + leanX.get() * 22,
        tilt: shownTilt.get() + leanY.get() * 16,
        // the strap points from the card to the neck, and the card follows it
        roll: pulls ? Math.atan2(side, 9) * (180 / Math.PI) * (hangs ? 1 : 0.4) + (reduce ? 0 : lag.get()) : 0,
        x: side,
        y: y.get() + lift,
      });
    };
    redraw.current = draw;
    scene.resize();
    draw();
    const ro = new ResizeObserver(() => { scene.resize(); draw(); });
    ro.observe(el);
    let frame = 0;
    if (moves) {
      let last = performance.now();
      const tick = (now: number) => {
        // capped so returning to a background tab doesn't jump; held still while dragging
        if (!drag.current) clock.current += Math.min(100, Math.max(0, now - last)) / 1000;
        last = now;
        draw();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    const stops = moves ? [] : [shownTurn, shownTilt, x, y, lag, leanX, leanY].map((value) => value.on("change", draw));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      stops.forEach((stop) => stop());
      redraw.current = () => {};
    };
  }, [scene, inView, reduce, motion, hangs, pulls, shownTurn, shownTilt, x, y, lag, leanX, leanY]);

  if (failed) return <p className={cn("grid h-96 w-full place-items-center rounded-xl bg-muted p-6 text-center text-muted-foreground", className)}>{label}</p>;

  const back = Math.cos(((turn + turned) * Math.PI) / 180) < 0;
  const flip = () => setTurned((n) => n + 180);
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${label}. Turn it over`}
      aria-pressed={back}
      onKeyDown={(e) => {
        const step = { Enter: 180, " ": 180, ArrowRight: 15, ArrowLeft: -15 }[e.key];
        if (!step || e.repeat && step === 180) return;
        e.preventDefault();
        setTurned((n) => n + step);
      }}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, from: turned, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current, box = e.currentTarget.getBoundingClientRect();
        if (!d) {
          if (e.pointerType !== "mouse" || reduce) return;
          lean.x.set((e.clientX - box.x) / box.width - 0.5);
          lean.y.set((e.clientY - box.y) / box.height - 0.5);
          return;
        }
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (Math.hypot(dx, dy) > 5) d.moved = true;
        if (!d.moved) return;
        if (!pulls) return setTurned(d.from + dx * 0.5);
        const scale = 15 / box.height; // about how many cm of the scene a pixel is
        const room = Math.min(6, box.width * scale * 0.35); // stays in the picture
        pull(x, clamp(dx * scale, -room, room), held);
        pull(y, clamp(-dy * scale, -2.2, 5), held);
      }}
      onPointerLeave={() => { lean.x.set(0); lean.y.set(0); }}
      onPointerUp={() => {
        if (drag.current && !drag.current.moved) flip();
        release();
      }}
      onPointerCancel={release}
      // a screen reader's click has no pointer
      onClick={(e) => { if (!e.detail) flip(); }}
      className={cn("h-96 w-full cursor-grab touch-pan-y rounded-xl outline-none select-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing", className)}
    >
      <canvas ref={canvas} aria-hidden className={cn("pointer-events-none size-full transition-opacity duration-500 motion-reduce:transition-none", scene ? "opacity-100" : "opacity-0")} />
    </div>
  );
}
