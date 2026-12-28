"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark room, the light in the haze, the bright beam and the lens. */
export const projectorColors = {
  film: ["#050508", "#33479E", "#B9C8FF", "#FFFFFF"],
  amber: ["#080504", "#A8430F", "#FFB067", "#FFF3E0"],
  red: ["#0A0304", "#A3182B", "#FF8F80", "#FFF1EA"],
  teal: ["#04070A", "#0F5F6B", "#8FE3D6", "#FFFFFF"],
  violet: ["#07050F", "#4A2BB8", "#B6A5FF", "#FFFFFF"],
  rose: ["#080406", "#9C2456", "#FFA3BC", "#FFF4F2"],
  silver: ["#070708", "#4C4F57", "#CDCFD6", "#FFFFFF"],
};
const patterns = ["film", "spots", "blinds", "cone"] as const;
const looks = ["haze", "smoke", "clean"] as const;
const animations = ["film", "pan", "flicker", "breathe"] as const;

export type ProjectorVariant = keyof typeof projectorColors;
export type ProjectorPattern = (typeof patterns)[number];
export type ProjectorLook = (typeof looks)[number];
export type ProjectorAnimation = (typeof animations)[number];
export type ProjectorProps = {
  /** All are dark. */
  variant?: ProjectorVariant;
  /** Your own four CSS colors instead of a variant: the dark room, the light in the haze, the bright beam and the lens. */
  colors?: string[];
  /** Streaks that change like a film, three separate beams, even stripes, or one plain cone. */
  pattern?: ProjectorPattern;
  /** Light haze, thick smoke that drifts through the beam, or clean air. */
  look?: ProjectorLook;
  /** The streaks change as if a film were running, the beam swings up and down, it flickers faintly, or it swells and fades. */
  animation?: ProjectorAnimation;
  /** Size of the beam in px, 100 or more. */
  size?: number;
  /** How wide the beam opens, 0.3 to 2. */
  spread?: number;
  /** Where the beam points, in degrees, -60 to 60: 0 is left, above 0 turns down. */
  angle?: number;
  /** Moves the lens to the right, in px; below 0 moves it left. */
  offsetX?: number;
  /** Moves the lens up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How bright the light is. */
  intensity?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The beam follows the cursor up and down and gets brighter there. */
  interactive?: boolean;
  /** 0 freezes it. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, spread, cone, angle, left, lift, intensity;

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

vec3 shade(vec2 px) {
  vec2 p = place(px), q = p - vec2(1.0, 0.28);
  float d = length(q), t = time, turned = radians(angle) + (motion > 0.5 && motion < 1.5 ? 0.22 * sin(time * 0.25) : 0.0) - 0.3 * gaze().y, half1 = 0.42 * cone, a = atan(q.y, -q.x), film, soft = 0.03 + 0.05 * d;
  a += turned; a = a > 3.14159 ? a - 6.28318 : a < -3.14159 ? a + 6.28318 : a;
  float s = a / cone, in1 = smoothstep(half1 + soft * 0.5, half1 - soft * 0.5, abs(a)), run = motion < 0.5 ? 1.0 : 0.25;
  if (pattern < 0.5) film = 0.12 + 1.2 * smoothstep(0.3, 0.75, 0.55 * noise(vec2(s * 9.0 + 4.0, t * 0.12 * run)) + 0.3 * noise(vec2(s * 27.0, t * 0.2 * run + 5.0)) + 0.15 * noise(vec2(s * 80.0, t * 0.3 * run)));
  else if (pattern < 1.5) film = 0.05 + 1.25 * (exp(-pow((s - 0.26) / 0.055, 2.0)) + 0.8 * exp(-pow((s + 0.02 + 0.03 * sin(t * 0.2 * run)) / 0.08, 2.0)) + 0.6 * exp(-pow((s + 0.3) / 0.04, 2.0)));
  else if (pattern < 2.5) { float k = s * 11.0 + t * 0.08 * run; film = 0.08 + 1.0 * smoothstep(-0.25, 0.35, sin(k * 6.28318 * 0.5)); }
  else film = 1.35 * (1.0 - 0.75 * abs(s) / 0.42);
  float thick = look > 0.5 && look < 1.5 ? 1.9 : 0.9, haze = 0.55 + thick * (cloud(q * 2.2 + vec2(t * 0.05, -t * 0.03) + (look > 0.5 && look < 1.5 ? 0.7 * cloud(q * 1.6 - t * 0.04) : 0.0)) - (look > 0.5 && look < 1.5 ? 0.2 : 0.0));
  if (look > 1.5) haze = 0.95;
  float l = in1 * film * max(0.0, haze) * 0.5 / (0.42 + 1.1 * d);
  if (motion > 1.5 && motion < 2.5) l *= 0.86 + 0.14 * noise(vec2(t * 7.0, 1.0)) + 0.1 * sin(t * 0.7);
  if (motion > 2.5) l *= 0.75 + 0.35 * sin(t * 0.45);
  l += 0.9 * exp(-d * 26.0) + 0.25 * exp(-d * 5.0) + 0.05 * exp(-d);
  return lit(colors[0], l * (1.0 + 0.5 * touch(px, 160.0) * in1));
}`;

/** The beam of a film projector in a dark, hazy room, behind whatever you put inside. */
export function Projector({ variant = "film", colors = projectorColors[variant], pattern = "film", look = "haze", animation = "film", size = 560, spread = 1, angle = 13, offsetX = 0, offsetY = 0, intensity = 1, grain = 0.3, interactive = true, speed, children, className }: ProjectorProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), spread: Math.max(100, size), cone: Math.min(2, Math.max(0.3, spread)), angle: Math.min(60, Math.max(-60, angle)), left: offsetX, lift: offsetY, intensity, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
