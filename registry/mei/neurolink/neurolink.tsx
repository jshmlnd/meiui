"use client";

import { useEffect, useRef } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type NeurolinkVariant = "network" | "mesh" | "web" | "stars";

export type NeurolinkProps = {
  /** Any CSS color, for the nodes and their links. */
  color?: string;
  /** network: nodes and links. mesh: filled in between the links. web: only the links. stars: only the nodes. */
  variant?: NeurolinkVariant;
  /** Nodes per 100 × 100 px. */
  density?: number;
  /** How close two nodes must be to link up, in px. */
  linkDistance?: number;
  /** 1 is normal, 0 holds the nodes in place. */
  speed?: number;
  /** Signals that travel along the links and light up the nodes they reach. */
  signals?: boolean;
  /** Makes the pointer a hub: nearby nodes link to it, and a click sends signals out. */
  interactive?: boolean;
  /** Content shown on top of the network. */
  children?: React.ReactNode;
  className?: string;
};

type Point = { x: number; y: number };
type Node = Point & { vx: number; vy: number; size: number; glow: number };
type Signal = { from: Point; to: Node; at: number; hops: number };

const MAX_NODES = 500; // shortcut: every pair is compared each frame, switch to a grid of cells to go past this
const MAX_SIGNALS = 150;
const SHADES = 12; // links are drawn in this many strengths, one path each, instead of one path per link
const SIGNAL_SPEED = 260; // px per second
const TAU = Math.PI * 2;

const newNode = (width: number, height: number): Node => {
  const angle = Math.random() * TAU;
  const pace = 6 + Math.random() * 14; // px per second
  return { x: Math.random() * width, y: Math.random() * height, vx: Math.cos(angle) * pace, vy: Math.sin(angle) * pace, size: 1 + Math.random() * 2, glow: 0 };
};

/** How strongly two points are linked: 1 when touching, 0 from `reach` on. */
export const linkStrength = (a: Point, b: Point, reach: number) => Math.max(0, 1 - Math.hypot(a.x - b.x, a.y - b.y) / reach);

