"use client";

import { useEffect, useRef, useState } from "react";
import { ditheringColors } from "@/registry/mei/dithering/dithering-colors";
import { dither, HeroText, type HeroTextProps } from "@/registry/mei/dithering/hero-parts";
import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";
import { cn } from "@/lib/utils";

const shapes = ["square", "round", "diamond"] as const;

export type DitheringVariant = keyof typeof ditheringColors;
export type DitheringShape = (typeof shapes)[number];

export type DitheringProps = Partial<HeroTextProps> & {
  variant?: DitheringVariant;
  /** Your own gradient instead of a variant: two to six CSS colors, the first is the background, so keep it dark under the white text. */
  colors?: string[];
  /** Size of one dot in px. */
  pixelSize?: number;
  /** Shape of the dots; round and diamond show from about 4px. */
  shape?: DitheringShape;
  /** Size of the flowing shapes: 1 is normal, 2 is twice as large. */
  scale?: number;
  /** How far the color reaches in towards the middle: 1 is normal, 0 leaves only the ground color. */
  spread?: number;
  /** How bright the dots are: 1 is normal, 0 turns them off. */
  intensity?: number;
  /** Soft light behind the dots: 0 is none. */
  glow?: number;
  /** Color gathers around the cursor, less so behind the text. */
  interactive?: boolean;
  /** 1 is normal, 0 freezes the pattern. */
  speed?: number;
  className?: string;
};

const flow = `${dither}
uniform float textWidth, textHeight; // in CSS px
uniform float shape, scale, spread, intensity, glow;
// between an ellipse and a box; 1 is where it touches the middle of each side
float around(vec2 a) { return pow(pow(a.x, 2.5) + pow(a.y, 2.5), 0.4); }

// how much color a point gets, 0 to 1; uv is -0.5 to 0.5 across the canvas
float toneAt(vec2 uv) {
  vec2 p = uv * vec2(size.x / size.y, 1.0) * 1.7 / scale;
  float t = time * 0.3;
  for (int i = 1; i < 4; i++) {
    float f = float(i);
    p += 0.3 / f * sin(p.yx * f * 2.1 + vec2(t, -t * 0.8) + f * 1.7);
  }
  float flow = 0.65 * noise(p * 1.6 + t * 0.35) + 0.35 * noise(p * 3.4 - t * 0.5 + 7.0);
  // a rounded shape around the text, however big that is, stays dark; color builds up from there to the corners
  vec2 middle = 0.5 * max(vec2(textWidth, textHeight), 40.0) * ratio; // without text, only a small spot
  float corner = around(size * 0.5 / middle);
  float edge = smoothstep(0.0, 1.05, max(around(abs(uv) * size / middle) - 1.0, 0.0) / max(corner - 1.0, 0.4) * (0.3 + 1.6 * flow));
  // color gathers around the cursor, less so behind the text
  return clamp(edge * (0.3 + 1.1 * flow) * spread + 0.55 * touch((uv + 0.5) * size, 150.0) * mix(0.3, 1.0, smoothstep(0.0, 0.3, edge)), 0.0, 1.0);
}

vec3 shade(vec2 px) {
  // only ever a pure palette color, one of the two nearest
  float pick = dithered(px, toneAt(dotAt(px)) * (count - 1.0));
  vec3 c = colors[0];
  for (int i = 1; i < 6; i++) if (float(i) <= pick) c = colors[i];
  vec2 inside = abs(fract(px / unit()) - 0.5) * 2.0;
  float far = shape < 0.5 ? 0.0 : shape < 1.5 ? length(inside) : inside.x + inside.y;
  float soft = 2.0 / unit();
  c = mix(c, colors[0], shape < 0.5 ? 0.0 : smoothstep(1.0 - soft, 1.0 + soft, far));
  c = colors[0] + (c - colors[0]) * intensity;
  if (glow > 0.0) { // the same colors without the dots, blurred so they spill inwards
    vec3 light = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float turn = float(i) * 1.0472;
      float tone = toneAt((px + 0.07 * size.y * vec2(cos(turn), sin(turn))) / size - 0.5);
      light += palette(tone) * tone / 6.0;
    }
    c = 1.0 - (1.0 - clamp(c, 0.0, 1.0)) * (1.0 - clamp(glow * 0.45 * light, 0.0, 1.0)); // never burns out to white
  }
  return c;
}`;

/** A slowly flowing gradient, drawn in retro dithered dots. Any text goes in the middle, which then stays dark. */
export function Dithering({ variant = "aurora", colors = ditheringColors[variant], pixelSize = 3, shape = "square", scale = 1, spread = 1, intensity = 1, glow = 0, interactive = true, speed, className, ...text }: DitheringProps) {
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
      smooth={shape !== "square"} // squares line up with the pixels
      colors={colors}
      values={{ pixelSize, textWidth, textHeight, shape: shapes.indexOf(shape), scale: Math.max(0.1, scale), spread, intensity, glow }}
      pointer={interactive}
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
