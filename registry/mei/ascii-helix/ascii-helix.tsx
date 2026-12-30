"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The background, the dark tone, the middle one and the bright one. */
export const asciiHelixColors = {
  mint: ["#05080A", "#0F6B5C", "#5FE3B4", "#F2FFF8"],
  electric: ["#04060C", "#2444B8", "#7AA8FF", "#F5F9FF"],
  magenta: ["#0A050A", "#7E2478", "#FF86D8", "#FFF3FB"],
  amber: ["#0A0704", "#84500F", "#FFBC57", "#FFF9E6"],
  coral: ["#0A0606", "#8E2F2A", "#FF8F74", "#FFF4EE"],
  mono: ["#070708", "#4A4C53", "#A9ACB4", "#FFFFFF"],
  paper: ["#F5F7F6", "#A9C4BC", "#3F8876", "#0F3A31"],
  plum: ["#050608", "#71006B", "#B80075", "#FF0E76"],
};
/** The characters of each look, from faint to heavy. */
export const asciiHelixCharacters = { letters: " .,:;-~=+*xoXO#%&@", code: "01", blocks: " ░▒▓█" };
const patterns = ["double", "triple", "unzip", "forest"] as const;
const animations = ["spin", "travel", "breathe", "scan"] as const;

export type AsciiHelixVariant = keyof typeof asciiHelixColors;
export type AsciiHelixPattern = (typeof patterns)[number];
export type AsciiHelixLook = keyof typeof asciiHelixCharacters;
export type AsciiHelixAnimation = (typeof animations)[number];
export type AsciiHelixProps = {
  /** paper is the light one and needs dark text on top; all others are dark. */
  variant?: AsciiHelixVariant;
  /** Your own four CSS colors instead of a variant: the background, the dark tone, the middle one and the bright one. */
  colors?: string[];
  /** A double helix, three strands around one middle, a helix that comes apart into two, or many side by side. */
  pattern?: AsciiHelixPattern;
  /** Letters and signs from faint to heavy, a stream of zeros and ones, or shaded blocks. */
  look?: AsciiHelixLook;
  /** It turns around itself, it moves along its own length, it swells and narrows in waves, or a band of light runs along it. */
  animation?: AsciiHelixAnimation;
  /** Your own characters from faint to heavy, instead of those of the look. */
  characters?: string;
  /** Size of the picture in px, 100 or more. The helix is about two thirds as thick. */
  size?: number;
  /** How tightly it is wound, 0.3 to 2. */
  twist?: number;
  /** How far its strands are apart, 0.5 to 1.6. */
  width?: number;
  /** How it lies, in degrees: 0 is flat and 90 stands up. */
  angle?: number;
  /** Width of one character in px, 3 or more. */
  cellSize?: number;
  /** Moves the helix to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the helix up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright it is, and so how heavy the characters are. */
  intensity?: number;
  /** Soft light behind the characters: 1 is normal, 0 turns it off. */
  glow?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** It opens and its letters light up around the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const STROKES = "-/|\\ATCG"; // drawn after the characters

const shade = `uniform float pattern, look, motion, spread, left, lift, intensity, glow, tones, twist, angle, width;

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// one molecule along x; seed turns it and picks its letters
vec3 strands(vec2 p, float seed, float open, bool pale) {
  bool three = pattern > 0.5 && pattern < 1.5, unzip = pattern > 1.5 && pattern < 2.5;
  float t = motion < 0.5 ? time * 0.55 : 4.4 + (motion < 1.5 ? 0.0 : 0.12) * (time - 8.0);
  if (motion > 0.5 && motion < 1.5) p.x += time * 0.12;
  float u = p.x, v = p.y, k = 3.6 * twist, part = unzip ? smoothstep(-0.25, 1.0, u - (motion > 0.5 && motion < 1.5 ? time * 0.12 : 0.0)) : 0.0;
  float R = width * 0.30 * (1.0 + 0.5 * open) * (motion > 1.5 && motion < 2.5 ? 1.0 + 0.22 * sin(time * 0.9 + u * 2.0) : 1.0), l = 0.0, hue = 0.0, pick = 0.0, top = -2.0;
  float gap = 0.0873, n = floor(u / gap + 0.5), a = u * k * (1.0 - 0.6 * part) + t + seed, ya = R * sin(a) + (unzip ? 0.62 * part * part : 0.0), z = cos(a), along = v / (abs(ya) + 0.0001), way = sign(ya);
  for (int i = 0; i < 3; i++) {
    if (i > 1 && !three) break;
    float b = a + (three ? 2.0944 : 3.1416) * float(i), side = i < 1 ? 1.0 : -1.0, bend = unzip ? 0.62 * part * part * side : 0.0, y = R * sin(b) + bend, zz = cos(b), slope = R * k * cos(b) + (unzip ? 1.0 * part * side : 0.0);
    float r = 0.060 * (1.0 + 0.30 * zz), s = (v - y) / sqrt(1.0 + slope * slope) / r;
    // the letters between: to the other strand, or to the middle
    float m = v / (abs(y) + 0.0001) * sign(y), deep = zz * m;
    bool rung = three || unzip ? m > (unzip ? part * 1.15 : 0.0) && m < 1.0 : i < 1 && abs(along) < 1.0;
    if (rung && abs(u - n * gap) < 0.017 + 0.006 * zz * m && deep * 0.9 > top) {
      float kind = floor(hash(vec2(n, seed + 2.0)) * 4.0), half1 = three ? 1.0 : unzip ? step(0.5, side) : step(0.0, along * way);
      if (three) kind = mod(kind + float(i), 4.0);
      pick = 5.0 + (half1 > 0.5 ? kind : kind < 1.5 ? 1.0 - kind : 5.0 - kind); // A meets T, C meets G
      l = 0.30 + 0.45 * (0.5 + 0.5 * deep) + 0.4 * open; hue = half1 > 0.5 ? 0.35 : 0.65; top = deep * 0.9;
    }
    if (abs(s) < 1.0 && zz > top) {
      float lit = max(0.0, 0.55 * s + 0.75 * sqrt(1.0 - s * s)), near = 0.28 + 0.72 * (0.5 + 0.5 * zz);
      l = (0.12 + 0.80 * lit * lit + 0.5 * pow(lit, 14.0)) * near;
      if (pale) l = (1.02 - 0.75 * lit * lit) * near;
      hue = 0.15 + 0.85 * l; pick = 0.0; top = zz;
    }
  }
  if (motion > 2.5) { float scan = fract(u * 0.35 - time * 0.16); l *= 0.45 + 1.5 * exp(-scan * 7.0) + 0.6 * exp(-(1.0 - scan) * 30.0); }
  return vec3(l, hue, pick);
}

vec3 scene(vec2 px) {
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  mat2 tilt = turn(radians(-angle));
  vec2 p = tilt * place(px), w = place(px) - place(cursor.xy);
  float open = cursor.z * exp(-dot(w, w) * 9.0);
  vec3 s;
  if (pattern > 2.5) { // many side by side, some farther away
    float row = floor(p.y / 0.52 + 0.5), far = hash(vec2(row, 5.0));
    s = strands((p - vec2(far, row * 0.52)) * (1.9 + 0.8 * far), row * 2.3, open, pale);
    s.x *= 1.0 - 0.6 * far;
  } else {
    s = strands(p, 0.0, open, pale);
    if (s.x < 0.02) s = strands((p - vec2(0.2, 1.02)) * 1.7, 2.1, 0.0, pale) * vec3(0.32, 1.0, 1.0);
    if (s.x < 0.02) s = strands((p - vec2(-0.1, -0.98)) * 2.1, 4.3, 0.0, pale) * vec3(0.24, 1.0, 1.0);
  }
  s.x *= 0.45 + 0.65 * exp(-dot(p, p) * 0.5) + 0.5 * open;
  return s;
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

/** DNA drawn in characters that turns in the dark, behind whatever you put inside. */
export function AsciiHelix({ variant = "mint", colors = asciiHelixColors[variant], pattern = "double", look = "letters", animation = "spin", characters = asciiHelixCharacters[look], size = 520, twist = 1, width = 1, angle = 24, cellSize = 6, offsetX = 0, offsetY = 0, intensity = 1, glow = 1, grain = 0, interactive = true, speed, children, className }: AsciiHelixProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: look === "letters" ? 0 : look === "code" ? 1 : 2, motion: animations.indexOf(animation), spread: Math.max(100, size), twist: Math.min(2, Math.max(0.3, twist)), width: Math.min(1.6, Math.max(0.5, width)), angle: Math.min(90, Math.max(-90, angle)), left: offsetX, lift: offsetY, intensity, glow, grain, tones: [...(characters || " ")].length }}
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
