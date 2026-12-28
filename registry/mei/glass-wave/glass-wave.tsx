"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The ground, two colors inside the glass, and the light on its edges. */
export const glassWaveColors = {
  azure: ["#02060F", "#0B3FB8", "#27B4F5", "#EAF8FF"],
  violet: ["#07030F", "#4A1FC9", "#D24BE8", "#FBEAFF"],
  sunset: ["#0F0405", "#C4212F", "#FF9A3D", "#FFF1DC"],
  emerald: ["#010B08", "#04705A", "#4BE39B", "#E6FFF3"],
  prism: ["#05040C", "#2B3BFF", "#FF4F8B", "#FFF3E2"],
  smoke: ["#050506", "#33363D", "#8E95A3", "#FFFFFF"],
  pearl: ["#EEF1F6", "#8FA6D8", "#E3B9D6", "#FFFFFF"],
};
const patterns = ["sheets", "ribbon", "folds", "ripple"] as const;
const looks = ["clear", "iridescent", "frosted"] as const;
const animations = ["flow", "sway", "shine", "breathe"] as const;

export type GlassWaveVariant = keyof typeof glassWaveColors;
export type GlassWavePattern = (typeof patterns)[number];
export type GlassWaveLook = (typeof looks)[number];
export type GlassWaveAnimation = (typeof animations)[number];

export type GlassWaveProps = {
  variant?: GlassWaveVariant;
  /** Your own four CSS colors instead of a variant: the ground, two colors inside the glass, and the light on its edges. */
  colors?: string[];
  /** Sheets of glass behind each other, twisting ribbons, rods side by side, or rings. */
  pattern?: GlassWavePattern;
  /** Clear glass, glass with the colors of a soap bubble, or milky glass. */
  look?: GlassWaveLook;
  /** The waves travel, swing in place, stay while light runs along them, or rise and fall. */
  animation?: GlassWaveAnimation;
  /** Length of one wave in px. */
  scale?: number;
  /** How many sheets, ribbons, rods or rings, 1 to 8. */
  layers?: number;
  /** How high the waves are: 1 is normal, 0 is flat. */
  height?: number;
  /** Turns the waves, in degrees. */
  angle?: number;
  /** How much the glass bends what is behind it: 1 is normal, 0 turns it off. */
  refraction?: number;
  /** Colored edges, as light splits in thick glass: 1 is normal, 0 turns it off. */
  dispersion?: number;
  /** How bright the light is: 1 is normal, 0 turns it off. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** 1 is normal, 0 freezes the waves. */
  speed?: number;
  /** Content shown on top. */
  children?: React.ReactNode;
  className?: string;
};

