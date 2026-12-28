"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The night, the glow in the sky, the light on the water, then the moon. */
export const moonlitSeaColors = {
  midnight: ["#03060D", "#12325C", "#7FB2E5", "#F6FBFF"],
  harvest: ["#0A0508", "#5A2230", "#F09A5B", "#FFEBC4"],
  lagoon: ["#020A0C", "#0A4A52", "#6CD6CB", "#F0FFFB"],
  violet: ["#070410", "#36206E", "#B08CF2", "#FBF3FF"],
  rose: ["#0C050A", "#5E2148", "#F093B4", "#FFF0F2"],
  silver: ["#050608", "#2C333F", "#A6B1C2", "#FFFFFF"],
  daybreak: ["#9DB8E0", "#C3D3F0", "#FFD9BE", "#FFFFFF"],
};
const patterns = ["open", "calm", "choppy", "rain"] as const;
const looks = ["glitter", "silk", "haze"] as const;
const animations = ["roll", "moonrise", "gusts", "sail"] as const;

export type MoonlitSeaVariant = keyof typeof moonlitSeaColors;
export type MoonlitSeaPattern = (typeof patterns)[number];
export type MoonlitSeaLook = (typeof looks)[number];
export type MoonlitSeaAnimation = (typeof animations)[number];
export type MoonlitSeaProps = {
  /** daybreak is the light one and needs dark text on top; all others are dark. */
  variant?: MoonlitSeaVariant;
  /** Your own four CSS colors instead of a variant: the night, the glow in the sky, the light on the water, and the moon. */
  colors?: string[];
  /** Open sea, almost still water, short waves in the wind, or still water with rings from falling drops. */
  pattern?: MoonlitSeaPattern;
  /** Sharp sparks of light, water smoothed like a long exposure, or fog over the horizon. */
  look?: MoonlitSeaLook;
  /** The waves roll on, the moon rises and sets, gusts of wind cross the water, or you glide over it. */
  animation?: MoonlitSeaAnimation;
  /** Where the moon stands, from the left edge (0) to the right one (1). */
  position?: number;
  /** Where the sea ends, from the lower edge (0) to the upper one (1). */
  horizon?: number;
  /** How high the moon is above the horizon, 0 to 1; below 0 it has set. */
  moon?: number;
  /** Radius of the moon in px; 0 hides it and keeps its light. */
  moonSize?: number;
  /** How high the waves are; 0 is a mirror. */
  waves?: number;
  /** How large the waves are. */
  scale?: number;
  /** How bright the moon and its light are. */
  intensity?: number;
  /** How many stars are in the sky, 0 to 1. */
  stars?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** 0 freezes the sea. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, place, horizon, moon, moonSize, waves, scale, intensity, stars;

float cloud(vec2 p) {
  float sum = 0.0, much = 0.5;
  for (int i = 0; i < 4; i++) { sum += much * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; much *= 0.5; }
  return sum;
}
vec3 add(vec3 under, vec3 light, float much, bool pale) {
  much = 1.0 - exp(-max(0.0, much));
  return pale ? mix(under, light, much) : 1.0 - (1.0 - under) * (1.0 - light * much);
}
float star(vec2 px) {
  vec2 p = px / (24.0 * ratio), i = floor(p), f = p - i;
  float some = hash(i), big = hash(i + 71.0);
  if (some > 0.35 * stars) return 0.0;
  float d = length(f - 0.2 - 0.6 * vec2(hash(i + 13.0), hash(i + 37.0))) * 24.0;
  return exp(-d * d / (0.25 + 0.8 * big * big * big)) * (0.12 + 0.8 * big * big) * (0.7 + 0.3 * sin(time * (0.5 + big) + some * 90.0));
}

// rings from drops: each place on the water gets one drop after another
vec2 drops(vec2 at, float foot) {
  vec2 sum = vec2(0.0), cell = floor(at / 2.6);
  for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
    vec2 id = cell + vec2(float(i), float(j));
    float beat = time * 0.16 + hash(id) * 7.0, turn1 = floor(beat), age = beat - turn1;
    vec2 to = at - (id + 0.2 + 0.6 * vec2(hash(id + turn1 * 7.1), hash(id + turn1 * 3.7 + 19.0))) * 2.6;
    float r = length(to), wave = r - age * 2.4;
    float ring = sin(wave * 15.0) * exp(-wave * wave * 9.0) * smoothstep(1.0, 0.55, age) * smoothstep(0.0, 0.08, age);
    sum += to / max(r, 0.01) * ring / (0.7 + 1.4 * r);
  }
  return sum * exp(-pow(foot * 9.0, 2.0));
}

