"use client";

// Shared by Phone, Tablet and Laptop.
import { useEffect, useRef, useState } from "react";
import { useInView, useSpring } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import type { MockupDevice, MockupVariant } from "./mockup-scene";
import { useScene } from "./use-scene";

export type { MockupVariant };
export type MockupProps = {
  device: MockupDevice;
  /** What the body is made of. clay is one matte color all over, except the screen. */
  variant?: MockupVariant;
  /** Address of the picture or video (mp4, webm, mov) on the screen. */
  screen?: string;
  /** Any CSS color for the body. */
  color?: string;
  /** Which way it faces, in degrees: 0 is the front, 180 the back. */
  turn?: number;
  /** How far it is seen from above, in degrees. */
  tilt?: number;
  /** Laptop only: how far it is open, in degrees: 0 is shut. */
  open?: number;
  motion?: "float" | "spin" | "none";
  /** What it shows, for screen readers. */
  label?: string;
  className?: string;
};

const spring = { stiffness: 90, damping: 18 };
const isVideo = (src: string) => /\.(mp4|webm|mov|m4v)($|[?#])/i.test(src);
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

/** What the screen shows until there is a picture. */
function wallpaper() {
  const c = document.createElement("canvas"), pen = c.getContext("2d");
  c.width = c.height = 512;
  if (!pen) return c;
  pen.fillStyle = "#141a3a";
  pen.fillRect(0, 0, 512, 512);
  for (const [x, y, r, color] of [[90, 60, 420, "#5b7cfa"], [470, 240, 380, "#e58fb8"], [150, 500, 360, "#f3b27a"]] as const) {
    const g = pen.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, `${color}00`);
    pen.fillStyle = g;
    pen.fillRect(0, 0, 512, 512);
  }
  return c;
}

export function Mockup({ device, variant = "metal", screen, color = "#C6C9D0", turn = -28, tilt = 10, open = 108, motion = "float", label, className }: MockupProps) {
  const reduce = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const inView = useInView(canvas);
  const [turned, setTurned] = useState(0); // what the visitor added by dragging
  const drag = useRef<{ x: number; from: number } | null>(null);
  const shownTurn = useSpring(turn - 70, spring); // arrives turning, and the laptop opens
  const shownTilt = useSpring(tilt, spring);
  const shownOpen = useSpring(0, { stiffness: 60, damping: 16 });
  const clock = useRef(0);

  const { scene, failed } = useScene(canvas, () => {
    // `typeof window` keeps three.js out of the server's copy of the page
    if (typeof window !== "undefined") return import("./mockup-scene").then((m) => (el: HTMLCanvasElement) => m.createMockup(el, device));
  }, device);

  const redraw = useRef(() => {}); // for a change while it stands still
  useEffect(() => {
    if (!scene) return;
    scene.paint(color, variant);
    redraw.current();
  }, [scene, color, variant]);

  const video = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (!scene) return;
    scene.show(wallpaper());
    redraw.current();
    if (!screen) return;
    let gone = false;
    const show = (source: HTMLImageElement | HTMLVideoElement) => {
      if (gone) return;
      scene.show(source);
      redraw.current();
    };
    if (isVideo(screen)) {
      const v = Object.assign(document.createElement("video"), { crossOrigin: "anonymous", muted: true, loop: true, playsInline: true, src: screen });
      v.onloadeddata = () => show(v);
      video.current = v;
    } else {
      const image = Object.assign(new Image(), { crossOrigin: "anonymous", src: screen });
      image.onload = () => show(image);
    }
    return () => {
      gone = true;
      video.current?.pause();
      video.current?.removeAttribute("src"); // stops the download
      video.current = null;
    };
  }, [scene, screen]);

  useEffect(() => {
    if (!inView || !scene) return;
    const to = [[shownTurn, turn + turned], [shownTilt, tilt], [shownOpen, open]] as const;
    for (const [value, target] of to) if (reduce) value.jump(target); else value.set(target);
  }, [inView, scene, reduce, turn, turned, tilt, open, shownTurn, shownTilt, shownOpen]);

  useEffect(() => {
    const el = canvas.current!;
    if (!scene || !inView) return;
    const film = video.current;
    const moves = !reduce && motion !== "none";
    if (!reduce) film?.play().catch(() => {}); // stays on its first frame
    const draw = () => {
      const t = moves ? clock.current : 0, float = moves && motion === "float";
      scene.draw({
        turn: shownTurn.get() + (moves && motion === "spin" ? t * 24 : float ? Math.sin(t * 0.7) * 3 : 0),
        tilt: shownTilt.get(),
        open: shownOpen.get(),
        lift: float && device !== "laptop" ? (Math.sin(t * 1.1) + 1) * 0.25 : 0, // a laptop stays on its desk
      });
    };
    redraw.current = draw;
    scene.resize();
    draw();
    const ro = new ResizeObserver(() => { scene.resize(); draw(); });
    ro.observe(el);
    let frame = 0;
    if (moves || (film && !reduce)) {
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
    const stops = frame ? [] : [shownTurn, shownTilt, shownOpen].map((value) => value.on("change", draw));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      stops.forEach((stop) => stop());
      film?.pause();
      redraw.current = () => {};
    };
  }, [scene, inView, reduce, motion, device, screen, shownTurn, shownTilt, shownOpen]);

  const facing = Math.round(wrap(turn + turned));
  const name = label ?? `${device[0].toUpperCase()}${device.slice(1)} mockup`;
  if (failed) {
    return (
      <div className={cn("h-96 w-full", className)}>
        {screen && isVideo(screen) ? <video src={screen} aria-label={name} controls playsInline className="size-full object-contain" /> : screen ? (
          // eslint-disable-next-line @next/next/no-img-element -- works in any React project
          <img src={screen} alt={name} className="size-full object-contain" />
        ) : null}
      </div>
    );
  }
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={`Turn the ${name}`}
      aria-valuemin={-180}
      aria-valuemax={180}
      aria-valuenow={facing}
      aria-valuetext={`${facing} degrees`}
      onKeyDown={(e) => {
        const step = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15 }[e.key];
        if (!step) return;
        e.preventDefault();
        setTurned((n) => n + step);
      }}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, from: turned };
      }}
      onPointerMove={(e) => drag.current && setTurned(drag.current.from + (e.clientX - drag.current.x) * 0.5)}
      onLostPointerCapture={() => { drag.current = null; }}
      className={cn("h-96 w-full cursor-grab touch-pan-y rounded-xl outline-none select-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing", className)}
    >
      <canvas ref={canvas} aria-hidden className={cn("pointer-events-none size-full transition-opacity duration-500 motion-reduce:transition-none", scene ? "opacity-100" : "opacity-0")} />
    </div>
  );
}
