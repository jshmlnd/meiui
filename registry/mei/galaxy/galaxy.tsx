"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The sky, the arms, the core and its hottest point. */
export const galaxyColors = {
  andromeda: ["#04050E", "#2C5CF0", "#FF9A52", "#FFF4E2"],
  violet: ["#05040D", "#4A34D6", "#E58AD8", "#FFF1F6"],
  rose: ["#0B0408", "#B01E50", "#FF9A82", "#FFF1E4"],
  amber: ["#080402", "#A3400F", "#FFB25E", "#FFF3DC"],
  jade: ["#020A09", "#0C7A66", "#8FE88C", "#F8FFE4"],
  moon: ["#050608", "#46536B", "#B9C4D6", "#FFFFFF"],
  pearl: ["#F6F4F1", "#5F6FB4", "#E2A06F", "#FFFDF8"],
};
const patterns = ["spiral", "barred", "feather", "ring"] as const;
const looks = ["photo", "silk", "ink"] as const;
const animations = ["spin", "sway", "pulse", "twinkle"] as const;

export type GalaxyVariant = keyof typeof galaxyColors;
export type GalaxyPattern = (typeof patterns)[number];
export type GalaxyLook = (typeof looks)[number];
export type GalaxyAnimation = (typeof animations)[number];
export type GalaxyProps = {
  /** pearl is the light one and needs dark text on top; all others are dark. */
  variant?: GalaxyVariant;
  /** Your own four CSS colors instead of a variant: the sky, the arms, the core and its hottest point. */
  colors?: string[];
  /** Two long arms, two arms that start at a straight bar, several thin arms that start and stop, or a ring around the core. */
  pattern?: GalaxyPattern;
  /** Star clouds and dark dust as in a telescope photo, smooth and soft, or almost black with only the brightest parts showing. */
  look?: GalaxyLook;
  /** It turns, rocks slowly to and fro, light runs outward from the core, or its stars twinkle. */
  animation?: GalaxyAnimation;
  /** Radius of the galaxy in px, 60 or more. */
  radius?: number;
  /** How far you look down on it, 10 to 90 degrees: 10 is almost from the side, 90 from straight above. */
  tilt?: number;
  /** Turns the whole picture, in degrees; below 0 is clockwise. */
  roll?: number;
  /** How tightly the arms are wound, 0.5 to 5. The ring has no arms, so there it only changes the clouds. */
  wind?: number;
  /** How much dark dust lies along the arms, 0 to 2. */
  dust?: number;
  /** Moves the galaxy to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the galaxy up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright it is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** 0 freezes the galaxy. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, radius, tilt, roll, left, lift, wind, dust, intensity;

vec3 add(vec3 under, vec3 light, float much, bool pale) {
  much = 1.0 - exp(-max(0.0, much));
  return pale ? mix(under, light, much) : 1.0 - (1.0 - under) * (1.0 - light * much);
}

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

float cloud(vec2 p) {
  float sum = 0.0, much = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += much * noise(p);
    p = turn(0.7) * p * 2.07 + 11.3;
    much *= 0.52;
  }
  return sum;
}

// single stars, one in some of the cells; flat1 keeps them round in the tilted disc
float stars(vec2 q, mat2 back, float cell, float flat1, float dot1, float share, float twinkle) {
  vec2 g = q / cell, id = floor(g);
  float own = hash(id + 3.7);
  if (own > share) return 0.0;
  vec2 d = back * ((g - id - 0.2 - 0.6 * vec2(hash(id + 17.1), hash(id + 51.9))) * cell);
  d.y *= flat1;
  float r = length(d) / dot1;
  return exp(-r * r) * (0.3 + 0.7 * own / share) * (1.0 + twinkle * sin(time * (0.8 + own * 3.0) + own * 90.0));
}

vec3 shade(vec2 px) {
  float unit = radius * ratio, pixel = 1.0 / unit;
  bool pale = dot(colors[0], vec3(0.333)) > 0.5;
  vec2 p = (px - 0.5 * size - vec2(left, lift) * ratio) / unit;
  vec3 deep = palette(0.333), bright = palette(0.667), white = palette(1.0), c = colors[0];
  bool barred = pattern > 0.5 && pattern < 1.5, feather = pattern > 1.5 && pattern < 2.5, ring = pattern > 2.5, silk = look > 0.5 && look < 1.5, ink = look > 1.5;
  bool sway = motion > 0.5 && motion < 1.5, pulse = motion > 1.5 && motion < 2.5;
  float twinkle = motion > 2.5 ? 0.9 : 0.25;
  float sky = stars(p, mat2(1.0), 0.11, 1.0, max(0.0011, pixel * 0.8), 0.3, twinkle) * 0.6;
  p = turn(-radians(roll) - (sway ? 0.1 * sin(time * 0.17) : 0.0)) * p;
  float flat1 = sin(radians(clamp(tilt + (sway ? 9.0 * sin(time * 0.23) : 0.0), 8.0, 90.0))), spin = time * (motion < 0.5 ? 0.025 : 0.008);
  vec2 disc = vec2(p.x, p.y / flat1), q = turn(-spin) * disc; // q turns with the galaxy
  float r = length(disc) + 0.0001;
  // here the arms are straight; a bar is where they stay straight on the way in
  vec2 s = turn(log(max(r, barred ? 0.2 : 0.03)) * wind * (feather ? 1.35 : 1.0)) * q;
  float mist = cloud(s * 4.0 + 3.0), fine = cloud(s * 11.0 + 40.0), clump = cloud(q * 8.0 + 9.0), grit = cloud(q * 26.0 + 21.0);
  float a = atan(s.y, s.x) + (barred ? 1.0 : feather ? 0.75 : 1.7) * (mist - 0.5) + (feather ? 0.5 : 0.9) * (clump - 0.5), many = feather ? 4.0 : 2.0;
  float arm = 0.5 + 0.5 * cos(a * many), lane = 0.5 + 0.5 * cos(a * many + 1.25);
  float body = exp(-r * 3.6), out1 = smoothstep(0.03, 0.26, r);
  if (ring) {
    float at = r + 0.09 * (mist - 0.5) + 0.05 * (clump - 0.5);
    arm = exp(-pow((at - 0.47) / 0.1, 2.0)) + 0.35 * exp(-pow((at - 0.66) / 0.05, 2.0));
    lane = exp(-pow((at - 0.36) / 0.05, 2.0));
    body = 0.2 * smoothstep(0.2, 0.4, r) * exp(-max(0.0, r - 0.5) * 3.0);
  }
  float bar = 0.0;
  if (barred) {
    out1 = smoothstep(0.13, 0.24, r);
    bar = exp(-s.y * s.y / 0.0011) * smoothstep(0.27, 0.13, abs(s.x)) * (0.55 + 0.9 * fine);
  }
  if (feather) {
    // short pieces of arm that start and stop
    arm = pow(arm, 0.7) * smoothstep(0.3, 0.68, mist * 0.6 + clump * 0.45);
    lane *= 0.7;
  }
  // star clouds: bright knots with gaps between them
  float knots = smoothstep(0.25, 0.8, clump * 0.6 + grit * 0.5) * (0.4 + 1.6 * fine);
  if (silk) knots = 0.3 + 0.35 * mist + 0.3 * fine;
  float gas = (0.02 + 0.12 * mist) * (ink ? 0.2 : 1.0) + 1.55 * pow(arm, ink ? 6.0 : 3.0) * knots + (ink ? 0.0 : 0.35) * pow(arm, 1.5) * fine;
  // dust lies along the inner side of each arm and swallows the light behind it
  float soot = out1 * exp(-r * 1.4) * dust * (silk ? 0.55 : 1.0) * (6.0 * pow(lane, 3.0) * smoothstep(0.26, 0.68, mist * 0.45 + fine * 0.35 + grit * 0.25) + 2.8 * smoothstep(0.42, 0.74, fine * 0.6 + grit * 0.4));
  float through = exp(-soot);
  // the core is a ball, so the disc in front of it covers its lower half only
  float b = length(vec2(p.x, p.y / mix(0.7, 1.0, flat1))), core = mix(1.0, through, 0.2 + 0.8 * smoothstep(0.08, -0.08, p.y));
  float glow = exp(-b / 0.022) * 3.6 + exp(-b / 0.075) * 2.1 + exp(-b / 0.19) * (ink ? 0.15 : 0.32) + bar * 1.1;
  float wave = pulse ? 0.55 + 0.9 * pow(0.5 + 0.5 * sin(r * 9.0 - time * 0.7), 3.0) : 1.0;
  if (pulse) glow *= 1.0 + 0.2 * sin(-time * 0.7);
  float disc1 = gas * body * 4.8 * through * out1 * wave, warm = exp(-r * r * 14.0);
  c = add(c, deep, (disc1 * (1.25 - 0.9 * warm) + (ink ? 0.12 : 0.34) * exp(-b / 0.24) * core) * intensity, pale);
  c = add(c, bright, (disc1 * (0.1 * disc1 + 0.95 * warm) + glow * 0.62 * core) * intensity, pale);
  c = add(c, white, (glow * glow * 0.13 * core + pow(disc1, 3.0) * 0.12) * intensity, pale);
  // young stars along the arms
  mat2 back = turn(spin);
  float young = stars(q, back, 0.022, flat1, max(0.0014, pixel * 0.8), 0.5, twinkle) + 0.6 * stars(q + 5.0, back, 0.011, flat1, max(0.0009, pixel * 0.7), 0.4, twinkle);
  c = add(c, mix(bright, white, 0.6), young * out1 * (pow(arm, 3.0) * clump * 2.6 + 0.05) * exp(-r * 2.0) * 2.6 * through * wave * intensity, pale);
  return add(c, white, sky * (1.0 - min(1.0, disc1 * 2.0)) * smoothstep(0.35, 1.0, r) * intensity, pale);
}`;

/** A spiral galaxy with a glowing core and dark dust along its arms, behind whatever you put inside. */
export function Galaxy({ variant = "andromeda", colors = galaxyColors[variant], pattern = "spiral", look = "photo", animation = "spin", radius = 760, tilt = 38, roll = -24, wind = 2.6, dust = 1, offsetX = 180, offsetY = 0, intensity = 1, grain = 0.2, speed, children, className }: GalaxyProps) {
  return (
    <ShaderCanvas
      shade={shade}
      smooth={false} // its own edges are soft already
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), radius: Math.max(60, radius), tilt: Math.min(90, Math.max(10, tilt)), roll, wind: Math.min(5, Math.max(0.5, wind)), dust: Math.min(2, Math.max(0, dust)), left: offsetX, lift: offsetY, intensity, grain }}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
