"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The slopes, then the crests. */
export const voxelWaveColors = {
  violet: ["#30109A", "#BFADF0"],
  ocean: ["#0A3FB0", "#9BE3FF"],
  emerald: ["#04705A", "#A8F5CF"],
  rose: ["#9A0B5B", "#FFB3D1"],
  ember: ["#A32005", "#FFC27A"],
  mono: ["#3C3C46", "#F4F4F6"],
} satisfies Record<string, [string, string]>;
const patterns = ["ridges", "ripple", "peaks"] as const;

export type VoxelWaveVariant = keyof typeof voxelWaveColors;
export type VoxelWavePattern = (typeof patterns)[number];

export type VoxelWaveProps = {
  variant?: VoxelWaveVariant;
  /** Your own two CSS colors instead of a variant: the slopes, then the crests. */
  colors?: [string, string];
  /** Long ridges rolling in, rings running outwards, or separate hills. */
  pattern?: VoxelWavePattern;
  /** Any CSS color behind the light. Dark colors show it best. */
  background?: string;
  /** Width of the nearest voxels in px. */
  voxelSize?: number;
  /** How high the waves rise: 1 is normal, 0 is flat. */
  height?: number;
  /** How far the horizon bends: 1 is normal, 0 is straight. */
  curve?: number;
  /** Where the horizon lies: 0 is the bottom, 1 is the top. */
  horizon?: number;
  /** How bright the light is: 1 is normal, 0 turns it off. */
  intensity?: number;
  /** Light above the horizon: 1 is normal, 0 turns it off. */
  glow?: number;
  /** The land swells under the cursor. */
  interactive?: boolean;
  /** 1 is normal, 0 freezes the waves. */
  speed?: number;
  /** Content shown on top. */
  children?: React.ReactNode;
  className?: string;
};

