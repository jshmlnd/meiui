"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The background, the dark tone, the middle one and the bright one. */
export const asciiCityColors = {
  dusk: ["#05070C", "#2C4C8C", "#F2A65A", "#FFF4DC"],
  neon: ["#07050D", "#5A2C9C", "#FF6FC8", "#EFFBFF"],
  sodium: ["#0A0705", "#6E4420", "#FFA83C", "#FFF3CF"],
  matrix: ["#040A06", "#175C34", "#58E08A", "#EEFFF2"],
  ice: ["#05080C", "#2A5C84", "#7CCBF2", "#F6FDFF"],
  mono: ["#070708", "#4A4C53", "#A9ACB4", "#FFFFFF"],
  blueprint: ["#F4F7FB", "#A8C0E0", "#4A78BC", "#16325E"],
};
/** The characters of each look, from faint to heavy. */
export const asciiCityCharacters = { letters: " .,:;-~=+*xoXO#%&@", code: "01", blocks: " ░▒▓█" };
const patterns = ["bay", "towers", "village", "bridge"] as const;
const animations = ["drift", "windows", "beams", "rain"] as const;

export type AsciiCityVariant = keyof typeof asciiCityColors;
export type AsciiCityPattern = (typeof patterns)[number];
export type AsciiCityLook = keyof typeof asciiCityCharacters;
export type AsciiCityAnimation = (typeof animations)[number];
export type AsciiCityProps = {
  /** blueprint is the light one and needs dark text on top; all others are dark. */
  variant?: AsciiCityVariant;
  /** Your own four CSS colors instead of a variant: the background, the dark tone, the middle one and the bright one. */
  colors?: string[];
  /** A skyline that mirrors in the water, a few huge towers close by, a village with pointed roofs and a church, or a skyline behind a long bridge with traffic. */
  pattern?: AsciiCityPattern;
  /** Letters and signs from faint to heavy, a stream of zeros and ones, or shaded blocks. */
  look?: AsciiCityLook;
  /** The rows of buildings drift past each other, windows go on and off, beams of light search the sky, or it rains. */
  animation?: AsciiCityAnimation;
  /** Your own characters from faint to heavy, instead of those of the look. */
  characters?: string;
  /** Size of the picture in px, 100 or more. */
  size?: number;
  /** How tall the buildings are, 0.3 to 1.6. */
  height?: number;
  /** How many windows are lit, 0 to 1.8. */
  lights?: number;
  /** Width of one character in px, 3 or more. */
  cellSize?: number;
  /** Moves the city to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the city up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright it is, and so how heavy the characters are. */
  intensity?: number;
  /** Soft light behind the characters: 1 is normal, 0 turns it off. */
  glow?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** Windows light up around the cursor. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const STROKES = "-/|\\"; // drawn after the characters

const shade = `uniform float pattern, look, motion, spread, left, lift, intensity, glow, tones, height, lights;

vec2 place(vec2 px) { return (px - 0.5 * size) / (spread * ratio) - vec2(left, lift) / spread; }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float fbm(vec2 p) { return 0.5 * noise(p) + 0.27 * noise(p * 2.03 + 7.1) + 0.15 * noise(p * 4.1 + 3.7) + 0.08 * noise(p * 8.3 + 1.3); }
// one row of buildings, 0 is the nearest. Everything snaps to the characters, so windows stay whole while the row moves
vec4 row(vec2 p, vec2 id, float n, float base, float lamp) {
  bool close = pattern > 0.5 && pattern < 1.5, village = pattern > 1.5 && pattern < 2.5;
  vec2 one = glyphSize / (spread * ratio); // one character
  float pan = motion < 0.5 ? time * (0.016 - 0.004 * n) + 4.0 : 4.0;
  id.x += floor(pan / one.x) + 97.0 * n;
  float big = close ? 2.1 : village ? 0.95 : 1.0, wide = floor(big * (0.19 - 0.035 * n) / one.x), c = floor(id.x / wide), at = id.x - c * wide, h1 = hash(vec2(c, n + 1.0)), h2 = hash(vec2(c, n + 21.0)), kind = hash(vec2(c, n + 41.0));
  float body = floor(wide * (village ? 0.98 : 0.72 + 0.28 * h2)), x = at / body, up = p.y - base;
  if (at >= body) return vec4(0.0);
  float mid = exp(-pow(p.x - 0.18, 2.0) * 1.6), top = height * (village ? 0.10 + 0.13 * h1 + 0.06 * n : (0.12 + 0.34 * h1 * h1 + 0.10 * n + 0.34 * mid * h2 * (0.6 + 0.4 * n)) * (close ? 1.7 : 1.0));
  float roof = top, away = abs(x - 0.5) * 2.0;
  if (village) roof = kind > 0.90 ? top * (away < 0.42 ? 1.9 + 1.5 * (0.42 - away) : 1.0) : top + 0.30 * wide * one.x * (1.0 - away) + (kind > 0.55 && x > 0.68 && x < 0.80 ? 0.05 : 0.0);
  else if (kind > 0.72) roof = away < 0.05 ? top * 1.42 : away < 0.34 ? top * 1.14 : away < 0.66 ? top * 1.05 : top; // steps and a mast
  else if (kind > 0.58) roof = top * (1.0 + 0.14 * x);
  else if (kind > 0.46) roof = top * (away < 0.5 ? 1.05 : 1.0);
  if (up > roof || up < 0.0) return vec4(0.0);
  float fog = n * 0.30, edge = step(roof - one.y * 1.05, up), face = 0.22 + 0.14 * (1.0 - x) + 0.07 * h2, change = motion > 0.5 && motion < 1.5 ? floor(time * 0.35 + 9.0 * hash(id + c)) : 0.0;
  vec2 w = village ? floor(vec2(at, id.y) / vec2(4.0, 3.0)) : floor(vec2(at, id.y) * 0.5), part = village ? vec2(at, id.y) - w * vec2(4.0, 3.0) : vec2(at, id.y) - w * 2.0;
  float open = step(1.0, part.x) * step(part.x, village ? 2.0 : 1.0) * step(1.0, part.y) * step(part.y, 1.0) * step(0.5, at) * step(at, body - 1.5) * step(up, (village ? top : roof) - one.y * 1.5);
  float busy = 0.34 + 0.5 * step(0.62, hash(vec2(c * 3.0 + floor(w.y / 3.0), n))), on = open * step(1.0 - busy * lights - lamp, hash(w + vec2(c * 17.0, n * 5.0 + change * 3.0)));
  float shine = on * (0.55 + 0.45 * hash(w.yx + c)), l = mix(max(face + 0.22 * edge, 1.05 * shine), 0.30, fog), hue = mix(0.10 + 0.25 * edge, 0.45 + 0.55 * shine, on) * (1.0 - 0.5 * fog);
  if (!village && kind > 0.72 && away < 0.05 && up > top * 1.42 - one.y) { l = 0.35 + 0.65 * step(0.5, fract(time * 0.4 + h1)); hue = 0.55; } // the lamp on the mast
  return vec4(l + 0.22 * lamp, hue, 1.0, away < 0.05 && up > top * 1.2 && kind > 0.72 && !village ? 3.0 : 0.0);
}

vec3 scene(vec2 px) {
  bool pale = dot(colors[0], vec3(0.333)) > 0.5, close = pattern > 0.5 && pattern < 1.5, village = pattern > 1.5 && pattern < 2.5, bridge = pattern > 2.5;
  vec2 one = glyphSize / (spread * ratio), p = place(px), id = floor(px / glyphSize), real = p;
  float shore = floor((close ? -0.62 : -0.34) / one.y) * one.y, lamp = touch(px, 170.0), deep = shore - p.y, wet = step(0.0, deep), dim = 1.0;
  if (wet > 0.5) { // the water repeats it all, broken by the waves
    float wave = noise(vec2(p.x * 3.0 + time * 0.2, deep * 42.0 - time * 0.5)) - 0.5;
    p.y = shore + deep * 0.92; p.x += wave * (0.05 + 0.26 * deep); id = floor((p - place(vec2(0.0))) / one + 0.01);
    dim = (0.75 - 0.9 * deep) * (0.35 + 0.9 * smoothstep(-0.25, 0.35, wave));
  }
  float up = p.y - shore, sky = (pale ? 0.10 : 0.60) * exp(-up * 2.1) * exp(-pow(p.x - 0.18, 2.0) * 0.9) + 0.05 + 0.10 * fbm(p * vec2(1.6, 5.0) + time * 0.02) * exp(-up * 1.2), hue = 0.12 + 0.75 * sky, pick = 0.0, l = sky;
  if (motion > 1.5 && motion < 2.5) for (int i = 0; i < 3; i++) { // beams that search the sky
    float n = float(i); vec2 b = p - vec2(-0.75 + 0.75 * n, shore); float a = 0.55 * sin(time * (0.22 + 0.05 * n) + n * 2.1), off = b.x * cos(a) - b.y * sin(a), far = max(0.0, b.y);
    l += 0.42 * smoothstep(0.02 + 0.10 * far, 0.0, abs(off)) * exp(-far * 1.1);
  }
  float star = step(0.9965, hash(id + 3.0)) * step(0.30, up) * (1.0 - wet);
  l = max(l, star * 0.7); hue = max(hue, star * 0.7);
  for (int i = 0; i < 3; i++) { // the nearest one hides the rest
    vec4 b = row(p, id, float(i), shore, lamp);
    if (b.z > 0.5) { l = b.x; hue = b.y; pick = b.w; break; }
  }
  if (bridge) {
    float x = mod(p.x + 0.95, 1.9) - 0.95, deck = 0.13, cable = deck + 0.03 + 0.46 * pow(abs(x) / 0.95, 2.0), post = abs(abs(x) - 0.95);
    if (up > 0.0 && up < 0.64 && post < 0.022) { l = 0.62 + 0.2 * step(0.5, fract(up * 9.0)); hue = 0.42; pick = 0.0; }
    if (abs(up - cable) < one.y * 0.8) { l = 0.78; hue = 0.55; pick = abs(x) < 0.22 ? 1.0 : x > 0.0 ? 2.0 : 4.0; }
    else if (up > deck && up < cable && mod(id.x, 6.0) < 0.5) { l = 0.46; hue = 0.35; pick = 3.0; }
    if (abs(up - deck) < one.y * 1.1) {
      float lane = up > deck ? 1.0 : -1.0, car = step(0.62, hash(vec2(floor(p.x * 13.0 - lane * time * 1.6), lane)));
      l = 0.42 + 0.58 * car; hue = 0.30 + 0.70 * car * (lane > 0.0 ? 1.0 : 0.6); pick = 0.0;
    }
  }
  if (wet > 0.5) { l = max(0.05, l * dim); pick = 0.0; if (deep < one.y) { l = 0.40; hue = 0.35; } }
  if (motion > 2.5) { // rain
    vec2 r = vec2(id.x + floor(real.y / one.y * 0.45), real.y * 1.5 + time * 1.9); if (wet > 0.5) r.x = floor((real.x + 9.0) / one.x) + floor(real.y / one.y * 0.45);
    float fall = fract(r.y + 7.0 * hash(vec2(r.x, 4.0)));
    if (hash(vec2(r.x, floor(r.y + 7.0 * hash(vec2(r.x, 4.0))))) > 0.86 && fall < 0.16) { l = max(l, 0.5); hue = min(hue, 0.25); pick = 4.0; }
  }
  if (pale) hue = max(0.25, 0.10 + 1.1 * l); // dark ink on light paper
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

/** A city at night drawn in characters, behind whatever you put inside. */
export function AsciiCity({ variant = "dusk", colors = asciiCityColors[variant], pattern = "bay", look = "letters", animation = "drift", characters = asciiCityCharacters[look], size = 440, height = 1, lights = 1, cellSize = 6, offsetX = 0, offsetY = 0, intensity = 1, glow = 1, grain = 0, interactive = true, speed, children, className }: AsciiCityProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: look === "letters" ? 0 : look === "code" ? 1 : 2, motion: animations.indexOf(animation), spread: Math.max(100, size), height: Math.min(1.6, Math.max(0.3, height)), lights: Math.min(1.8, Math.max(0, lights)), left: offsetX, lift: offsetY, intensity, glow, grain, tones: [...(characters || " ")].length }}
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
