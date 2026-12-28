"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark road, the light spread over it, the bright reflections and their hottest point. */
export const wetAsphaltColors = {
  night: ["#050609", "#20408F", "#8FB4FF", "#FFFFFF"],
  amber: ["#080504", "#A8430F", "#FFB067", "#FFF3E0"],
  red: ["#0A0304", "#A3182B", "#FF8F80", "#FFF1EA"],
  green: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  magenta: ["#07050A", "#B0125E", "#FF7DB4", "#FFFFFF"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
};
const patterns = ["lights", "avenue", "single", "sign"] as const;
const looks = ["damp", "soaked", "rough"] as const;
const animations = ["glide", "rain", "traffic", "flicker"] as const;

export type WetAsphaltVariant = keyof typeof wetAsphaltColors;
export type WetAsphaltPattern = (typeof patterns)[number];
export type WetAsphaltLook = (typeof looks)[number];
export type WetAsphaltAnimation = (typeof animations)[number];
export type WetAsphaltProps = {
  /** All are dark. */
  variant?: WetAsphaltVariant;
  /** Your own four CSS colors instead of a variant: the dark road, the light spread over it, the bright reflections and their hottest point. */
  colors?: string[];
  /** Three lights of different strength, a row of street lamps on both sides, a single light, or a wide sign. */
  pattern?: WetAsphaltPattern;
  /** Drier and wetter spots, a road that stands under water, or only a thin film on rough stones. */
  look?: WetAsphaltLook;
  /** The road passes slowly, rain falls and draws rings, the lights drive past, or they flicker faintly. */
  animation?: WetAsphaltAnimation;
  /** Size of the view in px, 100 or more. Larger looks closer. */
  size?: number;
  /** How far you look down, 14 to 45 degrees. */
  tilt?: number;
  /** How rough the road is, 0.2 to 2.5. Rougher spreads the lights. */
  roughness?: number;
  /** Moves the view to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the view up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** Rings spread over the wet road from the cursor and bend the reflections. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, tilt, rough, left, lift, intensity;

vec3 add(vec3 under, vec3 light, float much, bool pale) {
  much = 1.0 - exp(-max(0.0, much));
  return pale ? mix(under, light, much) : 1.0 - (1.0 - under) * (1.0 - light * much);
}

// colors one brightness: the deep color first, the bright one where there is more, white only at the hottest point
vec3 lit(vec3 c, float l) {
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  l = max(0.0, l);
  c = add(c, palette(0.333), l * 1.5 * intensity, pale);
  c = add(c, palette(0.667), l * l * 1.6 * intensity, pale);
  return add(c, palette(1.0), l * l * l * l * 1.2 * intensity, pale);
}

float cloud(vec2 p) {
  float sum = 0.0, much = 0.5;
  for (int i = 0; i < 5; i++) { sum += much * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; much *= 0.5; }
  return sum;
}

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

float one(float a, float mid, float wide) { return exp(-pow((a - mid) / wide, 2.0)); }

// the lights along the street, seen in the direction r; blur widens them
float street(vec3 r, float blur) {
  float a = r.x / max(0.05, r.z), e = r.y / max(0.05, r.z), sum = 0.0, high = smoothstep(0.0, 0.3, e) * smoothstep(1.7, 0.5, e), t = time * 0.12;
  if (motion > 1.5 && motion < 2.5) a += 0.35 * sin(time * 0.09); // the lights drive past
  if (pattern < 0.5) sum = one(a, 0.42, 0.07 + blur) + 0.55 * one(a, -0.55, 0.035 + blur) + 0.4 * one(a, 0.02, 0.02 + blur);
  else if (pattern < 1.5) for (int i = 0; i < 4; i++) { float k = float(i); sum += (one(a, 0.16 + 0.26 * k, 0.022 + 0.01 * k + blur) + one(a, -0.16 - 0.26 * k, 0.022 + 0.01 * k + blur)) * (0.3 + 0.2 * k); }
  else if (pattern < 2.5) sum = 1.1 * one(a, 0.1, 0.045 + blur);
  else { sum = smoothstep(0.42 + blur, 0.42 - blur, abs(a - 0.15)); high = one(e, 0.62, 0.05 + blur * 0.7) + 0.7 * one(e, 0.85, 0.025 + blur * 0.7); }
  if (motion > 2.5) sum *= 0.7 + 0.3 * smoothstep(0.3, 0.6, noise(vec2(time * 1.6, floor(a * 2.0))));
  return sum * high;
}

vec3 shade(vec2 px) {
  vec2 p = place(px);
  float pixel = 1.0 / (spread * ratio), lean = radians(tilt), sa = sin(lean), ca = cos(lean);
  vec3 ray = normalize(vec3(p.x, p.y * ca - 1.7 * sa, 1.7 * ca + p.y * sa));
  if (ray.y > -0.03) return colors[0];
  float away = 1.5 / -ray.y, foot = away * away * pixel * 0.5, stone = 0.0;
  vec2 at = ray.xz * away + vec2(0.0, motion < 0.5 ? time * 0.12 : 0.0), g = vec2(0.0);
  float damp = smoothstep(0.35, 0.62, cloud(at * 0.55 + vec2(4.6, 1.0)));
  if (look > 0.5) damp = look < 1.5 ? 1.0 : 0.0;
  for (int i = 0; i < 3; i++) {
    float k = i == 0 ? 16.0 : i == 1 ? 37.0 : 80.0; vec2 q = at * k + float(i) * 5.0;
    float f = exp(-k * k * foot * foot * 0.8), v = noise(q);
    stone += f * (v - 0.5) * 0.4;
    g += f * vec2(noise(q + vec2(0.2, 0.0)) - v, noise(q + vec2(0.0, 0.2)) - v) / 0.2;
  }
  float bump = mix(0.16, 0.035, damp) * rough;
  if (look > 0.5 && look < 1.5) { // standing water: long calm waves instead of stones
    bump *= 0.35; stone *= 0.2;
    vec2 w = at * 2.4; float s = time * 0.35;
    g += vec2(noise(w + s) - 0.5, noise(w + 9.0 - s) - 0.5) * 3.2;
  }
  if (motion > 0.5 && motion < 1.5) for (int i = 0; i < 3; i++) { // rings of falling rain
    vec2 q = at * 2.6 + float(i) * 3.7, id = floor(q); float when = time * 0.9 + hash(id + float(i)) * 7.0, age = when - floor(when);
    vec2 d = q - id - 0.5 - 0.25 * (vec2(hash(id + floor(when)), hash(id + 5.0 + floor(when))) - 0.5); float far = length(d), ring = (far - 0.4 * age) / 0.035;
    g += d / max(0.01, far) * ring * exp(-ring * ring) * (1.0 - age) * 9.0 * exp(-foot * foot * 900.0) * (0.3 + damp);
  }
  vec2 d = p - place(cursor.xy); d.y *= 2.2; // rings spread over the water from the cursor
  float far = length(d);
  g += vec2(d.x, -d.y) / max(0.02, far) * sin(far * 34.0 - time * 3.5) * exp(-far * far * 9.0) * cursor.z * mix(1.2, 2.6, damp) * smoothstep(0.0, 0.05, far) / (look > 0.5 && look < 1.5 ? 0.6 : 1.0);
  vec3 n = normalize(vec3(-g.x * bump, 1.0, -g.y * bump * 1.6)), soft = normalize(vec3(-g.x * bump * 0.25, 1.0, -g.y * bump * 0.25));
  float glint = street(reflect(ray, n), 0.012 + 0.45 * bump + (pattern > 2.5 ? 0.11 : 0.0)), smear = street(reflect(ray, soft), mix(0.2, 0.06, damp)), glow = street(reflect(ray, vec3(0.0, 1.0, 0.0)), 0.42);
  float l = glint * mix(0.45, 0.4, damp) + smear * mix(0.12, 0.42, damp) + glow * 0.13;
  return lit(colors[0], l * (0.8 + stone) * exp(-0.02 * away * away) * 1.15 + 0.015);
}`;

/** City lights on a wet road at night, behind whatever you put inside. */
export function WetAsphalt({ variant = "night", colors = wetAsphaltColors[variant], pattern = "lights", look = "damp", animation = "glide", size = 520, tilt = 24, roughness = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: WetAsphaltProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), tilt: Math.min(45, Math.max(14, tilt)), rough: Math.min(2.5, Math.max(0.2, roughness)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
