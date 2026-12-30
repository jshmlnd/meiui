"use client";

import { useEffect, useRef } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { followPointer, type Hand } from "@/registry/mei/shader-gradient/follow-pointer";

/** The colors from the faintest characters to the heaviest. mono has none of its own and uses `color`. */
export const asciiWavesThemes = { mono: [], plum: ["#71006B", "#B80075", "#FF0E76"] };

export type AsciiWavesTheme = keyof typeof asciiWavesThemes;
export type AsciiWavesVariant = "ascii" | "braille" | "lines" | "bars";

export type AsciiWavesProps = {
  /** ascii characters, braille dots, strokes that turn with the flow, or stacked bars. */
  variant?: AsciiWavesVariant;
  /** Characters from faintest to heaviest, for the ascii variant. */
  characters?: string;
  /** One color, or a set that gets brighter toward the crests. Put a dark background behind plum. */
  theme?: AsciiWavesTheme;
  /** Any CSS color for the mono theme; follows the text color by default. */
  color?: string;
  /** Size of one character cell in px. */
  cellSize?: number;
  /** Rough distance between crests in px. */
  waveSize?: number;
  /** How far the waves bend; 0 gives straight bands. */
  amplitude?: number;
  /** A crest rises around the cursor. */
  interactive?: boolean;
  /** 1 is normal, 0 freezes the waves. */
  speed?: number;
  /** Content shown on top of the waves. */
  children?: React.ReactNode;
  className?: string;
};

/** Height of the water at a point, 0 to 1. x and y are in radians, one crest every 2π. */
export function waveAt(x: number, y: number, t: number, bend: number) {
  const a = Math.sin(x + bend * 1.1 * Math.sin(y * 0.6 + t * 0.5) + t * 0.45);
  const b = Math.sin(x * 1.7 - bend * y * 0.7 + bend * 1.2 * Math.sin(x * 0.5 - t * 0.3) - t * 0.3);
  const c = Math.sin(bend * y * 0.9 + x * 0.4 + t * 0.35);
  // stretched past 0-1 and clamped, so both ends of the character ramp get real area
  return Math.min(1, Math.max(0, 0.5 + 0.72 * (a * 0.5 + b * 0.3 + c * 0.2)));
}

/** Direction of the flow at a point, in radians, for the lines variant. */
const flowAt = (x: number, y: number, t: number) => Math.PI / 2 + 1.1 * Math.sin(x * 0.8 + y * 0.4 + t * 0.5) + 0.5 * Math.sin(y * 0.9 - t * 0.3);

// column, row of each braille dot, in the order they light up
const brailleDots = [[0, 0], [1, 2], [0, 2], [1, 0], [1, 1], [0, 3], [0, 1], [1, 3]];
const TONES = 16; // steps from faint to heavy, for the drawn variants
const TURNS = 36; // steps in half a turn, for lines

/** Draws one cell around (0, 0); v is how heavy it is, 0 to 1. */
function drawShape(pen: CanvasRenderingContext2D, variant: AsciiWavesVariant, v: number, cell: number) {
  if (variant === "braille") {
    for (const [c, r] of brailleDots.slice(0, Math.round(v * 8))) {
      pen.beginPath();
      pen.arc((c - 0.5) * cell * 0.32, (r - 1.5) * cell * 0.25, Math.max(0.6, cell * 0.085), 0, Math.PI * 2);
      pen.fill();
    }
  } else if (variant === "bars") {
    const count = Math.ceil(v * 4);
    const thick = Math.max(1, Math.round(cell * 0.07));
    for (let i = 0; i < count; i++) pen.fillRect(Math.round(cell * -0.32), Math.round((i - (count - 1) / 2) * cell * 0.2), Math.round(cell * 0.64), thick);
  } else {
    const thick = cell * (0.05 + 0.13 * v);
    pen.fillRect(cell * -0.43, thick / -2, cell * 0.86, thick);
  }
}

