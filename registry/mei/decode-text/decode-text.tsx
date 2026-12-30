"use client";

import { animate, useInView } from "motion/react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * cipher: signs that keep changing until each one is solved, from left to right.
 * rain: signs that fall through the line until the right one stops.
 * redact: bars that cover the words and pull away.
 * glitch: a bad signal that tears the line apart, then locks in.
 * pixel: coarse blocks that get finer until they are letters.
 */
export type DecodeTextVariant = "cipher" | "rain" | "redact" | "glitch" | "pixel";

export type DecodeTextProps = {
  /** The line. Give it another one, and it deciphers itself into that. */
  children: string;
  /** What it is on the page. */
  as?: "p" | "span" | "h1" | "h2" | "h3";
  /** Seconds it takes. */
  duration?: number;
  /** Also plays when it is first scrolled to. */
  appear?: boolean;
  /** Plays again when pointed at or tapped. */
  replay?: boolean;
  size?: Size;
  variant?: DecodeTextVariant;
  /** Any CSS color for what is not solved yet. */
  color?: string;
  className?: string;
};

const signs = "ABCDEFGHKLMNPRSTXYZ0123456789#%&*+=/<>";
const slim = "1!|/:;il()"; // for the places of narrow letters
const sign = (narrow: boolean) => { const from = narrow ? slim : signs; return from[Math.floor(Math.random() * from.length)]; };
const hold = (v: number) => Math.min(1, Math.max(0, v));
const out = (v: number) => 1 - (1 - v) ** 3;

