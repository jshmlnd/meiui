"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark crust, the deep glow, the magma and the hottest point. */
export const magmaColors = {
  lava: ["#070405", "#B32A08", "#FF9A32", "#FFF1C4"],
  blue: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  green: ["#030806", "#0B6B50", "#86EBC0", "#FFFFFF"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  magenta: ["#07050A", "#B0125E", "#FF7DB4", "#FFFFFF"],
  gold: ["#080603", "#7E4A0C", "#F0BC60", "#FFF6E0"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
};
const patterns = ["plates", "shards", "rivers", "veins"] as const;
const looks = ["crust", "molten", "cooled"] as const;
const animations = ["drift", "pulse", "stir", "flicker"] as const;

export type MagmaVariant = keyof typeof magmaColors;
export type MagmaPattern = (typeof patterns)[number];
export type MagmaLook = (typeof looks)[number];
export type MagmaAnimation = (typeof animations)[number];
export type MagmaProps = {
  /** All are dark. */
  variant?: MagmaVariant;
  /** Your own four CSS colors instead of a variant: the dark crust, the deep glow, the magma and the hottest point. */
  colors?: string[];
  /** Large plates, many small ones, winding rivers, or large plates with fine veins in them. */
  pattern?: MagmaPattern;
  /** Dark crust with clear cracks, plates that still glow, or old crust where only parts of the cracks burn. */
  look?: MagmaLook;
  /** The crust drifts toward you, the glow swells and fades, the plates move against each other, or the heat flickers through the cracks. */
  animation?: MagmaAnimation;
  /** Size of the view in px, 100 or more. Larger looks closer. */
  size?: number;
  /** How wide the cracks are, 0.3 to 2.5. */
  cracks?: number;
  /** How far you look down, 26 to 80 degrees. 80 is almost straight from above. */
  tilt?: number;
  /** Moves the view to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the view up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The magma gets hotter under the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, width, tilt, left, lift, intensity;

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

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

float cloud(vec2 p) {
  float sum = 0.0, much = 0.5;
  for (int i = 0; i < 5; i++) { sum += much * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; much *= 0.5; }
  return sum;
}

// how far it is to the edge of the cell p lies in, and which cell that is
vec3 cells(vec2 p) {
  vec2 i = floor(p), f = p - i, to = vec2(0.0), own = vec2(0.0); float best = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), r = g + 0.1 + 0.8 * vec2(hash(i + g), hash(i + g + 17.3)) - f; float d = dot(r, r);
    if (d < best) { best = d; to = r; own = g; }
  }
  best = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = own + vec2(x, y), r = g + 0.1 + 0.8 * vec2(hash(i + g), hash(i + g + 17.3)) - f;
    if (dot(r - to, r - to) > 0.0001) best = min(best, dot(0.5 * (r + to), normalize(r - to)));
  }
  return vec3(best, i + own);
}

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

vec3 shade(vec2 px) {
  vec2 p = place(px); vec3 ray = normalize(vec3(p.x, p.y, 1.3)); ray.yz = turn(radians(tilt)) * ray.yz;
  float t = 1.0 / max(0.05, -ray.y), foot = t * t / (spread * ratio); vec2 g = ray.xz * t, at = g;
  vec3 hand = normalize(vec3(place(cursor.xy), 1.3)); hand.yz = turn(radians(tilt)) * hand.yz;
  vec2 near = g - hand.xz / max(0.05, -hand.y), to = at - vec2(0.7, 1.3 / tan(radians(max(20.0, tilt))) * 0.95);
  if (motion < 0.5) g.y += time * 0.03;
  vec2 stir = motion > 1.5 && motion < 2.5 ? 0.5 * vec2(sin(time * 0.07 + g.y), cos(time * 0.09 + g.x)) : vec2(0.0);
  vec2 q = g * 1.5 + stir + 0.55 * vec2(noise(g * 2.3), noise(g * 2.3 + 7.0)) + 0.16 * vec2(noise(g * 9.0), noise(g * 9.0 + 5.0));
  float w = (0.018 + 0.05 * noise(g * 1.7 + 4.0)) * width, edge, rock = cloud(g * 7.0), bump = cloud(g * 7.0 + vec2(0.0, 0.05)) - rock;
  if (pattern > 1.5 && pattern < 2.5) { vec2 k = g * 1.1 + stir + 0.8 * vec2(cloud(g * 1.3), cloud(g * 1.3 + 4.0)); edge = min(abs(noise(k) - 0.5), 0.02 + abs(noise(k * 2.3 + 9.0) - 0.5)) * 0.7; w *= 1.2; } // rivers instead of plates
  else {
    edge = cells(q * (pattern < 0.5 ? 1.0 : pattern < 1.5 ? 2.1 : 0.8)).x * (pattern > 0.5 && pattern < 1.5 ? 0.6 : 1.0);
    if (pattern > 2.5) edge = min(edge, 0.03 + cells(q * 2.9 + 3.0).x * 0.55);
  }
  float hot = 1.0 / (0.5 + 1.9 * dot(to, to)) * (0.55 + 0.8 * noise(g * 1.3 + time * 0.06)) + cursor.z * 0.7 * exp(-dot(near, near) * 5.0);
  if (motion > 0.5 && motion < 1.5) hot *= 0.75 + 0.4 * sin(time * 0.5);
  if (motion > 2.5) hot *= 0.6 + 0.7 * noise(g * 2.0 + vec2(time * 0.9, 0.0));
  float skin = smoothstep(w + foot * 2.0, w * 0.2, edge) * (0.55 + 0.75 * cloud(g * 6.0 - time * 0.05)), glow = exp(-edge / (0.09 * width)) * 0.35, crust = 0.05 * (0.5 + 6.0 * bump) + 0.06;
  if (look > 0.5 && look < 1.5) { skin += 0.5 * smoothstep(0.35, 0.75, rock) * exp(-edge / 0.3); glow *= 1.6; } // still soft: the plates glow too
  if (look > 1.5) { skin *= 0.12 + 0.88 * smoothstep(0.42, 0.62, noise(g * 4.0)); glow *= 0.45; crust *= 1.7; }
  return lit(colors[0], hot * (skin * 1.05 + glow * (0.35 + 1.2 * rock) + crust) * exp(-0.12 * t));
}`;

/** Dark crust with glowing magma between the plates, behind whatever you put inside. */
export function Magma({ variant = "lava", colors = magmaColors[variant], pattern = "plates", look = "crust", animation = "drift", size = 620, cracks = 1, tilt = 38, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: MagmaProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), width: Math.min(2.5, Math.max(0.3, cracks)), tilt: Math.min(80, Math.max(26, tilt)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
