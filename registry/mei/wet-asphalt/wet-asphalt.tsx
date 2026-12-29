"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";
import { asphalt } from "@/registry/mei/wet-asphalt/asphalt";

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

// one lamp: a narrow bright core in a wide soft glow
float one(float a, float mid, float wide) { float d = abs(a - mid) / wide; return 0.78 * exp(-d * d) + 0.22 * exp(-d * 0.45); }

// the lights along the street, seen in the direction r; blur widens them
float street(vec3 r, float blur) {
  // on a narrow screen the lights stand closer together
  float a = r.x / max(0.05, r.z), e = r.y / max(0.05, r.z), sum = 0.0, near = clamp(size.x / (1.6 * spread * ratio), 0.35, 1.0), high = smoothstep(0.08, 0.42, e) * smoothstep(1.9, 0.5, e), thin = 1.0 / (1.0 + 2.2 * blur);
  if (motion > 1.5 && motion < 2.5) a += 0.35 * sin(time * 0.09); // the lights drive past
  if (pattern < 0.5) sum = one(a, 0.34 * near, 0.024 + blur) + 0.45 * one(a, -0.62 * near, 0.016 + blur) + 0.28 * one(a, -0.2 * near, 0.008 + blur);
  else if (pattern < 1.5) for (int i = 0; i < 4; i++) { float k = float(i); sum += (one(a, (0.12 + 0.24 * k) * near, 0.007 + 0.006 * k + blur) + one(a, (-0.12 - 0.24 * k) * near, 0.007 + 0.006 * k + blur)) * (0.3 + 0.2 * k) * (0.45 + 0.55 * near); }
  else if (pattern < 2.5) sum = 1.15 * one(a, 0.1, 0.03 + blur);
  else { sum = smoothstep(0.46 + blur, 0.46 - blur, abs(a - 0.15)); high = one(e, 0.62, 0.05 + blur * 0.7) + 0.7 * one(e, 0.85, 0.025 + blur * 0.7); }
  if (motion > 2.5) sum *= 0.7 + 0.3 * smoothstep(0.3, 0.6, noise(vec2(time * 1.6, floor(a * 2.0))));
  return sum * high * thin;
}

vec3 shade(vec2 px) {
  vec2 p = place(px);
  float pixel = 1.0 / (spread * ratio), lean = radians(tilt), sa = sin(lean), ca = cos(lean);
  vec3 ray = normalize(vec3(p.x, p.y * ca - 1.7 * sa, 1.7 * ca + p.y * sa));
  if (ray.y > -0.03) return colors[0];
  float away = 1.5 / -ray.y, foot = away * away * pixel * (ratio > 1.5 ? 0.95 : 0.5); // sharp screens are drawn with fewer samples, so they get softer edges
  vec2 at = ray.xz * away + vec2(0.0, motion < 0.5 ? time * 0.12 : 0.0);

  // a photographed road: how every stone leans, and how bright it is; none of it where a stone is smaller than a pixel
  float seen = exp(-pow(34.0 * foot, 2.0));
  vec3 photo = texture2D(picture, at * 0.62, ratio > 1.5 ? 1.0 : 0.0).rgb; // a softer copy on sharp screens
  vec2 stone = photo.r > 0.0 ? photo.rg * 2.0 - 1.0 : vec2(0.0); // flat until the photo is there
  float top = photo.b;

  // water stands where the road is low, and the highest stones stick out of it at the shore
  float ground = cloud(at * 0.5 + vec2(4.6, 1.0)), level = look < 0.5 ? 0.555 : look < 1.5 ? 0.2 : 2.0;
  float shore = ground - 0.11 * (top - 0.46) * seen - level, wide = 0.012 + 3.0 * foot;
  float wet = look > 0.5 && look < 1.5 ? smoothstep(-wide, wide, shore + 0.04) : smoothstep(-wide, wide, shore);

  float s = time * 0.3;
  vec2 w = at * 1.7, g = (vec2(noise(w + s) - 0.5, noise(w + 9.0 - s) - 0.5) + 0.6 * vec2(noise(at * 6.0 - s * 2.0) - 0.5, noise(at * 6.0 + 7.0 + s * 2.0) - 0.5) * exp(-foot * 30.0)) * 0.055;
  if (motion > 0.5 && motion < 1.5) for (int i = 0; i < 3; i++) { // rings of falling rain
    vec2 r = at * 2.6 + float(i) * 3.7, cell = floor(r); float when = time * 0.9 + hash(cell + float(i)) * 7.0, age = when - floor(when);
    vec2 d = r - cell - 0.5 - 0.25 * (vec2(hash(cell + floor(when)), hash(cell + 5.0 + floor(when))) - 0.5); float far = length(d), ring = (far - 0.4 * age) / 0.035;
    g += d / max(0.01, far) * ring * exp(-ring * ring) * (1.0 - age) * 0.3 * exp(-foot * foot * 900.0);
  }

  // water is a mirror; every stone is a small rounded one that catches a light only if it leans the right way
  vec3 flat1 = vec3(0.0, 1.0, 0.0), water = normalize(vec3(-g.x * rough, 1.0, -g.y * rough));
  vec2 lean1 = -stone * 0.5 * rough + g * 0.6 * (1.0 - seen);
  vec3 rock = normalize(vec3(lean1.x, 1.0, lean1.y));
  float glow = street(reflect(ray, flat1), 0.4), mirror = street(reflect(ray, water), 0.004 + 0.012 * rough + 0.3 * foot);
  float glint = street(reflect(ray, rock), (pattern > 2.5 ? 0.2 : 0.1) + 0.10 * rough * (1.0 - seen) + 2.5 * foot);
  float dry = glint * mix(0.5, 2.6 * top * top, seen) + glow * mix(0.16, 0.5 * top * top, seen);
  dry *= mix(0.22, 1.0, smoothstep(1.1, 3.4, away)); // the stones at your feet are farthest from the lamps
  float bed = exp(-max(0.0, shore) * 22.0) * seen * top * top; // the stones show through where the water is shallow
  float l = mix(dry, mirror * (1.02 - 0.35 * bed) + glow * (0.13 + 0.5 * bed), wet);
  return lit(colors[0], l * exp(-0.012 * away * away) + 0.012);
}`;

/** City lights on a wet road at night, behind whatever you put inside. */
export function WetAsphalt({ variant = "night", colors = wetAsphaltColors[variant], pattern = "lights", look = "damp", animation = "glide", size = 520, tilt = 24, roughness = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, speed, children, className }: WetAsphaltProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), tilt: Math.min(45, Math.max(14, tilt)), rough: Math.min(2.5, Math.max(0.2, roughness)), left: offsetX, lift: offsetY, intensity, grain }}
      picture={asphalt}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