/** Plays once, straight on the page: every letter changes many times a second, too often for React. */
function decode(box: HTMLElement, variant: DecodeTextVariant, seconds: number, fresh: boolean, width?: number) {
  const cells = [...box.querySelectorAll<HTMLElement>("[data-cell]")].map((cell) => ({ cell, real: cell.children[0] as HTMLElement, over: cell.children[1] as HTMLElement, luck: Math.random(), said: -1, narrow: false }));
  const ghosts = [...box.querySelectorAll<HTMLElement>("[data-ghost]")];
  const line = box.querySelector<HTMLElement>("[data-line]")!;
  const count = Math.max(1, cells.length);
  const natural = box.offsetWidth;
  const style = getComputedStyle(box);
  // a line of another length makes its way there, instead of jumping
  const oneLine = box.offsetHeight < 1.7 * (parseFloat(style.lineHeight) || 1e9);
  const stretch = fresh && oneLine && width && Math.abs(width - natural) > 1 ? animate(width, natural, { type: "spring", stiffness: 300, damping: 32, onUpdate: (v) => { box.style.width = `${v}px`; box.style.whiteSpace = "nowrap"; }, onComplete: () => { box.style.width = box.style.whiteSpace = ""; } }) : undefined;

  for (const one of cells) one.narrow = one.cell.offsetWidth < 0.48 * parseFloat(style.fontSize);

  const say = (one: (typeof cells)[number], beat: number) => {
    if (one.said === beat) return;
    one.said = beat;
    one.over.textContent = sign(one.narrow);
  };
  const canvas = variant === "pixel" ? box.querySelector("canvas") : null;
  const pen = canvas?.getContext("2d");
  const [pad, sharp] = [12, document.createElement("canvas")];
  const small = document.createElement("canvas");
  if (canvas && pen) {
    const [w, h] = [box.offsetWidth + pad * 2, box.offsetHeight + pad * 2];
    [canvas.width, canvas.height, sharp.width, sharp.height] = [w, h, w, h];
    Object.assign(canvas.style, { width: `${w}px`, height: `${h}px` });
    const c = sharp.getContext("2d")!;
    c.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    c.fillStyle = getComputedStyle(canvas).color;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = c.measureText("x");
    for (const { cell, real } of cells) c.fillText(real.textContent, cell.offsetLeft + pad, cell.offsetTop + pad + (cell.offsetHeight - up - down) / 2 + up);
  }

  let over = false;
  const show = (v: number) => {
    if (over) return; // the last update can come after the end
    const beat = Math.floor((v * seconds) / 0.05);
    if (variant === "cipher") cells.forEach((one, i) => {
      const solved = v >= (i / count) * 0.72 + one.luck * 0.12 + 0.14;
      const covered = !solved && (fresh || v > one.luck * 0.12);
      one.real.style.opacity = covered ? "0" : "";
      if (covered) say(one, beat + (i % 3)); else one.over.textContent = "";
    });
    if (variant === "rain") cells.forEach((one, i) => {
      const p = (v - one.luck * 0.3 - (i / count) * 0.12 + 0.1) / 0.5; // some are already falling at the start
      const turn = Math.floor(p * 3);
      const part = p * 3 - turn;
      const landing = turn >= 2 && p < 1;
      one.real.style.opacity = p < 0 ? (fresh ? "0" : "") : p >= 1 ? "" : landing ? `${part}` : "0";
      one.real.style.transform = landing ? `translateY(${(1 - out(part)) * -85}%)` : "";
      if (p < 0 || turn >= 2) return void (one.over.textContent = "");
      say(one, turn);
      one.over.style.transform = `translateY(${(part * 2 - 1) * 85}%)`;
      one.over.style.opacity = `${1 - Math.abs(part * 2 - 1)}`;
    });
    if (variant === "redact") cells.forEach((one, i) => {
      const p = hold((v - (i / count) * 0.35) / 0.65);
      const q = fresh ? 0.4 + p * 0.6 : p;
      const [closing, opening] = [out(hold(q / 0.4)), hold((q - 0.45) / 0.55) ** 2 * (3 - 2 * hold((q - 0.45) / 0.55))];
      one.over.style.transformOrigin = q < 0.42 ? "0 50%" : "100% 50%";
      one.over.style.transform = `scaleX(${q < 0.42 ? closing : 1 - opening})`;
    });
    if (variant === "glitch" && cells[0]?.said !== beat) {
      if (cells[0]) cells[0].said = beat;
      const bad = v < 0.9 ? (1 - v) ** 0.7 : 0;
      const off = () => (Math.random() * 2 - 1) * bad;
      line.style.transform = bad ? `translateX(${off() * 0.12}em) skewX(${Math.random() < 0.3 ? off() * 18 : 0}deg)` : "";
      line.style.opacity = bad && fresh && v < 0.3 ? `${0.15 + Math.random() * 0.6}` : "";
      const tear = Math.random() * 70;
      line.style.clipPath = bad > 0.25 && Math.random() < 0.6 ? `polygon(0 -20%, 100% -20%, 100% ${tear}%, 0 ${tear}%, 0 ${tear + 14}%, 100% ${tear + 14}%, 100% 120%, 0 120%)` : "";
      ghosts.forEach((ghost, i) => {
        const top = i || Math.random() < 0.5 ? Math.random() * 80 : tear;
        ghost.style.opacity = bad ? "1" : "";
        ghost.style.clipPath = `inset(${top}% -20% ${Math.max(0, 100 - top - 10 - Math.random() * 28)}% -20%)`;
        ghost.style.transform = `translateX(${((i ? 1 : -1) * 0.07 + off() * 0.3) * (bad + 0.1)}em)`;
      });
    }
    if (canvas && pen) {
      const steps = [2.8, 4, 6, 9, 14, 22];
      const step = Math.min(steps.length - 1, Math.floor(v * steps.length));
      const block = Math.max(1.5, parseFloat(style.fontSize) / steps[step]);
      line.style.opacity = "0";
      canvas.style.opacity = "1";
      if (cells[0]?.said === step) return;
      if (cells[0]) cells[0].said = step;
      [small.width, small.height] = [Math.ceil(canvas.width / block), Math.ceil(canvas.height / block)];
      const c = small.getContext("2d")!;
      c.imageSmoothingQuality = "high";
      c.drawImage(sharp, 0, 0, small.width, small.height);
      pen.imageSmoothingEnabled = false;
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(small, 0, 0, small.width * block, small.height * block);
    }
  };
  const clear = () => {
    over = true;
    for (const { real, over } of cells) {
      real.style.cssText = over.style.cssText = "";
      if (variant !== "redact") over.textContent = "";
    }
    for (const one of [line, canvas, ...ghosts]) if (one) one.style.cssText = "";
  };
  show(0);
  const playing = animate(0, 1, { duration: seconds, ease: "linear", onUpdate: show, onComplete: clear });
  return () => {
    playing.stop();
    stretch?.stop();
    clear();
  };
}

