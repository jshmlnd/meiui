"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark room, then the light from deep to bright. */
export const lightBeamColors = {
  ultraviolet: ["#04030B", "#3A1FD6", "#A98BFF", "#FBF7FF"],
  arctic: ["#02070E", "#0A4FC4", "#5CC8FF", "#F2FCFF"],
  ember: ["#0A0403", "#A8300A", "#FF9A4D", "#FFF6E3"],
  rose: ["#0B0308", "#A3175F", "#FF86B4", "#FFF3F7"],
  emerald: ["#020A08", "#04705A", "#5FEBB0", "#F1FFF8"],
  silver: ["#050608", "#3C4555", "#AEB9CC", "#FFFFFF"],
  daylight: ["#EDF0FA", "#8496FF", "#C3B4FF", "#FFFFFF"],
};
const patterns = ["beam", "bounce", "curtain", "horizon"] as const;
const looks = ["mist", "clear", "dust"] as const;
const animations = ["flow", "pulse", "sweep", "breathe"] as const;

export type LightBeamVariant = keyof typeof lightBeamColors;
export type LightBeamPattern = (typeof patterns)[number];
export type LightBeamLook = (typeof looks)[number];
export type LightBeamAnimation = (typeof animations)[number];
export type LightBeamProps = {
  /** daylight is the light one and needs dark text on top; all others are dark. */
  variant?: LightBeamVariant;
  /** Your own four CSS colors instead of a variant: the dark room, then the light from deep to bright. */
  colors?: string[];
  /** One beam from above, a slanted one that bounces off the floor, a sheet of fine threads, or a blade of light lying on the horizon. */
  pattern?: LightBeamPattern;
  /** Mist that catches the light, clear air, or specks of dust floating in the light. */
  look?: LightBeamLook;
  /** The air drifts, light runs down the beam, the beam glides from side to side, or it slowly dims and brightens. */
  animation?: LightBeamAnimation;
  /** Where the beam lands, from the left edge (0) to the right one (1). */
  position?: number;
  /** How high the floor is, from the lower edge (0) to the upper one (1). */
  floor?: number;
  /** Thickness of the beam in px, 1 or more. The curtain grows with it. */
  width?: number;
  /** How far the light spreads over the floor. */
  spread?: number;
  /** How thick the mist or the dust is; 0 turns it off. */
  mist?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** 0 freezes the light. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, place, base, wide, spread, mist, intensity;

float cloud(vec2 p) {
  float sum = 0.0, much = 0.5;
  for (int i = 0; i < 5; i++) { sum += much * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; much *= 0.5; }
  return sum;
}
vec3 add(vec3 under, vec3 light, float much, bool pale) {
  much = 1.0 - exp(-max(0.0, much));
  return pale ? mix(under, light, much) : 1.0 - (1.0 - under) * (1.0 - light * much);
}

// specks that float up slowly, each at its own pace
float specks(vec2 at, float cell, float seed) {
  vec2 p = at / (cell * ratio) + vec2(0.0, -time * 0.16);
  p.x += 0.35 * sin(p.y * 0.6 + seed);
  vec2 i = floor(p), f = p - i;
  float some = hash(i + seed), big = hash(i + seed + 31.0);
  if (some > 0.55) return 0.0;
  float d = length(f - 0.2 - 0.6 * vec2(hash(i + seed + 13.0), hash(i + seed + 57.0))) * cell;
  return exp(-d * d / (0.35 + 1.5 * big * big * big)) * (0.25 + 0.75 * big) * (0.6 + 0.4 * sin(time * (0.4 + some) + big * 40.0));
}

vec3 shade(vec2 px) {
  bool pale = dot(colors[0], vec3(0.333)) > 0.5, bounce = pattern > 0.5 && pattern < 1.5, curtain = pattern > 1.5 && pattern < 2.5, flat1 = pattern > 2.5;
  float unit = sqrt(size.x * size.y), pixel = 1.0 / unit, t = time * 0.12;
  float from = place * size.x;
  if (motion > 1.5 && motion < 2.5) from += 0.22 * min(size.x, size.y * 2.0) * sin(time * 0.22);
  vec2 p = (px - vec2(from, base * size.y)) / unit;
  vec3 deep = palette(0.333), bright = palette(0.667), white = palette(1.0), c = colors[0];
  float up = max(0.0, p.y), down = max(0.0, -p.y), x = abs(p.x), above = smoothstep(-pixel, pixel, p.y);
  float power = intensity * (motion > 2.5 ? 0.78 + 0.3 * sin(time * 0.6) : 1.0);
  // soft packets of light on their way down; the floor answers when they land
  float packet = 1.0, hit = 1.0;
  if (motion > 0.5 && motion < 1.5) {
    packet = 0.55 + 1.1 * pow(0.5 + 0.5 * sin(up * 7.0 + time * 1.5), 5.0);
    hit = 0.72 + 0.5 * pow(0.5 + 0.5 * sin(time * 1.5 - 0.5), 3.0);
  }

  // mist, only lit where light reaches it; it rises and turns over
  float fog = 0.0, thick = look < 0.5 ? mist : 0.0;
  float close = exp(-length(vec2(p.x * 0.5, up)) / 0.10);
  if (thick > 0.0) {
    vec2 q = vec2(p.x * 3.6 + 2.0, p.y * 6.5 - t * 0.9);
    q += 1.3 * (vec2(cloud(q * 0.8 + t * 0.6), cloud(q * 0.8 + 9.0 - t * 0.5)) - 0.5);
    fog = smoothstep(0.22, 0.76, cloud(q));
  }
  float air = mix(1.0, mix(0.12 + 1.6 * fog * fog, 0.45 + 0.9 * fog, close), min(1.0, thick)) * (1.0 + 1.3 * max(0.0, thick - 1.0) * fog);

  float w = wide * ratio * pixel, land = exp(-up / 0.028), run = (0.3 + 0.7 * exp(-up * 2.8)) * packet;
  float thin = max(0.5 * w, 0.6 * pixel), faint = min(1.0, w / (1.2 * pixel)), reach = (flat1 ? 0.40 : 0.26) * spread, body = 0.0;
  float core = 0.0;
  vec3 g = vec3(0.0), far = vec3(0.006, 0.026, 0.10) * (1.0 + 1.5 * exp(-up / 0.07)) + 0.4 * w;
  if (curtain) {
    // many threads side by side, brighter where they bunch, each ending at its own height
    body = 24.0 * w;
    float over = max(0.0, x - body), at = p.x * unit / ratio, in1 = exp(-pow(x / body, 2.0) * 1.6);
    float weave = 0.45 * pow(noise(vec2(at * 0.4, t * 1.6)), 5.0) + 0.6 * pow(noise(vec2(at * 0.13 + 5.0, t * 1.1 + 3.0)), 4.0) + 0.5 * pow(noise(vec2(at * 0.035 + 9.0, 7.0 - t)), 3.0);
    weave *= (0.5 + 0.9 * noise(vec2(at * 0.09, up * 4.0 + time * 0.5))) * mix(1.0, exp(-up * 3.0) * 1.7, noise(vec2(at * 0.07 + 30.0, 2.0)));
    core = in1 * weave * weave * (0.5 + 1.2 * land);
    g = vec3(in1 * weave * 0.7, in1 * weave * 0.9 + 0.06 * in1, 0.30 * in1 + 0.25 * exp(-over / 0.10));
  } else if (flat1) {
    // no beam from above: all of the light lies on the floor
    x = 10.0;
  } else {
    float d = x;
    if (bounce) {
      float s = 0.5, k = 0.866;
      d = abs(p.x * k + (up + down) * s);
      float back = abs(p.x * k - up * s), fade = exp(-up * 3.6);
      vec3 e = exp(-back / far) * fade * above;
      c = add(c, deep, (e.z * 0.5 * air + e.y * 0.6) * power, pale);
      c = add(c, bright, (e.y * 0.35 + e.x * 0.5) * power, pale);
      c = add(c, white, exp(-pow(back / (thin * (1.0 + 3.0 * up)), 2.0)) * fade * above * 0.9 * faint * power, pale);
      x = mix(x, d, smoothstep(0.0, 0.01, down));
    }
    core = exp(-pow(d / (thin * (1.0 + 4.0 * land)), 2.0)) * faint;
    g = exp(-d / far);
  }

  // light flooding out over the floor, and the mist it lights up
  float wideX = max(0.0, abs(p.x) - body * 0.8), line = exp(-sqrt(wideX * wideX + 0.0004) / reach), lie = exp(-up / (0.002 + 0.016 * line * line) / (flat1 ? 0.35 + 0.22 * wide : 1.0));
  float dome = exp(-length(vec2(wideX * 0.38, up)) / (0.060 * spread)), haze = exp(-length(vec2(wideX * 0.5, up * 1.1)) / (0.12 * spread));
  // the floor is polished: it mirrors the light, stretched towards you
  float rough = 0.7 + 0.6 * noise(vec2(p.x * 5.0, down * 110.0)) * smoothstep(0.0, 0.02, down);
  float pool = exp(-wideX / (reach * 0.8)) * exp(-down / 0.055) * rough;
  float under = max(0.0, x - body), mirror = (exp(-under / (0.004 + 0.4 * w + down * 0.07)) + 0.35 * exp(-under / (0.03 + down * 0.25))) * exp(-down / 0.13);
  if (curtain) mirror = exp(-pow(p.x / body, 2.0) * 1.2) * exp(-down / 0.10) * (0.12 + 0.75 * pow(noise(vec2(p.x * unit / ratio * 0.05 + 9.0, 7.0 - t)), 2.0));
  float a = above * power, b = (1.0 - above) * power * hit * (flat1 ? 1.6 : 1.0), h = above * power * hit * (flat1 ? 1.7 : 1.0), most = curtain ? 0.4 : 1.0;
  c = add(c, deep, a * (g.z * 0.6 * run * mix(1.0, air, 0.7) + g.y * 0.9 * run) + h * (haze * 1.25 + dome * 1.2) * air + b * (pool * 0.9 + mirror * 0.8), pale);
  c = add(c, bright, a * (g.y * 0.7 + g.x * 0.9) * run + h * most * (dome * dome * 1.9 * (0.3 + 0.7 * air) + haze * haze * fog * fog * thick * 0.5 + lie * line * 0.95) + b * (pool * pool * 0.55 + mirror * 0.5), pale);
  c = add(c, white, a * (core * 2.8 + g.x * (curtain ? 0.0 : 0.4)) * run + h * most * lie * line * line * 1.5 + b * most * mirror * mirror * 0.8, pale);

  if (look > 1.5 && mist > 0.0) {
    float reached = g.z * 0.9 + 1.5 * exp(-length(vec2(p.x * 0.7, up)) / (0.085 * spread));
    float some = specks(px, 26.0, 3.0) + specks(px + 400.0, 17.0, 90.0) * 0.7;
    c = add(c, mix(bright, pale ? deep : white, 0.45), some * reached * above * mist * power * 2.2, pale);
  }
  return c;
}`;

/** A beam of light that lands on a dark floor, behind whatever you put inside. */
export function LightBeam({ variant = "ultraviolet", colors = lightBeamColors[variant], pattern = "beam", look = "mist", animation = "flow", position = 0.68, floor = 0.24, width = 3, spread = 1, mist = 1, intensity = 1, grain = 0.2, speed, children, className }: LightBeamProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), place: position, base: floor, wide: Math.max(1, width), spread: Math.max(0.1, spread), mist: Math.max(0, mist), intensity, grain }}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
