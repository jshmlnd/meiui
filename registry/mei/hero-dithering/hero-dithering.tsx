"use client";

import { useEffect, useRef, useState } from "react";
import { dither, HeroText, type HeroTextProps } from "@/registry/mei/hero-dithering/hero-parts";
import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";
import { cn } from "@/lib/utils";

/** Each runs from the dark ground behind the text to the brightest dots at the edges. */
const palettes = {
  aurora: ["#04070F", "#0B3B5C", "#12A594", "#7CF5C4", "#B79CFF"],
  sunset: ["#12061F", "#5B1A6E", "#D4356B", "#FF8A4C", "#FFE08A"],
  ocean: ["#020B1A", "#0B2F78", "#1F7AF0", "#5FD4FF", "#E4FBFF"],
  candy: ["#14061F", "#5A1FB8", "#E649C5", "#FF9BD2", "#8FE3FF"],
  ember: ["#0D0503", "#5C1508", "#D9480F", "#FFB020", "#FFF3C4"],
  mono: ["#050505", "#3A3A3A", "#8C8C8C", "#EDEDED"],
};

export type HeroDitheringVariant = keyof typeof palettes;

export type HeroDitheringProps = HeroTextProps & {
  variant?: HeroDitheringVariant;
  /** Your own gradient instead of a variant: two to six CSS colors, darkest first since the text is white. */
  colors?: string[];
  /** Size of one dot in px. */
  pixelSize?: number;
  /** 1 is normal, 0 freezes the pattern. */
  speed?: number;
  className?: string;
};

const flow = `${dither}
uniform float textWidth, textHeight; // in CSS px
// between an ellipse and a box; 1 is where it touches the middle of each side
float around(vec2 a) { return pow(pow(a.x, 2.5) + pow(a.y, 2.5), 0.4); }

vec3 shade(vec2 px) {
  vec2 uv = dotAt(px);
  vec2 p = uv * vec2(size.x / size.y, 1.0) * 1.7;
  float t = time * 0.3;
  for (int i = 1; i < 4; i++) {
    float f = float(i);
    p += 0.3 / f * sin(p.yx * f * 2.1 + vec2(t, -t * 0.8) + f * 1.7);
  }
  float flow = 0.65 * noise(p * 1.6 + t * 0.35) + 0.35 * noise(p * 3.4 - t * 0.5 + 7.0);
  // a rounded shape around the text, however big that is, stays dark; color builds up from there to the corners
  vec2 middle = 0.5 * vec2(textWidth, textHeight) * ratio;
  float corner = around(size * 0.5 / middle);
  float edge = smoothstep(0.0, 1.05, max(around(abs(uv) * size / middle) - 1.0, 0.0) / max(corner - 1.0, 0.4) * (0.3 + 1.6 * flow));
  // only ever a pure palette color, one of the two nearest
  float pick = dithered(px, clamp(edge * (0.3 + 1.1 * flow), 0.0, 1.0) * (count - 1.0));
  vec3 c = colors[0];
  for (int i = 1; i < 6; i++) if (float(i) <= pick) c = colors[i];
  return c;
}`;

/** A hero section over a slowly flowing gradient, drawn in retro dithered dots. */
export function HeroDithering({ variant = "aurora", colors = palettes[variant], pixelSize = 3, speed, className, ...text }: HeroDitheringProps) {
  const box = useRef<HTMLDivElement>(null);
  const [[textWidth, textHeight], setTextSize] = useState([600, 320]);
  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setTextSize([el.offsetWidth, el.offsetHeight]));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <ShaderCanvas
      shade={flow}
      colors={colors}
      values={{ pixelSize, textWidth, textHeight }}
      speed={speed}
      background={`radial-gradient(ellipse at center, ${colors[0]} 60%, ${[...colors.slice(1), colors.at(-1)].join(", ")})`}
      className={cn("grid min-h-[37.5rem] w-full place-items-center px-6 py-24 text-center text-white", className)}
    >
      <div ref={box} className="max-w-2xl">
        <HeroText {...text} centered />
      </div>
    </ShaderCanvas>
  );
}