/** A drifting network that links up around the pointer, behind whatever you put inside. */
export function Neurolink({ color = "#22D3EE", variant = "network", density = 1.5, linkDistance = 150, speed = 1, signals = true, interactive = true, children, className }: NeurolinkProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const inView = useInView(ref);
  // kept between renders, so changing a prop doesn't scatter the network again
  const nodes = useRef<Node[]>([]);
  const grown = useRef(0); // 0 to 1 while the network appears

  useEffect(() => {
    const canvas = ref.current!;
    const box = canvas.parentElement!;
    const ctx = canvas.getContext("2d");
    if (!ctx || !inView) return;

    const reach = Math.max(1, linkDistance);
    const hubReach = reach * 1.5;
    const pointer = { x: 0, y: 0, inside: false };
    const hub = { x: 0, y: 0, power: 0 }; // follows the pointer; power fades it in and out
    let live: Signal[] = [];
    let untilNext = 0.4; // seconds to the next signal that starts by itself
    let width = 0, height = 0;

    const send = (from: Point, to: Node, hops: number) => {
      if (live.length < MAX_SIGNALS) live.push({ from, to, at: 0, hops });
    };
    /** Sends signals from a point to some of the nodes linked to it. */
    const fire = (from: Point, count: number, hops: number, within = reach, except?: Point) => {
      const near = nodes.current.filter((n) => n !== from && n !== except && linkStrength(from, n, within) > 0.1);
      for (let i = 0; i < count && near.length; i++) send(from, near.splice(Math.floor(Math.random() * near.length), 1)[0], hops);
    };

    const move = (dt: number) => {
      const step = dt * speed;
      grown.current = Math.min(1, grown.current + dt / 1.2);
      hub.power += ((pointer.inside ? 1 : 0) - hub.power) * (1 - Math.exp(-dt * 6));
      hub.x += (pointer.x - hub.x) * (1 - Math.exp(-dt * 14));
      hub.y += (pointer.y - hub.y) * (1 - Math.exp(-dt * 14));

      for (const n of nodes.current) {
        n.x += n.vx * step;
        n.y += n.vy * step;
        // turns back at the edges; compares the direction too, so one left outside by a resize comes back in
        if (n.x < 0 ? n.vx < 0 : n.x > width && n.vx > 0) n.vx *= -1;
        if (n.y < 0 ? n.vy < 0 : n.y > height && n.vy > 0) n.vy *= -1;
        n.glow *= Math.exp(-dt * 2.5);
      }

      if (signals && nodes.current.length) {
        untilNext -= step;
        if (untilNext <= 0) {
          untilNext = 0.25 + Math.random() * 0.5;
          fire(nodes.current[Math.floor(Math.random() * nodes.current.length)], 2, 4);
        }
      }
      const moving = live;
      live = [];
      for (const s of moving) {
        const distance = Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y);
        if (distance > hubReach) continue; // the link broke on the way
        s.at += (dt * SIGNAL_SPEED) / Math.max(1, distance);
        if (s.at < 1) live.push(s);
        else {
          s.to.glow = 1;
          if (s.hops > 0) fire(s.to, Math.random() < 0.3 ? 2 : 1, s.hops - 1, reach, s.from);
        }
      }
    };

    const dot = (p: Point, radius: number, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, TAU);
    };

    const draw = () => {
      const all = nodes.current;
      const seen = 1 - (1 - grown.current) ** 3;
      ctx.clearRect(0, 0, width, height);

      const shades: [Point, Point][][] = Array.from({ length: SHADES }, () => []);
      const facets: Path2D[] = variant === "mesh" ? Array.from({ length: SHADES }, () => new Path2D()) : [];
      for (let i = 0; i < all.length && variant !== "stars"; i++) {
        const near: number[] = []; // what this node links to, for the facets
        for (let j = i + 1; j < all.length; j++) {
          if (Math.abs(all[i].x - all[j].x) >= reach || Math.abs(all[i].y - all[j].y) >= reach) continue;
          const strength = linkStrength(all[i], all[j], reach * seen);
          if (strength > 0) shades[Math.min(SHADES - 1, Math.floor(strength * SHADES))].push([all[i], all[j]]);
          if (!facets.length || strength <= 0) continue;
          for (const k of near) {
            const across = Math.min(strength, linkStrength(all[i], all[k], reach * seen), linkStrength(all[j], all[k], reach * seen));
            if (across <= 0) continue;
            const facet = facets[Math.min(SHADES - 1, Math.floor(across * SHADES))];
            facet.moveTo(all[i].x, all[i].y);
            facet.lineTo(all[j].x, all[j].y);
            facet.lineTo(all[k].x, all[k].y);
            facet.closePath();
          }
          near.push(j);
        }
      }
      facets.forEach((facet, i) => {
        ctx.globalAlpha = 0.28 * ((i + 0.5) / SHADES);
        ctx.fill(facet);
      });
      ctx.lineWidth = 1;
      shades.forEach((links, i) => {
        if (!links.length) return;
        ctx.globalAlpha = 0.6 * ((i + 0.5) / SHADES) ** 1.5;
        ctx.beginPath();
        for (const [a, b] of links) {
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
        ctx.stroke();
      });

      if (hub.power > 0.01) {
        ctx.lineWidth = 1.25;
        for (const n of all) {
          const strength = linkStrength(hub, n, hubReach);
          if (!strength) continue;
          ctx.globalAlpha = 0.8 * strength * hub.power;
          ctx.beginPath();
          ctx.moveTo(hub.x, hub.y);
          ctx.lineTo(n.x, n.y);
          ctx.stroke();
        }
        dot(hub, 2.5 * hub.power, hub.power);
        ctx.fill();
      }

      ctx.lineWidth = 2;
      for (const { from, to, at } of live) {
        const along = (t: number) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
        const [tail, head] = [along(Math.max(0, at - 0.3)), along(at)];
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(head.x, head.y);
        ctx.stroke();
        dot(head, 1.5, 1);
        ctx.fill();
      }

      ctx.lineWidth = 1;
      for (const n of all) {
        if (variant === "web" && n.glow < 0.02) continue; // a node only shows as a signal reaches it
        const radius = (n.size + n.glow * 1.5) * seen * (variant === "web" ? n.glow : 1);
        if (n.glow > 0.02) {
          dot(n, radius + 7 * n.glow, 0.2 * n.glow);
          ctx.fill();
        }
        dot(n, radius, 0.55 + 0.45 * n.glow);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.stroke();
      }
    };

    const build = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      width = box.clientWidth;
      height = box.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = ctx.strokeStyle = getComputedStyle(canvas).color; // resolves var() colors
      const count = Math.min(MAX_NODES, Math.round((Math.max(0, density) * width * height) / 10_000));
      const kept = nodes.current.filter((n) => n.x <= width && n.y <= height).slice(0, count);
      nodes.current = [...kept, ...Array.from({ length: count - kept.length }, () => newNode(width, height))];
      if (reduce) grown.current = 1;
      draw();
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(box);
    // theme switches usually flip a class or attribute on <html>, which can change the color
    const theme = new MutationObserver(build);
    theme.observe(document.documentElement, { attributes: true });
    const stop = () => {
      ro.disconnect();
      theme.disconnect();
    };
    if (reduce) return stop;

    // on the container, as the canvas lies behind the content
    const listeners = new AbortController();
    if (interactive) {
      const track = (e: PointerEvent) => {
        const rect = box.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        if (hub.power < 0.05) [hub.x, hub.y] = [pointer.x, pointer.y]; // appears where the pointer is, not where it left
        pointer.inside = true;
      };
      const leave = () => {
        pointer.inside = false;
      };
      const on = { signal: listeners.signal, passive: true };
      box.addEventListener("pointermove", track, on);
      box.addEventListener("pointerdown", (e) => {
        track(e);
        fire({ x: pointer.x, y: pointer.y }, 12, 3, hubReach);
      }, on);
      box.addEventListener("pointerleave", leave, on);
      box.addEventListener("pointercancel", leave, on);
    }

    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      // capped so returning to a background tab doesn't jump
      move(Math.min(50, Math.max(0, now - last)) / 1000);
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    });
    return () => {
      stop();
      listeners.abort();
      cancelAnimationFrame(frame);
    };
  }, [color, variant, density, linkDistance, speed, signals, interactive, reduce, inView]);

  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <canvas ref={ref} aria-hidden style={{ color }} className="pointer-events-none absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  );
}