/** A line that deciphers itself, whenever its words change or it is pointed at. */
export function DecodeText({ children, as: Tag = "p", duration = 0.7, appear = false, replay = true, variant = "cipher", size = "md", color, className }: DecodeTextProps) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLParagraphElement>(null);
  const seen = useInView(box, { once: true });
  const was = useRef<{ text: string; width: number }>(undefined);
  const stop = useRef<() => void>(undefined);
  useLayoutEffect(() => {
    const el = box.current!;
    const before = was.current;
    was.current = { text: children, width: el.offsetWidth };
    if (before && before.text !== children && !reduce) stop.current = decode(el, variant, duration, true, before.width);
    return () => {
      // changed again on its way: goes on from the width it has now
      if (el.style.width && was.current) was.current.width = el.offsetWidth;
      stop.current?.();
      el.style.width = el.style.whiteSpace = "";
    };
  }, [children, variant, duration, reduce]);
  const again = () => {
    if (reduce || !box.current) return;
    stop.current?.();
    stop.current = decode(box.current, variant, duration, false);
  };
  const first = useRef(again);
  useEffect(() => { if (appear && seen) first.current(); }, [appear, seen]);

  const over = "pointer-events-none absolute inset-0 text-center text-(--tint,var(--muted-foreground))";
  return (
    <Tag ref={box} onPointerEnter={replay ? again : undefined} style={{ ...tint(color), fontSize: `calc(${scaleOf[size]} * clamp(1.5rem, 1rem + 3cqw, 2.75rem))` }} className={cn("relative inline-block max-w-full leading-[1.2] font-semibold tracking-tight text-foreground", className)}>
      {/* read out once and whole */}
      <span className="sr-only">{children}</span>
      <span aria-hidden data-line className="block">
        {children.split(/\s+/).filter(Boolean).map((word, i) => (
          <span key={i}>
            {variant === "redact"
              ? <span data-cell className="relative inline-block"><span>{word}</span><span className="absolute inset-x-[-0.06em] top-[0.08em] -bottom-[0.02em] [transform:scaleX(0)] rounded-[0.1em] bg-(--tint,var(--foreground))" /></span>
              : <span className="inline-block whitespace-nowrap">{[...word].map((letter, j) => <span key={j} data-cell className="relative inline-block"><span className="inline-block">{letter}</span><span className={over} /></span>)}</span>}{" "}
          </span>
        ))}
      </span>
      {variant === "glitch" && ["#FF2E63", "#19D3DA"].map((ghost) => <span key={ghost} aria-hidden data-ghost style={{ color: color ?? ghost }} className="pointer-events-none absolute inset-0 opacity-0 mix-blend-multiply dark:mix-blend-screen">{children.split(/\s+/).filter(Boolean).map((word, i) => <span key={i}><span className="inline-block whitespace-nowrap">{[...word].map((letter, j) => <span key={j} className="inline-block">{letter}</span>)}</span>{" "}</span>)}</span>)}
      {variant === "pixel" && <canvas aria-hidden className="pointer-events-none absolute -top-3 -left-3 max-w-none text-(--tint,var(--foreground)) opacity-0 [image-rendering:pixelated]" />}
    </Tag>
  );
}
