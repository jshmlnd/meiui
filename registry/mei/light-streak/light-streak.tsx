"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The haze, the faint streaks and the bright ones. */
export const lightStreakColors = {
  orchid: ["#3A1240", "#A048A8", "#F78FF7"],
  aurora: ["#06302C", "#149A7C", "#7CFFCB"],
  ocean: ["#0A1E4C", "#2468D8", "#8CD4FF"],
  ember: ["#3C1206", "#C8501A", "#FFB45C"],
  gold: ["#30240A", "#A8821E", "#FFE58A"],
  mono: ["#1E1E22", "#7A7A84", "#FFFFFF"],
};
const patterns = ["lens", "orbit", "flow"] as const;

export type LightStreakVariant = keyof typeof lightStreakColors;
export type LightStreakPattern = (typeof patterns)[number];

export type LightStreakProps = {
  variant?: LightStreakVariant;
  /** Your own two to six CSS colors instead of a variant, from the haze to the brightest streaks. */
  colors?: string[];
  /** Streaks that bend away from the middle, circle around it, or flow past in waves. */
  pattern?: LightStreakPattern;
  /** Any CSS color behind the light. Dark colors show it best. */
  background?: string;
  /** How many streaks fit between the middle and the top edge. */
  streaks?: number;
  /** How far the streaks bend: 1 is normal, 0 is straight. Circles stay circles. */
  curve?: number;
  /** How thick the streaks are: 1 is normal. */
  thickness?: number;
  /** How long the streaks are: 1 is normal. */
  length?: number;
  /** Where a streak fades, it breaks into specks: 1 is coarse, 0 fades smoothly. */
  grain?: number;
  /** How bright the light is: 1 is normal, 0 turns it off. */
  intensity?: number;
  /** Soft haze around the streaks: 1 is normal, 0 turns it off. */
  glow?: number;
  /** The streaks move apart around the cursor and stay lit there. */
  interactive?: boolean;
  /** 1 is normal, 0 freezes the light. */
  speed?: number;
  /** Content shown on top. */
  children?: React.ReactNode;
  className?: string;
};

const shade = `
uniform vec3 backdrop;
uniform float pattern, streaks, curve, thickness, stretch, speckle, intensity, glow;

vec3 shade(vec2 px) {
  // around the cursor the streaks move apart and stay lit
  float near = touch(px, 170.0);
  vec2 p = (px + (cursor.xy - px) * 0.4 * near - 0.5 * size) / (0.5 * size.y);
  float across, along, laps = 2.4;                    // across the streaks, and along them in radians
  if (pattern < 0.5) {
    across = p.y / (1.0 + 0.63 * curve * p.x * p.x);
    along = atan(p.x * 1.5);
  } else if (pattern < 1.5) {
    across = length(p) * 0.9;
    along = atan(p.y, p.x);
    laps = 2.0;                                       // whole laps, or a seam would show
  } else {
    across = p.y + curve * (0.3 * sin(p.x * 1.5 + time * 0.12) + 0.12 * sin(p.x * 3.1 - time * 0.17 + 1.0));
    along = p.x * 0.8;
  }
  // rows are packed closer in the middle
  float row = sign(across) * log(2.0 * abs(across) + sqrt(4.0 * across * across + 1.0)) * streaks / 1.44;

  // fine specks that stay where they are while the light passes over them
  float speck = hash(floor(px / max(1.0, 0.75 * ratio)) + 0.5) - 0.5;
  float bright = 0.0, faint = 0.0, haze = 0.0;
  for (int i = -2; i <= 2; i++) {
    float id = floor(row + 0.5) + float(i);
    if (pattern > 0.5 && pattern < 1.5 && id < 0.5) continue;
    float a = hash(vec2(id, 3.0)), b = hash(vec2(id, 11.0)), c = hash(vec2(id, 23.0));
    float middle = id == 0.0 ? 0.0 : id + (a - 0.5) * 0.7;
    float wide = thickness * (id == 0.0 ? 0.13 : 0.15 + 0.12 * b + 0.018 * abs(middle));
    float d = (row - middle) / max(0.01, wide);
    float beat = 0.5 + 0.5 * sin(along * laps + time * (1.0 + 0.3 * b) + c * 6.2832 + id);
    float lobe = pow(beat, 2.6 / max(0.05, stretch));
    lobe = mix(lobe, 1.0, 0.6 * near);
    float strong = id == 0.0 ? 1.0 : smoothstep(0.25, 0.4, hash(vec2(id, 47.0)));
    float line = exp(-d * d);
    float light = line * lobe * mix(0.4, 1.5, strong);
    float width = mix(0.45, 0.07, min(1.0, speckle));
    bright = max(bright, smoothstep(0.62 - width, 0.62 + width, light + speck * speckle * 0.95 * smoothstep(0.1, 0.5, light)));
    faint += line * (0.16 + mix(1.0, 0.5, strong) * beat * beat);
    haze += exp(-abs(d) * 0.4) * beat * beat * 0.5;
  }
  vec3 light = palette(0.0) * haze * glow + palette(0.5) * faint * (0.8 + 0.5 * speck * speckle);
  light = mix(light, palette(1.0) - backdrop, bright);
  return backdrop + light * intensity;
}`;

/** Streaks of grainy light gliding along curved lines, behind whatever you put inside. */
export function LightStreak({ variant = "orchid", colors = lightStreakColors[variant], pattern = "lens", background = "#0A0A0A", streaks = 7, curve = 1, thickness = 1, length = 1, grain = 0.2, intensity = 1, glow = 1, interactive = true, speed, children, className }: LightStreakProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ backdrop: background, pattern: patterns.indexOf(pattern), streaks, curve, thickness, stretch: length, speckle: grain, intensity, glow }}
      pointer={interactive}
      speed={speed}
      background={`linear-gradient(transparent 46%, ${colors[1] ?? colors[0]}, transparent 54%) ${background}`}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
