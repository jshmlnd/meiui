"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark metal, the soft light on it, the bright light and its hottest point. */
export const brushedMetalColors = {
  steel: ["#050607", "#3B4654", "#BCC8D6", "#FFFFFF"],
  gold: ["#080603", "#7E4A0C", "#F0BC60", "#FFF6E0"],
  copper: ["#060403", "#6E3213", "#E9A66B", "#FFF3E2"],
  cobalt: ["#04060C", "#1B3FB8", "#8DBBFF", "#FFFFFF"],
  titanium: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  rose: ["#080406", "#9C2456", "#FFA3BC", "#FFF4F2"],
  aluminum: ["#EEF2F6", "#B9C7D6", "#6E8297", "#22303E"],
};
const patterns = ["wave", "sheet", "dial", "plates"] as const;
const looks = ["brushed", "fine", "worn"] as const;
const animations = ["lamp", "bend", "turn", "sweep"] as const;

export type BrushedMetalVariant = keyof typeof brushedMetalColors;
export type BrushedMetalPattern = (typeof patterns)[number];
export type BrushedMetalLook = (typeof looks)[number];
export type BrushedMetalAnimation = (typeof animations)[number];
export type BrushedMetalProps = {
  /** aluminum is the light one and needs dark text on top; all others are dark. */
  variant?: BrushedMetalVariant;
  /** Your own four CSS colors instead of a variant: the dark metal, the soft light on it, the bright light and its hottest point. */
  colors?: string[];
  /** A sheet that bends in waves, an almost flat one, one brushed outward from a point like the face of a watch, or square plates that are each brushed another way. */
  pattern?: BrushedMetalPattern;
  /** Clear brush lines, very fine ones with a sharper light, or old metal with scratches. */
  look?: BrushedMetalLook;
  /** The lamp wanders, the sheet bends slowly, the direction of the brushing turns, or the light passes from side to side. */
  animation?: BrushedMetalAnimation;
  /** Size of the bends in the metal in px, 100 or more. */
  size?: number;
  /** Direction of the brush lines, in degrees. */
  angle?: number;
  /** How strong the brush lines are, 0 to 2. */
  lines?: number;
  /** How strongly the sheet bends, 0 to 2. */
  curve?: number;
  /** Moves the metal to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the metal up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The lamp follows the cursor, so the light runs over the metal. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, angle, lines, curve, left, lift, intensity;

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

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }

// a light that rests at a and follows the cursor while it is there
vec2 follow(vec2 a) { return mix(a, place(cursor.xy), 0.85 * cursor.z); }

float bent(vec2 p) { // the shape of the sheet
  float t = motion > 0.5 && motion < 1.5 ? time * 0.22 : time * 0.05, much = pattern < 0.5 ? 1.0 : pattern < 1.5 ? 0.3 : pattern < 2.5 ? 0.12 : 0.05;
  return much * curve * (0.2 * sin(p.x * 1.9 + 0.9 * p.y + 0.7 * sin(p.y * 1.3 + t)) + 0.05 * sin(p.x * 3.7 - p.y * 1.4 + 1.0 + t * 0.8));
}

vec3 shade(vec2 px) {
  vec2 p = place(px);
  float pixel = 1.0 / (spread * ratio), e = 0.004, h = bent(p), gap = 1.0, turned = radians(angle) + (motion > 1.5 && motion < 2.5 ? time * 0.06 : 0.0), along, across;
  vec2 g = vec2(bent(p + vec2(e, 0.0)) - h, bent(p + vec2(0.0, e)) - h) / e, dir;
  if (pattern > 2.5) { // plates, each brushed in its own direction
    vec2 k = turn(0.35) * p * vec2(1.35, 1.35) + vec2(0.2, 0.35), id = floor(k), f = abs(k - id - 0.5);
    turned += 0.55 * (hash(id + 3.0) - 0.5) * 3.14;
    gap = smoothstep(0.0, 1.5 * pixel * 1.35, 0.5 - max(f.x, f.y) - 0.004);
  }
  dir = vec2(cos(turned), sin(turned));
  along = dot(p, dir); across = dot(p, vec2(-dir.y, dir.x));
  if (pattern > 1.5 && pattern < 2.5) { // brushed outward from one point, like a watch dial
    vec2 q = p - vec2(0.45, -0.3); float a = atan(q.y, q.x);
    dir = q / max(0.001, length(q)); along = length(q) * 0.7; across = (a < 0.0 ? a + 6.28318 : a) * 1.1;
  }
  vec3 n = normalize(vec3(-g, 1.0)), T = normalize(vec3(dir, dot(g, dir))), B = cross(n, T), at = vec3(p, h), v = normalize(vec3(0.0, 0.0, 3.0) - at);
  float fine = look > 0.5 && look < 1.5 ? 0.4 : 1.0;
  float hair = mix(0.5, noise(vec2(along * 1.6, across * 150.0)), exp(-100.0 * pixel)) * 0.55 + mix(0.5, noise(vec2(along * 4.0 + 9.0, across * 380.0)), exp(-260.0 * pixel)) * 0.45, l = 0.0;
  hair = 0.5 + (hair - 0.5) * lines * fine;
  for (int i = 0; i < 2; i++) {
    vec2 drift = motion < 0.5 ? 0.35 * vec2(sin(time * 0.13), cos(time * 0.1)) : motion > 2.5 ? vec2(1.6 * sin(time * 0.25), 0.0) : vec2(0.0);
    vec3 to = (i == 0 ? vec3(follow(vec2(0.5, 0.6) + drift), 0.9) : vec3(-1.5, -0.5, 0.9)) - at, H = normalize(normalize(to) + v);
    float th = dot(H, T) + (hair - 0.5) * 0.14, bh = dot(H, B), nh = dot(H, n), fall = 1.0 / (0.45 + 0.9 * dot(to, to));
    float sharp = exp(-(th * th / (0.012 * fine) + bh * bh / 0.35) / (nh * nh)), wide = exp(-(th * th / 0.16 + bh * bh / 0.8) / (nh * nh));
    l += (0.42 * wide + 0.7 * sharp) * fall * (i == 0 ? 1.25 : 0.55);
  }
  if (look > 1.5) { // scratches that lie across the brushing
    vec2 q = turn(0.9) * p; float s = noise(vec2(q.x * 1.3, q.y * 90.0)) * noise(vec2(q.x * 3.0 + 5.0, q.y * 40.0));
    l *= 0.7 + 0.5 * cloud(p * 2.0) + 1.3 * smoothstep(0.55, 0.8, s) * exp(-90.0 * pixel);
  }
  return lit(colors[0], (l * (0.55 + 0.9 * hair) + 0.02) * gap);
}`;

/** Brushed metal with light that breaks along its fine lines, behind whatever you put inside. */
export function BrushedMetal({ variant = "steel", colors = brushedMetalColors[variant], pattern = "wave", look = "brushed", animation = "lamp", size = 520, angle = 14, lines = 1, curve = 1, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: BrushedMetalProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), angle: Math.min(180, Math.max(0, angle)), lines: Math.min(2, Math.max(0, lines)), curve: Math.min(2, Math.max(0, curve)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