const shade = `
uniform float pattern, look, motion, wavelength, layers, height, angle, refraction, split, intensity;

vec3 rainbow(float v) { return 0.5 + 0.5 * cos(6.2832 * (v + vec3(0.0, 0.33, 0.67))); }
vec3 bell(vec3 x) { return exp(-x * x); }

float travel() { return motion < 0.5 ? time * 0.32 : motion < 1.5 ? 1.5 * sin(time * 0.28) : motion < 2.5 ? time * 0.03 : time * 0.1; }
float rise() { return height * (motion > 2.5 ? 1.0 + 0.45 * sin(time * 0.6) : 1.0); }

// how high wave k is at x, then its slope. Each wave is a little further along than the one before, so they fan out and meet again
vec2 wave(float x, float k) {
  float t = travel(), s = k * 0.46;
  vec3 a = vec3(3.1, 5.3, 1.7) * x + vec3(t + s, 1.9 - 0.7 * t - 1.3 * s, 4.0 + 0.4 * t - 1.7 * s);
  vec3 tall = rise() * vec3(0.13, 0.04, 0.1);
  return vec2(dot(sin(a), tall), dot(cos(a) * vec3(3.1, 5.3, 1.7), tall));
}

// what lies behind the glass: the ground with two soft lights and a bright strip
vec3 behind(vec2 p, float strong) {
  float t = travel() * 0.3;
  float one = exp(-2.6 * dot(p - vec2(-0.45 + 0.1 * sin(t), -0.2), p - vec2(-0.45 + 0.1 * sin(t), -0.2)));
  float two = exp(-3.4 * dot(p - vec2(0.5, 0.02 + 0.1 * cos(t)), p - vec2(0.5, 0.02 + 0.1 * cos(t))));
  vec3 c = mix(colors[0], palette(0.333), 0.5 * one);
  c = mix(c, palette(0.667), 0.34 * two);
  // the strip, brightest in its middle
  float strip = p.x * 0.8 - p.y * 0.6 + 0.12 * sin(t * 1.3);
  return mix(c, mix(palette(0.667), palette(1.0), 0.45), strong * exp(-strip * strip * 55.0) * exp(-3.0 * dot(p, p)));
}
// the same through glass that splits the light
vec3 bent(vec2 p, vec2 by) {
  return vec3(behind(p + by * (1.0 - 0.2 * split), 0.55).r, behind(p + by, 0.55).g, behind(p + by * (1.0 + 0.2 * split), 0.55).b);
}

// sheets and ribbons, from the nearest to the furthest; each one moves what is seen behind it
vec3 stack(vec2 p, float dot1, bool pale) { // dot1 is the size of one pixel
  vec3 light = vec3(0.0), through = vec3(1.0);
  bool ribbon = pattern > 0.5;
  float run = time * (motion > 1.5 && motion < 2.5 ? 0.9 : 0.2);
  float soft = look > 1.5 ? 2.2 : 1.0;
  for (int i = 0; i < 8; i++) {
    float k = float(i);
    if (k >= layers) break;
    float at = layers > 1.0 ? k / (layers - 1.0) : 0.5;
    vec2 w = wave(p.x, k);
    float lean = sqrt(1.0 + w.y * w.y), d, deep, thin = 1.0;
    vec2 up = vec2(-w.y, 1.0) / lean;
    if (ribbon) {
      float turn = p.x * 2.3 + k * 0.34 + travel() * 0.8;
      float half1 = 0.2 * cos(turn);
      w = mix(wave(p.x, 0.0), w, 0.45);
      float off = p.y - w.x - (at - 0.5) * 0.12;
      d = (abs(half1) - abs(off)) / lean;                                   // from the nearest edge, inwards
      deep = off / max(0.004, abs(half1));                                  // -1 to 1 across the ribbon
      thin = 0.35 + 0.65 * abs(sin(turn));                                  // seen from the side, glass is brighter
      up *= clamp(deep, -1.0, 1.0);
    } else {
      d = ((at - 0.5) * 0.44 + w.x - p.y) / lean;
      deep = d / 0.3;
    }
    float inside = clamp(d / dot1 + 0.5, 0.0, 1.0);
    float body = ribbon ? 0.35 + 0.65 * deep * deep : exp(-max(0.0, deep) * 1.7);
    float lit = 0.5 + 0.5 * sin(p.x * 2.6 + k * 1.15 - run + 1.5 * up.x);
    lit = 0.12 + 1.1 * lit * lit * lit;

    vec3 hue = palette(mix(0.28, 0.72, clamp(0.5 + 0.55 * sin(p.x * 1.9 + k * 0.7 + 0.5) + 0.25 * up.x, 0.0, 1.0)));
    vec3 edge = palette(1.0);
    float s = d / (0.0075 * soft);
    vec3 apart = vec3(-0.55, 0.0, 0.55) * split;
    vec3 rim = bell((s - 0.35 + apart * 0.6) / max(0.7, dot1 / 0.0075)) + 0.3 * bell((s - 4.2 + apart * 1.6) / 1.3) + 0.12 * bell((s - 9.5 + apart * 3.0) / 3.0);
    if (look > 0.5 && look < 1.5) {
      vec3 film = rainbow(d * 5.5 + p.x * 0.5 + up.x * 0.45 + k * 0.13);
      hue = mix(hue, film, 0.42);
      edge = mix(edge, film * 1.3, 0.55);
    }
    // the glass itself: colored, more so near its edge
    float a = inside * body * (look > 1.5 ? 0.62 : 0.36) * thin;
    light += through * a * hue * (pale ? 1.0 : 0.35 + 0.65 * intensity * (0.45 + 0.55 * lit));
    through *= 1.0 - a;
    // light on the edge, a soft sheen below it, and a thin shadow beside it
    vec3 shine = (rim * lit * thin + 0.16 * lit * exp(-max(0.0, s) * 0.11)) * inside * min(vec3(1.0), vec3(1.0) * intensity) * (look > 1.5 ? 0.6 : 1.0);
    light += through * edge * shine * max(1.0, intensity);
    through *= 1.0 - min(vec3(1.0), shine) * (pale ? 1.0 : 0.6);
    through *= 1.0 - (1.0 - inside) * (pale ? 0.16 : 0.4) * exp(min(0.0, d) * 38.0);
    // a ribbon has edges everywhere, so it bends gently; more would tear the ones behind it apart
    p += up * refraction * (ribbon ? 0.35 * min(max(0.0, d), 0.05) : 0.055 * smoothstep(0.0, 0.05 * max(1.0, refraction), d) * body);
  }
  return light + through * behind(p, 0.12);
}

// rods and rings: one surface that rises and falls
vec3 surface(vec2 p, bool pale) {
  vec2 lean, along;
  float s, run = time * (motion > 1.5 && motion < 2.5 ? 0.9 : 0.2), many = layers * 1.1, u;
  if (pattern < 2.5) {
    vec2 w = wave(p.x, 0.0), w2 = wave(p.x * 0.6 + 2.0, 3.0);
    float squeeze = 1.0 + 0.5 * w2.x / max(0.2, height);
    u = (p.y - w.x * 1.3) * many * squeeze;
    along = normalize(vec2(-w.y * 1.3, 1.0));
    float cell = u - floor(u);
    s = cell * 2.0 - 1.0;                                                   // -1 to 1 across a rod
    lean = along * s * 1.15 / sqrt(1.08 - s * s);
  } else {
    vec2 q = p - vec2(0.55, -0.42);
    q += 0.05 * height * vec2(sin(p.y * 2.6 + travel()), sin(p.x * 2.1 - travel()));
    float r = length(q);
    u = r * many - travel() * 1.4;
    along = q / max(r, 0.001);
    s = sin(u * 6.2832);
    lean = along * s * 1.5 * rise() * smoothstep(0.0, 0.25, r);
    s *= 0.8;
  }
  float id = floor(u);
  vec3 n = normalize(vec3(-lean, 1.0));
  float side = 1.0 - n.z;                                                   // 0 seen from the front, 1 from the side
  vec3 c = bent(p, n.xy * 0.34 * refraction);
  float where = p.x * 1.6 + 0.9 * n.y + 0.4 * n.x;
  vec3 hue = palette(mix(0.28, 0.72, 0.5 + 0.5 * sin(where + 0.6)));
  vec3 edge = palette(1.0);
  if (look > 0.5 && look < 1.5) {
    vec3 film = rainbow(side * 1.5 + p.x * 0.5 + n.y * 0.3);
    hue = mix(hue, film, 0.45);
    edge = mix(edge, film * 1.3, 0.5);
  }
  c = mix(c, hue * (pale ? 1.0 : 0.3 + 0.7 * intensity), (look > 1.5 ? 0.3 : 0.1) + 0.42 * side);
  float lit = 0.5 + 0.5 * sin(p.x * 2.4 - run + (pattern < 2.5 ? id * 1.3 : 2.0 * along.x));
  lit = 0.15 + 0.95 * lit * lit;
  vec3 apart = vec3(-0.05, 0.0, 0.05) * split;
  float sharp = look > 1.5 ? 0.3 : 0.075;
  vec3 key = bell((n.y - 0.52 + apart) / sharp) * smoothstep(0.9, 0.3, abs(n.x)), low = bell((n.y + 0.74 + apart) / (sharp * 1.3));
  c += edge * (key * 0.62 + low * 0.2) * lit * intensity * (look > 1.5 ? 0.45 : 1.0);
  if (pattern < 2.5) c *= 1.0 - (pale ? 0.22 : 0.6) * smoothstep(0.8, 1.0, abs(s)); // the seam between two rods
  return c;
}

vec3 shade(vec2 px) {
  float unit = wavelength * ratio;
  vec2 p = (px - 0.5 * size) / unit;
  p = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p;
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  vec3 c = pattern < 1.5 ? stack(p, 1.0 / unit, pale) : surface(p, pale);
  if (look > 1.5) c += (hash(px + 7.0) - 0.5) * 0.045;
  return c;
}`;

/** Waves of see-through glass that bend the light behind them, behind whatever you put inside. */
export function GlassWave({ variant = "azure", colors = glassWaveColors[variant], pattern = "sheets", look = "clear", animation = "flow", scale = 640, layers = 5, height = 1, angle = 12, refraction = 1, dispersion = 1, intensity = 1, grain = 0, speed, children, className }: GlassWaveProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), wavelength: Math.max(50, scale), layers: Math.min(8, Math.max(1, Math.round(layers))), height, angle: (angle * Math.PI) / 180, refraction, split: dispersion, intensity, grain }}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