/** Slow waves drawn in ASCII characters, behind whatever you put inside. */
export function AsciiWaves({ variant = "ascii", characters = " .:-+*=%@#", theme = "mono", color = "currentColor", cellSize = 16, waveSize = 560, amplitude = 1, interactive = true, speed = 1, children, className }: AsciiWavesProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const time = useRef(4); // starts mid-flow
  const hand = useRef<Hand>({ x: 0.5, y: 0.5, power: 0 });
  const inView = useInView(ref);

  useEffect(() => {
    const canvas = ref.current!;
    const box = canvas.parentElement!;
    const ctx = canvas.getContext("2d");
    const glyphs = [...characters];
    const tones = variant === "ascii" ? glyphs.length : TONES;
    if (!ctx || !inView || !tones) return;

    const sheet = document.createElement("canvas"); // every cell pre-drawn: tones across, angles down
    let cell = 0, cols = 0, rows = 0; // cell is in device pixels
    let shown = new Int16Array(0); // which drawing each cell holds, so only changes are repainted

    const draw = () => {
      const k = (Math.PI * 2 * cell) / (devicePixelRatio || 1) / Math.max(1, waveSize);
      const { x, y, power } = hand.current;
      const near = (c: number, r: number) => {
        if (!interactive || !power) return 0;
        const reach = 150 * (devicePixelRatio || 1);
        return 0.75 * power * Math.exp(-(((c + 0.5) * cell - x * canvas.width) ** 2 + ((r + 0.5) * cell - y * canvas.height) ** 2) / reach ** 2);
      };
      for (let r = 0, i = 0; r < rows; r++)
        for (let c = 0; c < cols; c++, i++) {
          const tone = Math.min(tones - 1, Math.floor((waveAt(c * k, r * k, time.current, amplitude) + near(c, r)) * tones));
          // strokes look the same every half turn, so angles wrap at π
          const turn = variant === "lines" ? ((Math.round((flowAt(c * k, r * k, time.current) / Math.PI) * TURNS) % TURNS) + TURNS) % TURNS : 0;
          const id = turn * tones + tone;
          if (id === shown[i]) continue;
          shown[i] = id;
          ctx.clearRect(c * cell, r * cell, cell, cell);
          ctx.drawImage(sheet, tone * cell, turn * cell, cell, cell, c * cell, r * cell, cell, cell);
        }
    };

    const build = () => {
      const dpr = devicePixelRatio || 1;
      cell = Math.max(4, Math.round(cellSize * dpr));
      const style = getComputedStyle(canvas);
      const turns = variant === "lines" ? TURNS : 1;
      sheet.width = cell * tones;
      sheet.height = cell * turns;
      const pen = sheet.getContext("2d")!;
      pen.font = `700 ${cell * 0.85}px ${style.fontFamily}`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      const colors = asciiWavesThemes[theme];
      for (let turn = 0; turn < turns; turn++)
        for (let i = 0; i < tones; i++) {
          pen.save();
          pen.beginPath();
          pen.rect(i * cell, turn * cell, cell, cell); // wide characters must not spill into their neighbor
          pen.clip();
          pen.translate(i * cell + Math.floor(cell / 2), turn * cell + Math.floor(cell / 2));
          pen.rotate((turn / TURNS) * Math.PI);
          pen.fillStyle = colors[Math.floor((i * colors.length) / tones)] ?? style.color;
          pen.globalAlpha = colors.length ? 1 : variant === "ascii" ? 0.3 + (0.7 * (i + 1)) / tones : 0.2 + (0.8 * i) / (tones - 1);
          if (variant === "ascii") pen.fillText(glyphs[i], 0, 0);
          else drawShape(pen, variant, i / (tones - 1), cell);
          pen.restore();
        }

      cols = Math.ceil((box.clientWidth * dpr) / cell);
      rows = Math.ceil((box.clientHeight * dpr) / cell);
      canvas.width = cols * cell;
      canvas.height = rows * cell;
      canvas.style.width = `${canvas.width / dpr}px`;
      canvas.style.height = `${canvas.height / dpr}px`;
      shown = new Int16Array(cols * rows).fill(-1);
      draw();
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(box);
    // theme switches usually flip a class or attribute on <html>, which can change the color
    const page = new MutationObserver(build);
    page.observe(document.documentElement, { attributes: true });

    let frame = 0;
    const listening = new AbortController();
    if (!reduce && (speed !== 0 || interactive)) {
      const follow = interactive ? followPointer(canvas, hand.current, listening.signal) : () => false;
      let last = performance.now();
      const tick = (now: number) => {
        // capped so returning to a background tab doesn't jump
        const step = Math.min(100, Math.max(0, now - last)) / 1000;
        time.current += step * speed;
        last = now;
        if (follow(step) || speed !== 0) draw();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      ro.disconnect();
      page.disconnect();
      cancelAnimationFrame(frame);
      listening.abort();
    };
  }, [variant, characters, theme, color, cellSize, waveSize, amplitude, interactive, speed, reduce, inView]);

  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <canvas ref={ref} aria-hidden style={{ color }} className="pointer-events-none absolute left-0 top-0 -z-10 max-w-none font-mono" />
      {children}
    </div>
  );
}
