"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The background, the dark tone, the middle one and the bright one. */
export const asciiTreeColors = {
  cherry: ["#0A0608", "#8A4058", "#FF9DBB", "#FFF3F5"],
  spring: ["#050A06", "#4A6B38", "#9EDB6A", "#F8FFE8"],
  autumn: ["#0A0604", "#8A4A26", "#FF8A3C", "#FFEFC9"],
  jacaranda: ["#07060C", "#5A4A8C", "#B49CFF", "#F8F4FF"],
  frost: ["#05080B", "#3F627C", "#9FD0EC", "#FAFEFF"],
  mono: ["#070708", "#4A4C53", "#A9ACB4", "#FFFFFF"],
  paper: ["#F8F5F3", "#E3AFBC", "#B4536F", "#3A2028"],
  plum: ["#050608", "#71006B", "#B80075", "#FF0E76"],
};
/** The characters of each look, from faint to heavy. */
export const asciiTreeCharacters = { letters: " .,:;-~=+*xoXO#%&@", code: "01", blocks: " ░▒▓█" };
const patterns = ["blossom", "willow", "bonsai", "pine"] as const;
const animations = ["breeze", "gust", "shed", "seasons"] as const;

export type AsciiTreeVariant = keyof typeof asciiTreeColors;
export type AsciiTreePattern = (typeof patterns)[number];
export type AsciiTreeLook = keyof typeof asciiTreeCharacters;
export type AsciiTreeAnimation = (typeof animations)[number];
export type AsciiTreeProps = {
  /** paper is the light one and needs dark text on top; all others are dark. */
  variant?: AsciiTreeVariant;
  /** Your own four CSS colors instead of a variant: the background, the dark tone, the middle one and the bright one. */
  colors?: string[];
  /** A tree in full bloom, a willow with strands that hang down, a bonsai with a thick bent trunk, or a pine in the snow. */
  pattern?: AsciiTreePattern;
  /** Letters and signs from faint to heavy, a stream of zeros and ones, or shaded blocks. */
  look?: AsciiTreeLook;
  /** It sways a little, a strong wind bends it and blows petals past, many more petals fall, or it blooms and turns bare again. */
  animation?: AsciiTreeAnimation;
  /** Your own characters from faint to heavy, instead of those of the look. */
  characters?: string;
  /** Size of the picture in px, 100 or more. The tree is about one and a half times as tall. */
  size?: number;
  /** How full the crown is, 0 to 1.6; 0 leaves it bare. */
  leaves?: number;
  /** How many petals are in the air, 0 to 2. */
  petals?: number;
  /** Width of one character in px, 3 or more. */
  cellSize?: number;
  /** Moves the tree to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the tree up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright it is, and so how heavy the characters are. */
  intensity?: number;
  /** Soft light behind the characters: 1 is normal, 0 turns it off. */
  glow?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The branches bend away from the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const STROKES = "-/|\\"; // drawn after the characters

const shade = `uniform float pattern, look, motion, spread, left, lift, intensity, glow, tones, leaves, petals;

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float fbm(vec2 p) { return 0.5 * noise(p) + 0.27 * noise(p * 2.03 + 7.1) + 0.15 * noise(p * 4.1 + 3.7) + 0.08 * noise(p * 8.3 + 1.3); }
vec3 scene(vec2 px) {
  bool pale = dot(colors[0], vec3(0.333)) > 0.5, willow = pattern > 0.5 && pattern < 1.5, bonsai = pattern > 1.5 && pattern < 2.5, pine = pattern > 2.5;
  vec2 p = place(px), w = p - place(cursor.xy);
  float gust = motion > 0.5 && motion < 1.5 ? 0.05 + 0.05 * sin(time * 0.9) + 0.02 * sin(time * 2.3) : 0.02 * sin(time * 0.6), high = p.y + 0.80;
  vec2 q = p + vec2(0.02, 0.80);
  q.x -= gust * high * high * 0.6 + 0.10 * cursor.z * exp(-dot(w, w) * 7.0) * sign(w.x); // the cursor blows it aside
  float scale = 1.0, wood = 1e3, tip = 1e3, l = 0.0, hue = 0.0, side = 0.0, grown = motion > 2.5 ? 0.5 - 0.5 * cos(time * 0.35 + 0.4) : 1.0, pick = 0.0;
  if (pine) {
    float up = q.y / 1.5, tier = fract(up * 7.0), r = 0.52 * (1.0 - up) * (0.45 + 0.55 * (1.0 - tier)) + 0.02 * (noise(q * 24.0) - 0.5);
    wood = max(abs(q.x) - 0.045 * (1.0 - up), max(-q.y, q.y - 0.3)); side = q.x / 0.05;
    tip = up > 0.10 && up < 1.0 ? abs(q.x) - r : 1.0;
    tip += 0.03;
  } else if (length((p - vec2(0.0, 0.05)) * vec2(0.8, 1.0)) < 1.0) for (int i = 0; i < 9; i++) {
    float n = float(i), len = bonsai ? (i < 1 ? 0.34 : 0.36) : 0.42, wide = (bonsai ? 0.085 : 0.056) * pow(0.94, n) - 0.0012 * n, y = clamp(q.y, 0.0, len), d = length(vec2(q.x + 0.02 * sin(q.y * 14.0 + n), q.y - y)) - wide * (1.0 - 0.32 * y / len);
    if (d / scale < wood) { wood = d / scale; side = q.x / wide; pick = i < 1 ? 3.0 : 0.0; }
    q.y -= len;
    if (i > (bonsai ? 2 : 3)) tip = min(tip, (length(q * (bonsai ? vec2(0.7, 1.3) : vec2(1.0))) - 0.30) / scale);
    q = turn((bonsai ? 0.42 : 0.16) * sin(n * 2.4 + 1.0) + 0.8 * gust * (0.3 + n * 0.12) + 0.012 * sin(time * 1.3 + p.x * 3.0)) * q;
    q.x = abs(q.x);
    q = turn((bonsai ? 0.66 : 0.50) + 0.05 * sin(n * 1.7)) * q;
    q *= 1.36; scale *= 1.36;
  }
  vec2 g = p * 7.0 + vec2(-gust * 6.0, 0.1 * sin(time * 0.3));
  if (pine) g = p * vec2(16.0, 9.0);
  bool near = tip < 0.2; // elsewhere no leaf can be
  float puff = near ? fbm(g) : 0.0, lit = near ? fbm(g + vec2(-0.35, 0.45)) : 0.0, much = leaves * grown, bloom = clamp(0.40 + 2.7 * (puff - lit) + 0.45 * (p.y - 0.1) - 0.25 * p.x, 0.06, 1.0);
  float crown = smoothstep(0.05, -0.05, tip - 0.16 * (puff - 0.42) + 0.12 * (1.0 - much)) * smoothstep(0.0, 0.25, much);
  if (wood < 0.0) { l = 0.34 + 0.45 * max(0.0, 0.4 - 0.6 * side) + 0.12 * noise(p * vec2(60.0, 14.0)); if (pale) l = 1.05 - 0.6 * l; hue = pale ? 1.0 : 0.16; } else pick = 0.0;
  if (willow && abs(p.x) < 1.0 && p.y < 0.5) { // long strands that hang from the crown
    float x = p.x - gust * 1.6 * max(0.0, 0.5 - p.y), arch = 0.50 - 0.55 * x * x, id = floor(x * 34.0), end = arch - (0.45 + 0.75 * hash(vec2(id, 2.0))) * min(1.0, much) - 0.1, hang = noise(vec2(x * 34.0, p.y * 9.0 + hash(vec2(id, 1.0)) * 9.0));
    crown = max(crown, step(abs(x), 0.95) * step(p.y, arch) * step(end, p.y) * step(0.62, hash(vec2(id, 7.0)) * (0.5 + hang)));
    bloom = p.y < arch - 0.05 ? clamp(0.10 + 0.75 * hang * hash(vec2(id, 5.0)) + 0.35 * (p.y - end) * (p.y - end) - 0.25 * p.x, 0.06, 1.0) : 0.85 * bloom;
    if (crown > 0.5 && p.y < arch - 0.08) pick = 3.0;
  }
  if (pine) bloom = clamp(0.16 + 1.1 * puff * (1.0 - fract(q.y / 1.5 * 7.0) * 0.7) - 0.7 * p.x, 0.06, 1.0);
  if (crown > 0.01 && crown * (0.4 + noise(p * 26.0)) > 0.45) { l = pale ? 0.22 + 0.7 * (1.0 - bloom) : bloom; hue = pale ? l * 0.7 : 0.35 + 0.65 * bloom; if (!willow) pick = 0.0; }
  float fall = petals * (motion > 1.5 && motion < 2.5 ? 2.2 : 1.0) * (motion > 2.5 ? 0.3 + 1.6 * grown * (1.0 - grown) * 2.0 : 1.0), rush = motion > 0.5 && motion < 1.5 ? time * 1.6 : 0.0;
  for (int i = 0; i < 3; i++) { // petals, needles or snow in the air
    float n = float(i);
    vec2 a = vec2(p.x * (5.0 + n) + 0.6 * sin(p.y * 2.0 + time * 0.5 + n) - rush, p.y * 2.2 + time * (0.32 + 0.08 * n) + n * 3.0), c = floor(a), e = a - c - 0.5;
    if (hash(c + n * 9.0) < 0.26 * fall && length((e - 0.3 * (hash(c + 2.0) - 0.5)) * vec2(0.55, 1.2)) < 0.055 && high > 0.0) { l = max(l, 0.7 - 0.1 * n); hue = 0.6; pick = 0.0; }
  }
  if (high < 0.0) { l = max(0.0, 0.42 * noise(vec2(p.x * 16.0, high * 60.0))) * exp(-p.x * p.x * 2.0) * exp(high * 9.0); hue = 0.4; pick = 0.0; }
  return vec3(l, hue, pick);
}

vec3 inkOf(float hue) { return palette(0.333 + 0.667 * hue); } // the first color is the background
// Turns a scene into characters. scene() gives the light, the color, and 0 or the number of a character of its own.
// It is asked at three cells around the pixel: the own one picks the character, all three, blurred, make the glow behind it.
vec3 shade(vec2 px) {
  vec2 at = px / glyphSize, cell = floor(at), base = floor(at - 0.5), f = at - 0.5 - base;
  vec3 mine = vec3(0.0);
  float shine = 0.0, hue = 0.0;
  for (int i = 0; i < 3; i++) {
    vec2 o = i < 1 ? vec2(0.0) : i > 1 ? vec2(1.0) : f.x > f.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0), off = abs(base + o - cell);
    vec3 s = scene((base + o + 0.5) * glyphSize);
    s.xy = clamp(s.xy * vec2(intensity, 1.0), 0.0, 1.0);
    float w = i < 1 ? 1.0 - max(f.x, f.y) : i > 1 ? min(f.x, f.y) : abs(f.x - f.y);
    shine += w * s.x;
    hue += w * s.y;
    if (off.x + off.y < 0.5) mine = s;
  }
  bool code = look > 0.5 && look < 1.5;
  float v = mine.x, dice = hash(cell + floor(time * (code ? 1.5 : 5.0) + hash(cell) * 7.0) * 3.7); // characters change now and then
  float pick = code ? dice : clamp(v + (dice - 0.5) * 0.10 * smoothstep(0.05, 0.3, v), 0.0, 0.999);
  float ink = v < 0.03 ? 0.0 : glyph(mine.z > 0.5 && look < 0.5 ? tones + mine.z - 1.0 : floor(pick * tones), at - cell);
  return mix(mix(colors[0], inkOf(hue), 0.34 * glow * shine), inkOf(mine.y), ink * (code ? smoothstep(-0.1, 0.7, v) : look > 1.5 ? 0.45 + 0.37 * v : 0.55 + 0.45 * v));
}`;

/** A tree drawn in characters that sways in the wind, behind whatever you put inside. */
export function AsciiTree({ variant = "cherry", colors = asciiTreeColors[variant], pattern = "blossom", look = "letters", animation = "breeze", characters = asciiTreeCharacters[look], size = 440, leaves = 1, petals = 1, cellSize = 6, offsetX = 0, offsetY = 0, intensity = 1, glow = 1, grain = 0, interactive = true, speed, children, className }: AsciiTreeProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: look === "letters" ? 0 : look === "code" ? 1 : 2, motion: animations.indexOf(animation), spread: Math.max(100, size), leaves: Math.min(1.6, Math.max(0, leaves)), petals: Math.min(2, Math.max(0, petals)), left: offsetX, lift: offsetY, intensity, glow, grain, tones: [...(characters || " ")].length }}
      glyphs={{ characters: (characters || " ") + STROKES, width: Math.max(3, cellSize), height: Math.max(3, cellSize) * 1.7 }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