vec3 shade(vec2 px) {
  bool pale = dot(colors[0], vec3(0.333)) > 0.5, silk = look > 0.5 && look < 1.5, haze = look > 1.5, still = pattern > 2.5, calm = pattern > 0.5 && pattern < 1.5, choppy = pattern > 1.5 && pattern < 2.5;
  float unit = 0.9 * sqrt(size.x * size.y), line = horizon * size.y, pixel = 1.0 / unit;
  float high = moon, room = max(0.05, (size.y - line) / unit), disk = moonSize * ratio / unit;
  if (motion > 0.5 && motion < 1.5) high = mix(-0.35, max(0.6, moon), 0.5 - 0.5 * cos(time * 0.2));
  float rise = high * room, day = smoothstep(-0.4, 0.15, high), power = intensity * day;
  vec2 p = (px - vec2(place * size.x, line)) / unit, sky = p - vec2(0.0, rise);
  vec3 deep = palette(0.333), bright = palette(0.667), white = palette(1.0), c = colors[0];
  float away = length(sky);

  // sky
  float up = max(0.0, p.y), low = exp(-up / 0.10);
  if (stars > 0.0 && !pale) c += star(px) * smoothstep(0.02, 0.22, up) * smoothstep(0.06, 0.4, away);
  c = add(c, deep, (0.55 * exp(-away / 0.32) + 0.35 * low * exp(-abs(p.x) / 0.7)) * power, pale);
  c = add(c, bright, (0.45 * exp(-max(0.0, away - disk) / 0.06) + 0.14 * low * exp(-abs(p.x) / 0.35)) * power, pale);
  vec3 air = c; // without the moon, for the water to fade into
  if (disk > 0.0) {
    // seas on the moon, a darker edge, and the color of the air it is seen through
    vec2 m = sky / disk;
    float r = min(1.0, length(m)), face = smoothstep(0.30, 0.66, cloud(m * 1.9 + 11.6)), rock = cloud(m * 7.0 + 9.0);
    vec3 ball = white * (1.0 - 0.20 * face - 0.10 * (rock - 0.45)) * (0.80 + 0.20 * sqrt(1.0 - r * r * 0.96));
    ball = mix(ball, bright, 0.55 * exp(-max(0.0, p.y) / 0.07));
    c = mix(c, mix(ball, white, pale ? 0.7 : 0.0), smoothstep(disk + pixel, disk - pixel, away) * min(1.0, intensity));
  }
  vec3 bank = colors[0];
  float cover = 0.0;
  if (haze) {
    // a bank of fog lying on the horizon
    float drift1 = time * 0.03;
    float puff = cloud(vec2(p.x * 3.0 + drift1, p.y * 11.0 + 3.0)) * 0.6 + cloud(vec2(p.x * 6.5 - drift1 * 1.6, p.y * 20.0)) * 0.4;
    cover = clamp(exp(-pow(p.y / (p.y > 0.0 ? 0.085 : 0.06), 2.0)) * (0.35 + 1.5 * smoothstep(0.25, 0.65, puff)), 0.0, 0.93);
    float seen1 = exp(-length(vec2(p.x, sky.y * 1.3)) / 0.24);
    bank = add(bank, deep, (0.35 + 1.3 * seen1) * power, pale);
    bank = add(bank, bright, seen1 * seen1 * 1.1 * power, pale);
    c = mix(c, bank, cover);
    air = mix(air, bank, cover);
  }
  if (p.y * unit > 1.0) return c;
  vec3 above = c;
  float y = max(-p.y, 0.0004);

  // a flat sea seen from just above; its waves only tilt the light. Waves finer than a pixel make it rougher instead
  float far = 1.0 / y;
  vec2 at = vec2(p.x * far, far) / scale, foot = vec2(far, far * far) / (unit * scale);
  if (motion > 2.5) at.y += time * 0.35;
  float smooth1 = 1.1 + 1.3 * exp(-y / 0.05); // more near the horizon, where waves would line up into a grid
  vec2 tilt = vec2(0.0);
  float lost = 0.0, f = choppy ? 0.9 : 0.5, a = 0.17, turn1 = 0.4, pace = choppy ? 1.05 : 0.75;
  for (int i = 0; i < 16; i++) {
    vec2 d = vec2(cos(turn1), sin(turn1));
    float n = float(i), phase = dot(at, d) * f + time * pace * sqrt(f) + n * 1.7 + 0.6 * sin(dot(at, vec2(-d.y, d.x)) * f * 0.37 + n);
    float blur = exp(-0.4 * pow(f * (abs(d.x) * foot.x + abs(d.y) * foot.y * smooth1), 2.0)), wave = exp(sin(phase) - 1.0);
    tilt += d * a * wave * cos(phase) * blur * 1.6;
    lost += a * a * 0.22 * (1.0 - blur * blur);
    f *= 1.42; a *= 0.97; turn1 += 2.399;
  }
  float much = waves * (calm ? 0.34 : still ? 0.16 : choppy ? 1.25 : 1.0);
  if (motion > 1.5 && motion < 2.5) much *= 0.3 + 1.5 * smoothstep(0.3, 0.7, cloud(at * vec2(0.32, 0.16) + vec2(time * 0.22, time * 0.07)));
  tilt *= much; lost *= much * much;
  if (still) tilt += drops(at, max(foot.x, foot.y * 0.5)) * 0.34 * waves;
  if (silk) { lost += dot(tilt, tilt) * 0.10 + 0.006 * waves * waves; tilt *= 0.30; }

  vec3 look1 = normalize(vec3(p.x, -y, 1.0)), n = normalize(vec3(-tilt.x, 1.0, -tilt.y));
  vec3 toMoon = normalize(vec3(0.0, max(0.02, rise), 1.0)), mid = normalize(toMoon - look1);
  vec2 off = mid.xz / mid.y + tilt;
  float loose = 0.0009 + 0.33 * disk * disk + lost, glint = exp(-dot(off, off) / (2.0 * loose)) * min(1.0, 0.06 / sqrt(loose));
  vec3 r = reflect(look1, n);
  float facing = pow(1.0 - max(0.0, dot(n, -look1)), 5.0), height = abs(r.y), side = exp(-abs(p.x) / 0.55);
  vec3 seen = add(colors[0], deep, 0.9 * exp(-height / 0.16) * (0.25 + 0.75 * side) * power, pale);
  seen = add(seen, bright, 0.5 * exp(-height / 0.06) * side * power, pale);
  c = mix(colors[0] * (pale ? 0.88 : 0.8), seen, 0.12 + 0.88 * facing);
  c = add(c, deep, 0.55 * exp(-abs(p.x) / (0.10 + 0.35 * y)) * exp(-y / 0.35) * power, pale);
  c = add(c, bright, glint * (pale ? 0.9 : 1.9) * power, pale);
  c = add(c, white, glint * glint * 2.6 * power, pale);
  c = mix(c, air, exp(-y / 0.014) * 0.75);
  if (haze) c = mix(c, bank, cover);
  return mix(above, c, clamp(-p.y * unit + 0.5, 0.0, 1.0));
}`;

/** The moon over open water, its light glittering on the waves, behind whatever you put inside. */
export function MoonlitSea({ variant = "midnight", colors = moonlitSeaColors[variant], pattern = "open", look = "glitter", animation = "roll", position = 0.68, horizon = 0.66, moon = 0.41, moonSize = 34, waves = 1, scale = 1, intensity = 1, stars = 0.3, grain = 0.2, speed, children, className }: MoonlitSeaProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), place: position, horizon, moon, moonSize: Math.max(0, moonSize), waves: Math.max(0, waves), scale: Math.max(0.2, scale), intensity, stars, grain }}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