// The eye is 1 above the ground, which falls away as bend.x * x² + bend.y * z².
const shade = `
uniform vec3 backdrop;
uniform float pattern, voxel, height, curve, horizon, intensity, glow;

// 0 in the valleys to 1 on the highest crests; the land itself moves towards the eye
float land(vec2 p) {
  float t = time * 0.52;
  if (pattern > 1.5) {
    vec2 q = p + vec2(0.0, t / 17.0);
    float hills = (0.5 + 0.5 * sin(q.x * 11.0 + 1.6 * sin(q.y * 5.0))) * (0.5 + 0.5 * sin(q.y * 15.0 + 1.3 * sin(q.x * 6.0)));
    return pow(hills, 0.8) * (0.55 + 0.45 * noise(q * 5.0));
  }
  if (pattern > 0.5) {
    float r = length((p - vec2(0.0, 1.45)) * vec2(1.0, 1.15));
    return (0.5 + 0.5 * sin(r * 21.0 - t * 2.0)) * (0.6 + 0.4 * noise(p * 5.0 + t * 0.2)) * (1.0 - 0.35 * smoothstep(0.3, 1.6, r));
  }
  vec2 q = p + vec2(0.0, t / 17.0);
  float ridge = 0.5 + 0.5 * sin(q.y * 17.0 + 0.7 * sin(q.x * 2.6 + q.y * 2.0) + 3.4 * (noise(vec2(q.x * 4.6, q.y * 3.0)) - 0.5));
  float lumps = smoothstep(0.1, 0.75, noise(vec2(q.x * 5.0 + 3.0, q.y * 6.0)));
  return pow(ridge, 1.5) * (0.5 + 0.5 * lumps);
}

// the land swells under the cursor
vec2 hand = vec2(0.0);
float held = 0.0;
float wave(vec2 p) {
  float v = land(p);
  if (held <= 0.0) return v;
  vec2 d = (p - hand) / 0.2;
  return mix(v, 1.0, 0.9 * held * exp(-dot(d, d)));
}

// a line of voxels across f, w is how many of them one pixel spans; too fine to draw, it becomes its own average
float tiles(float f, float w) {
  float inside = 0.5 - abs(fract(f) - 0.5);
  return mix(smoothstep(0.15 - w * 0.5, 0.15 + w * 0.5, inside), 0.7, smoothstep(0.3, 0.75, w));
}

vec3 shade(vec2 px) {
  float rise = 0.07 * height;
  vec2 bend = vec2(0.06 * curve, 0.16);
  float x = (px.x - 0.5 * size.x) / size.y;
  float c = bend.x * x * x + bend.y;
  float edge = -2.0 * sqrt(c);                                      // slope at which a line of sight just touches the ground
  float y = px.y / size.y - horizon - 2.0 * sqrt(bend.y);
  vec3 ray = vec3(x, y, 1.0);
  // where the cursor points at the ground; above the horizon, the land under it far away
  vec2 h = vec2(cursor.x - 0.5 * size.x, cursor.y) / size.y - vec2(0.0, horizon + 2.0 * sqrt(bend.y));
  float bent = bend.x * h.x * h.x + bend.y;
  h.y = min(h.y, -2.0 * sqrt(bent) - 0.1);
  float deep = h.y * h.y - 4.0 * bent;
  if (cursor.z > 0.0) {
    held = cursor.z;
    hand = vec2(h.x, 1.0) * (-h.y - sqrt(deep)) / (2.0 * bent);
  }
  float aside = exp(-x * x * 1.5);

  float over = max(0.0, y - edge);
  vec3 air = mix(colors[0], colors[1], 0.12);
  vec3 sky = backdrop + glow * (0.2 + 0.8 * aside) * air * (0.36 * exp(-over / 0.05) + 0.26 * exp(-over / 0.17));

  // only where the line of sight is between the ground and the highest crest can it meet a wave
  float top = y * y - 4.0 * c * (1.0 - rise);
  if (y > 0.0 || top < 0.0) return sky;
  float from = (-y - sqrt(top)) / (2.0 * c);
  float low = y * y - 4.0 * c;
  float to = low > 0.0 ? (-y - sqrt(low)) / (2.0 * c) : (-y + sqrt(top)) / (2.0 * c);

  #define GROUND(q) (rise * wave(q) - dot(bend, (q) * (q)))
  #define ABOVE(s) (1.0 + y * (s) - GROUND(ray.xz * (s)))
  float gap = (to - from) / 30.0, s = from, last = ABOVE(from), now = last, miss = 1.0;
  bool met = false;
  for (int i = 0; i < 30; i++) {
    s += gap;
    now = ABOVE(s);
    if (now < 0.0) { met = true; break; }
    miss = min(miss, now / s);
    last = now;
  }
  if (met) s -= gap * clamp(-now / max(last - now, 0.0001), 0.0, 1.0);

  // voxels keep their size on screen: this is one of them where the bottom edge meets the ground
  float cell = voxel * ratio / size.y * 0.85;
  bool large = cell > 0.025;                                        // few enough to walk them all, for outlines made of cubes
  vec3 blur = sky + intensity * aside * 0.4 * mix(air, colors[1], 0.5) * exp(-miss / 0.005);            // the crests on the horizon are out of focus
  if (!large && !met && low <= 0.0) return blur;
  float wide = s / (size.y * cell);                                 // voxels per pixel, across
  float face = 1.0, lines = 1.0;
  vec2 at = ray.xz * s;
  if (wide < 0.75) {
    // walk from voxel to voxel, around the point found above, to meet the cube itself
    float t = large ? from : max(from, s - cell * 3.0 / max(0.2, -y));
    vec2 id = floor(ray.xz * t / cell), way = vec2(x < 0.0 ? -1.0 : 1.0, 1.0);
    vec2 each = cell / max(abs(ray.xz), 0.0001);
    vec2 next = ((id + max(way, 0.0)) * cell - ray.xz * t) / (abs(ray.xz) * way + vec2(ray.x == 0.0 ? 0.0001 : 0.0, 0.0));
    next = t + abs(next);
    bool sideways = false, hit = false;
    for (int i = 0; i < 90; i++) {
      if (large ? t > to + cell : i > 13) break;
      vec2 middle = (id + 0.5) * cell;
      float tall = GROUND(middle);
      float leave = min(next.x, next.y);
      float here = 1.0 + y * t;
      if (here < tall) {                                            // the front or side of a cube
        vec3 p = vec3(ray.x * t, tall - here, t) / cell;                // rows are counted from the top down
        face = sideways ? 0.42 : 0.6;
        lines = tiles(sideways ? p.z : p.x, wide) * tiles(p.y, wide);
        at = middle;
        hit = true;
        break;
      }
      if (1.0 + y * leave < tall) {                                 // its top
        vec2 p = ray.xz * (tall - 1.0) / y / cell;
        lines = tiles(p.x, wide) * tiles(p.y, wide / max(0.12, -y * 0.8));
        at = middle;
        hit = true;
        break;
      }
      sideways = next.x < next.y;
      if (sideways) { id.x += way.x; next.x += each.x; } else { id.y += 1.0; next.y += each.y; }
      t = leave;
    }
    if (large && !hit) return blur;
  } else lines = 0.55;

  float v = wave(at);
  float far = smoothstep(0.5, 1.5, s);
  float crest = smoothstep(0.56, 0.8, v) * (0.3 + 0.7 * far) * aside;
  vec3 light = colors[0] * (0.09 + 0.76 * smoothstep(0.25, 0.68, v) * (0.6 + 0.4 * far)) * (0.35 + 0.65 * aside);
  light = mix(light, colors[1], crest * 0.9) * mix(face, 1.0, far * 0.6) * (0.12 + 0.88 * mix(lines, 0.8, smoothstep(1.2, 1.9, s)));
  float haze = exp((y - edge) / 0.04);                              // the farthest waves stand in the glow
  return backdrop * 0.8 + light * intensity + (sky - backdrop) * haze * 0.7;
}`;

/** A land of small cubes with waves rolling through it, behind whatever you put inside. */
export function VoxelWave({ variant = "ember", colors = voxelWaveColors[variant], pattern = "ridges", background = "#0B090F", voxelSize = 10, height = 1, curve = 0, horizon = 0.5, intensity = 1, glow = 1, interactive = true, speed, children, className }: VoxelWaveProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ backdrop: background, pattern: patterns.indexOf(pattern), voxel: Math.max(2, voxelSize), height: Math.max(0, height), curve: Math.max(0, curve), horizon, intensity, glow }}
      pointer={interactive}
      speed={speed}
      background={`radial-gradient(120% 60% at 50% 100%, ${colors[0]}, transparent) ${background}`}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
