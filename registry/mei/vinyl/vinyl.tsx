"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark around the record, then the light on it from deep to bright. */
export const vinylColors = {
  amber: ["#070504", "#A33A0B", "#FF9A3D", "#FFF3DC"],
  cobalt: ["#03060F", "#0F3FC2", "#4FA8FF", "#EEF8FF"],
  crimson: ["#0A0305", "#A5102F", "#FF5C6C", "#FFECE6"],
  jade: ["#030A08", "#08705A", "#4FE3AE", "#F0FFF6"],
  violet: ["#07040F", "#5326C9", "#D77BFF", "#FBEFFF"],
  chrome: ["#050607", "#3F4754", "#AEB9C9", "#FFFFFF"],
  ivory: ["#F3EFE8", "#B9A58C", "#E8B06A", "#FFFFFF"],
};
const patterns = ["record", "disc", "spun", "wave"] as const;
const looks = ["gloss", "satin", "ink"] as const;
const animations = ["spin", "orbit", "sway", "pulse"] as const;

export type VinylVariant = keyof typeof vinylColors;
export type VinylPattern = (typeof patterns)[number];
export type VinylLook = (typeof looks)[number];
export type VinylAnimation = (typeof animations)[number];
export type VinylProps = {
  /** ivory is the light one and needs dark text on top; all others are dark. */
  variant?: VinylVariant;
  /** Your own four CSS colors instead of a variant: the dark around it, then the light on it from deep to bright. */
  colors?: string[];
  /** A record with songs and a label, a compact disc that splits the light, a plate of brushed metal, or grooves that run in waves. */
  pattern?: VinylPattern;
  /** Sharp light, wide and soft light, or almost black with a thin line of light. */
  look?: VinylLook;
  /** It turns, the lamp circles above it, the lamp swings to and fro, or waves of light run outward. */
  animation?: VinylAnimation;
  /** Radius in px, 40 or more. */
  radius?: number;
  /** How far you look down on it, in degrees: 15 is almost from the side, 90 from straight above. */
  tilt?: number;
  /** Which side the lamp is on, in degrees: 0 is right, 90 is behind the record, 180 is left. */
  light?: number;
  /** How fine the grooves are. */
  grooves?: number;
  /** Moves it to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves it up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The lamp goes round to the side of the record the cursor is on. */
  interactive?: boolean;
  /** 0 freezes the record. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, radius, left, lift, tilt, light, grooves, intensity;

vec3 add(vec3 under, vec3 light, float much, bool pale) {
  much = 1.0 - exp(-max(0.0, much));
  return pale ? mix(under, light, much) : 1.0 - (1.0 - under) * (1.0 - light * much);
}
float line(float x) { float i = floor(x), f = x - i; return mix(hash(vec2(i, 3.7)), hash(vec2(i + 1.0, 3.7)), f * f * (3.0 - 2.0 * f)); }
float band(float at, float half1, float soft) { return smoothstep(half1 + soft, half1 - soft, abs(at)); }

vec3 shade(vec2 px) {
  float unit = radius * ratio;
  bool pale = dot(colors[0], vec3(0.333)) > 0.5, record = pattern < 0.5, cd = pattern > 0.5 && pattern < 1.5, spun = pattern > 1.5 && pattern < 2.5, waves = pattern > 2.5;
  vec2 s = (px - 0.5 * size - vec2(left, lift) * ratio) / unit;
  // a ray from the eye to the record, which lies flat
  float a = radians(tilt);
  vec3 eye = vec3(0.0, sin(a), -cos(a)) * 3.2;
  vec3 ray = normalize(-eye + vec3(1.0, 0.0, 0.0) * s.x + vec3(0.0, cos(a), sin(a)) * s.y);
  vec3 c = colors[0];
  if (ray.y > -0.001) return c;
  float far = -eye.y / ray.y;
  vec3 at = eye + ray * far;
  float r = length(at.xz), pixel = far / 3.2 / unit / max(0.12, mix(1.0, -ray.y, abs(at.z) / max(r, 0.001)));
  if (r > 1.0 + pixel) return c;
  vec2 dir = at.xz / max(r, 0.0001);
  vec3 deep = palette(0.333), bright = palette(0.667), white = palette(1.0);
  float angle = atan(dir.y, dir.x) + time * (motion < 0.5 ? 0.6 : 0.06);

  float round1 = radians(light);
  if (motion > 0.5 && motion < 1.5) round1 += (time - 8.0) * 0.22;
  if (motion > 1.5 && motion < 2.5) round1 += 0.55 * sin(time * 0.4);
  vec2 lamp = 1.37 * vec2(cos(round1), sin(round1));
  if (cursor.z > 0.0) {
    // it goes round to the side of the record the cursor is on
    vec2 h = (cursor.xy - 0.5 * size - vec2(left, lift) * ratio) / unit;
    vec3 aim = -eye + vec3(1.0, 0.0, 0.0) * h.x + vec3(0.0, cos(a), sin(a)) * h.y;
    vec2 on = eye.xz - aim.xz * eye.y / min(aim.y, -0.05);
    lamp = mix(lamp, 1.37 * on / max(length(on), 0.0001), cursor.z * smoothstep(0.05, 0.4, length(on)));
  }
  vec3 to = vec3(lamp.x, 0.85, lamp.y) - at;
  float away = length(to), fall = 1.6 / (0.3 + away * away * away * 0.55);
  if (motion > 0.5 && motion < 1.5) fall = 0.4 + 0.65 * fall; // or it would go dark while the lamp is on the far side
  to /= away;

  // the light shows where a groove lies across it; the record is never quite flat, so that place sways as it turns
  float off = dot(normalize(to - ray), vec3(-dir.y, 0.0, dir.x)) + 0.025 * sin(angle * 2.0 + r * 3.0) + 0.015 * sin(angle * 3.0 - r * 5.0 + 1.0);
  float cut = r;
  if (waves) {
    // the light lands wherever the wave turns toward it
    float turns = angle * 9.0 + r * 7.0, much = smoothstep(0.02, 0.5, r);
    cut += 0.022 * much * sin(turns);
    off += 0.19 * much * cos(turns);
  }
  // each groove has its own roughness
  float many = grooves * (spun ? 420.0 : 260.0), see = clamp(1.0 / (pixel * many) - 0.4, 0.0, 1.0);
  float rough = 0.5 * (line(cut * many) - 0.5) * see + 0.8 * (line(cut * 37.0 * grooves) - 0.5) * (cd ? 0.12 : spun ? 0.5 : 0.8) * clamp(1.0 / (pixel * 37.0 * grooves) - 0.4, 0.0, 1.0);

  // which parts are cut
  float inner = record ? 0.36 : cd ? 0.24 : 0.0, cutHere = smoothstep(inner, inner + pixel + 0.004, r) * smoothstep(0.985, 0.98 - pixel, r), gaps = 0.0;
  if (record) for (int i = 0; i < 5; i++) gaps = max(gaps, band(r - 0.47 - float(i) * 0.105 - 0.02 * sin(float(i) * 9.0), 0.004, 0.0025 + pixel));

  float power = intensity;
  if (motion > 2.5) power *= 0.6 + 0.9 * pow(0.5 + 0.5 * sin(r * 13.0 - time * 1.6), 2.0);
  vec3 spread = vec3(0.018, 0.06, 0.17) * (1.0 + 0.9 * rough);
  if (look > 0.5 && look < 1.5) spread *= vec3(3.4, 2.4, 1.5);
  if (look > 1.5) spread *= vec3(0.6, 0.45, 0.4);
  vec3 lit = exp(-abs(off) / spread);
  lit.z += 0.05 * exp(-abs(off) / 0.5) * (look > 1.5 ? 0.3 : 1.0);
  lit *= fall * (1.0 + rough * 0.9) * mix(1.0, 0.25, gaps) * mix(0.06, 1.0, cutHere) * power;
  if (look > 0.5 && look < 1.5) lit *= vec3(0.35, 0.55, 0.7);

  vec3 body = mix(c, deep, pale ? 0.3 : 0.012);
  if (cd) {
    // light split into its colors: bands on both sides of the white line
    float wide = exp(-abs(off) / (look > 1.5 ? 0.1 : look > 0.5 ? 0.26 : 0.19)) * fall * cutHere * power, turn1 = abs(off) * 30.0 - r * 3.0;
    body = add(body, deep, wide * 1.7 * pow(0.5 + 0.5 * cos(turn1), 1.5) + lit.z * 0.25, pale);
    body = add(body, bright, wide * 1.5 * pow(0.5 + 0.5 * cos(turn1 - 0.9), 4.0) + lit.y * 0.5, pale);
    body = add(body, white, wide * 0.35 * pow(0.5 + 0.5 * cos(turn1 - 1.1), 14.0) + lit.x * 0.9, pale);
  } else {
    body = add(body, deep, lit.z * 1.1, pale);
    body = add(body, bright, lit.y, pale);
    body = add(body, white, lit.x * 0.8, pale);
  }
  if (record) {
    // the label: matte paper with two printed arcs, so you can see it turn
    float label = 1.0 - smoothstep(0.33, 0.33 + pixel * 2.0, r);
    float ink1 = band(r - 0.3, 0.0012, 0.001 + pixel) * (0.55 + 0.45 * cos(angle)) + band(r - 0.13, 0.0012, 0.001 + pixel) * (0.5 - 0.5 * cos(angle));
    float soft = max(0.0, to.y) * fall * power;
    body = mix(body, add(add(mix(c, deep, pale ? 0.45 : 0.1), deep, soft * 0.6, pale), bright, ink1 * (0.1 + soft * 0.9), pale), label);
  }
  // the outer edge catches the light on the side of the lamp
  float facing = pow(max(0.0, dot(dir, lamp) / max(length(lamp), 0.0001)), 3.0);
  body = add(body, bright, band(r - 0.99, 0.003, 0.004 + pixel) * (lit.y + (look > 1.5 ? 0.8 : 0.4) * facing) * fall * power, pale);
  if (cd) {
    body = add(body, bright, (band(r - 0.235, 0.003, 0.002 + pixel) + 0.6 * band(r - 0.15, 0.002, 0.002 + pixel)) * (0.15 + 0.8 * exp(-abs(off) / 0.2)) * fall * power, pale);
    body = mix(body, c, 1.0 - smoothstep(0.085, 0.085 + pixel * 2.0, r));
  }
  if (record) body = mix(body, c, 1.0 - smoothstep(0.016, 0.016 + pixel * 2.0, r));
  return mix(c, body, smoothstep(1.0 + pixel, 1.0 - pixel, r));
}`;

/** A record in the dark with one lamp shining across its grooves, behind whatever you put inside. */
export function Vinyl({ variant = "amber", colors = vinylColors[variant], pattern = "record", look = "gloss", animation = "spin", radius = 620, tilt = 52, light = 123, grooves = 1, offsetX = 220, offsetY = -120, intensity = 1, grain = 0.2, interactive = true, speed, children, className }: VinylProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), radius: Math.max(40, radius), tilt: Math.min(90, Math.max(15, tilt)), light, grooves: Math.max(0.1, grooves), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
