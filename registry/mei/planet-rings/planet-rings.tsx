"use client";

import { ShaderCanvas } from "@/registry/mei/shader-gradient/shader-canvas";

/** The dark of space, then the sunlight on the planet and its rings from deep to bright. */
export const planetRingsColors = {
  saturn: ["#050304", "#7A3C1C", "#E9B27C", "#FFF6E6"],
  ice: ["#02060B", "#14507A", "#8AD2EE", "#F4FDFF"],
  cobalt: ["#03040E", "#2438B8", "#86A8FF", "#F3F6FF"],
  coral: ["#0A0306", "#9C2446", "#FF9A8C", "#FFF2EA"],
  violet: ["#06030E", "#4E22A8", "#BE94FF", "#FBF4FF"],
  silver: ["#040506", "#3E4652", "#B4BECC", "#FFFFFF"],
  daylight: ["#F1F2F8", "#8794CC", "#E6BFA4", "#FFFFFF"],
};
const patterns = ["classic", "thin", "spiral", "belt"] as const;
const looks = ["backlit", "sunlit", "eclipse"] as const;
const animations = ["orbit", "sunrise", "sway", "shimmer"] as const;

export type PlanetRingsVariant = keyof typeof planetRingsColors;
export type PlanetRingsPattern = (typeof patterns)[number];
export type PlanetRingsLook = (typeof looks)[number];
export type PlanetRingsAnimation = (typeof animations)[number];
export type PlanetRingsProps = {
  /** daylight is the light one and needs dark text on top; all others are dark. */
  variant?: PlanetRingsVariant;
  /** Your own four CSS colors instead of a variant: the dark of space, then the sunlight from deep to bright. */
  colors?: string[];
  /** Broad rings with fine grooves, a few thin rings, rings wound in a spiral, or a belt of tiny rocks. */
  pattern?: PlanetRingsPattern;
  /** The sun behind the planet, in front of it, or right behind it so only its edge glows. */
  look?: PlanetRingsLook;
  /** The rings turn, the sun travels around the planet, the view tips up and down, or light runs outward over the rings. */
  animation?: PlanetRingsAnimation;
  /** Radius of the planet in px, 20 or more. It shrinks along where there is less than 800 px of width. */
  radius?: number;
  /** Where the middle of the planet is, from the left edge (0) to the right one (1). */
  position?: number;
  /** Moves the planet up, in px; below 0 moves it down. */
  offsetY?: number;
  /** How far you look down on the rings, in degrees: 3 is almost from the side, 85 almost from above. */
  tilt?: number;
  /** How far the rings lean to the right, in degrees; below 0 they lean to the left. */
  roll?: number;
  /** Where the rings begin, counted in planet radii, 1.05 or more. */
  inner?: number;
  /** Where the rings end, counted in planet radii, 4 at most. */
  outer?: number;
  /** How fine the grooves are. */
  detail?: number;
  /** How bright the sunlight is. */
  intensity?: number;
  /** How many stars are in the sky, 0 to 1. */
  stars?: number;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** The rings tilt a little as the cursor moves, as if you look from its side. */
  interactive?: boolean;
  /** 0 freezes the planet. With reduced motion it is always still. */
  speed?: number;
  children?: React.ReactNode;
  className?: string;
};

const shade = `uniform float pattern, look, motion, radius, place, lift, tilt, roll, inner, outer, detail, intensity, stars;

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
float solid(vec3 p) {
  float k = floor(p.z), f = p.z - k;
  f = f * f * (3.0 - 2.0 * f);
  return mix(noise(p.xy + k * 37.3), noise(p.xy + (k + 1.0) * 37.3), f);
}

// one layer of grooves; those finer than a pixel turn into their average
float band(float r, float many, float foot, float seed) {
  many *= detail;
  return mix(0.5, noise(vec2(r * many, seed)), exp(-1.6 * pow(many * foot, 2.0)));
}
// a ring that gets fainter, not thinner, when it is finer than a pixel
float wire(float r, float at, float thick, float foot) {
  float w = sqrt(thick * thick + foot * foot);
  return exp(-pow((r - at) / w, 2.0)) * thick / w;
}
// how thick the rings are at a distance from the planet and an angle around it
float dust(float r, float angle, float foot) {
  float wide = outer - inner, k = (r - inner) / wide, soft = foot * 1.5 + 0.004;
  if (k < -0.1 || k > 1.1) return 0.0;
  float ends = smoothstep(inner - soft, inner + 0.2 * wide + soft, r) * smoothstep(outer + soft, outer - soft, r);
  if (pattern > 0.5 && pattern < 1.5) {
    float at = inner + wide * 0.2, d = 0.05 * ends;
    d += wire(r, inner + wide * 0.16, 0.012 * wide, foot) * 0.45 + wire(r, inner + wide * 0.36, 0.022 * wide, foot) * 0.7;
    d += wire(r, inner + wide * 0.42, 0.006 * wide, foot) * 0.6 + wire(r, inner + wide * 0.66, 0.008 * wide, foot) * 0.6;
    return min(1.0, d + wire(r, inner + wide * 0.9, 0.030 * wide, foot) * (0.7 + 0.5 * band(r, 90.0, foot, 4.0)) + wire(r, inner + wide * 0.975, 0.005 * wide, foot) * 0.7);
  }
  float d = 0.42 * band(r, 7.0, foot, 1.0) + 0.3 * band(r, 23.0, foot, 5.0) + 0.3 * band(r, 71.0, foot, 9.0) + 0.25 * band(r, 210.0, foot, 13.0);
  if (pattern > 1.5 && pattern < 2.5) {
    // two arms, wound tighter towards the outside
    float many = 26.0 * detail, fade = exp(-0.3 * pow(many * foot, 2.0));
    float arm = 0.5 + 0.5 * sin(many * r * (0.75 + 0.12 * r) - 2.0 * angle) * fade;
    return ends * (0.08 + 0.95 * arm * arm * smoothstep(0.3, 0.8, d + 0.1));
  }
  d = smoothstep(0.30, 0.95, d);
  d *= 1.0 - 0.93 * smoothstep(0.022 * wide + soft, 0.022 * wide - soft, abs(k - 0.66) * wide);
  d *= 1.0 - 0.8 * smoothstep(0.006 * wide + soft, 0.006 * wide - soft, abs(k - 0.93) * wide);
  return d * ends;
}
// tiny rocks, each row on its own orbit
float rocks(float r, float angle, float foot, float fine) {
  float row = floor(r * fine), mid = (row + 0.5) / fine, many = floor(mid * fine * 2.2);
  float round1 = (angle / 6.28318 + 0.5) * many + time * (motion < 0.5 ? 0.075 : 0.01) * many / pow(mid, 1.5);
  float cell = floor(round1), some = hash(vec2(mod(cell, many), row + 17.0));
  vec2 d = vec2((round1 - cell - 0.5) * 2.0, (r * fine - row - 0.5) * 2.0);
  float seen = exp(-0.5 * pow(foot * fine, 2.0));
  return mix(0.06, pow(some, 9.0) * smoothstep(1.0, 0.2, length(d)) * 2.2, seen);
}

vec3 shade(vec2 px) {
  bool pale = dot(colors[0], vec3(0.333)) > 0.5, front = look > 0.5 && look < 1.5, dark = look > 1.5;
  // smaller on a phone, or only its dark side would fit
  float unit = radius * ratio * min(1.0, size.x / (800.0 * ratio)), pixel = 1.0 / unit;
  vec2 p = (px - vec2(place * size.x, 0.5 * size.y + lift * ratio)) / unit;
  vec3 deep = palette(0.333), bright = palette(0.667), white = palette(1.0), c = colors[0];
  float lean = motion > 1.5 && motion < 2.5 ? clamp(tilt * (1.0 + 0.55 * sin(time * 0.25)), 0.05, 1.5) : tilt;
  // you see it from where the cursor is
  lean *= 1.0 + 0.4 * gaze().y;
  float aside = roll + 0.09 * gaze().x;
  vec3 eye = vec3(0.0, 0.0, 5.0), dir = normalize(vec3(p, -5.0));
  vec3 n = vec3(sin(aside) * cos(lean), cos(aside) * cos(lean), sin(lean));
  vec3 sun = normalize(front ? vec3(0.80, 0.40, 0.34) : dark ? vec3(0.34, 0.24, -0.9) : vec3(0.78, 0.36, -0.55));
  if (motion > 0.5 && motion < 1.5) {
    // it stays above the rings, or they would go dark
    float a = 0.75 * sin(time * 0.2);
    sun.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * sun.xz;
  }
  float power = intensity * (pale ? 0.8 : 1.0);

  // the planet
  float b = dot(eye, dir), h = b * b - dot(eye, eye) + 1.0, near = 1.0e5;
  float rim = length(eye - dir * b), body = clamp((1.0 - rim) / pixel * 0.5 + 0.5, 0.0, 1.0);
  float lit = smoothstep(-0.35, 0.95, dot(normalize(eye - dir * b), sun)), out1 = max(0.0, rim - 1.0);
  if (dark) lit = 0.3 + 0.7 * smoothstep(-0.4, 0.42, dot(normalize(eye - dir * b), sun));
  float ray = front ? 0.35 : dark ? 1.7 : 1.0;
  if (stars > 0.0 && !pale) c += star(px) * smoothstep(0.0, 0.5, out1);
  c = add(c, deep, (0.7 * exp(-out1 / 0.16) + 0.25 * exp(-out1 / 0.6)) * lit * lit * ray * power, pale);
  c = add(c, bright, 0.8 * exp(-out1 / 0.02) * lit * lit * ray * power, pale);
  if (body > 0.0) {
    near = -b - sqrt(max(0.0, h));
    vec3 s = normalize(eye + dir * near);
    float day = dot(s, sun), lat = dot(s, n), k = -lat / dot(sun, n);
    // clouds in belts that turn with the planet
    vec3 side = normalize(cross(n, vec3(0.0, 0.0, 1.0))), ahead = cross(side, n);
    float a = time * (motion < 0.5 ? 0.05 : 0.015), sx = dot(s, side), sz = dot(s, ahead);
    vec3 at = vec3(cos(a) * sx - sin(a) * sz, lat, sin(a) * sx + cos(a) * sz);
    float swirl = solid(at * vec3(2.2, 9.0, 2.2) + 3.0) - 0.5, belts = lat + 0.014 * swirl;
    float bands = 0.72 + 0.6 * (noise(vec2(belts * 8.0, 3.0)) + 0.5 * noise(vec2(belts * 25.0, 8.0)) - 0.72) + 0.16 * (solid(at * vec3(3.0, 52.0, 3.0)) - 0.5);
    float light = smoothstep(-0.10, 0.9, day);
    if (k > 0.0) {
      vec3 q = s + sun * k;
      light *= 1.0 - 0.85 * dust(length(q), 0.0, 0.012);
    }
    float skin = pow(1.0 - max(0.0, dot(s, -dir)), 4.0);
    vec3 ball = colors[0] * 0.7;
    ball = add(ball, deep, (light * (front ? 1.5 : 2.6) * bands + skin * lit * 0.9) * power, pale);
    ball = add(ball, bright, (light * light * (front ? 0.95 : 2.4) * bands * bands + skin * lit * lit * (front ? 0.4 : 1.4)) * power, pale);
    ball = add(ball, white, (skin * skin * lit * lit * lit * (front ? 0.3 : dark ? 3.4 : 1.8) + (front ? pow(light, 6.0) * bands * 0.25 : 0.0)) * power, pale);
    if (pale) {
      // on a light sky the whole planet is softly lit
      float soft = smoothstep(-0.75, 0.95, day);
      ball = mix(mix(deep * 0.62, deep, 0.35 * soft), mix(bright, white, 0.55 * soft), clamp(soft * (0.45 + 0.5 * bands), 0.0, 1.0));
      if (k > 0.0) ball *= 1.0 - 0.3 * soft * dust(length(s + sun * k), 0.0, 0.012);
    }
    c = mix(c, ball, body);
  }

  // the rings: where the line of sight meets their plane
  float reach = dot(eye, n), away = -reach / dot(dir, n);
  if (away <= 0.0 || (away > near && body >= 1.0)) return c;
  vec3 q = eye + dir * away;
  float r = length(q);
  if (r < inner - 0.1 || r > outer + 0.1) return c;
  // how much of the ring one pixel covers
  vec3 right = normalize(vec3(p + vec2(pixel, 0.0), -5.0)), over = normalize(vec3(p + vec2(0.0, pixel), -5.0));
  float foot = length(vec2(length(eye - right * reach / dot(right, n)) - r, length(eye - over * reach / dot(over, n)) - r));
  vec3 side = normalize(cross(n, vec3(0.0, 0.0, 1.0)));
  float angle = atan(dot(q, cross(side, n)), dot(q, side)), turned = angle + time * (motion < 0.5 ? 0.10 : 0.02);
  float d = dust(r, turned, foot);
  // faint clumps, so you can see the rings turn
  float clump = solid(vec3(cos(turned) * 2.4, sin(turned) * 2.4, r * 7.0));
  d *= 0.72 + 0.56 * smoothstep(0.25, 0.75, clump);
  if (pattern > 2.5) d = 0.30 * d + (rocks(r, angle, foot, 34.0 * detail) + 0.7 * rocks(r, angle + 1.0, foot, 61.0 * detail)) * smoothstep(inner, inner + 0.3 * (outer - inner), r) * smoothstep(outer, outer - 0.2 * (outer - inner), r) * (0.35 + 0.9 * band(r, 5.0, foot, 2.0));
  if (motion > 2.5) d *= 0.55 + 0.95 * pow(0.5 + 0.5 * sin(r * 5.0 - time * 0.9 + 0.7 * sin(angle * 2.0)), 3.0);

  // sunlight, brightest where the rings stand between you and the sun, and the planet's shadow
  float along = dot(q, sun), shadow = along < 0.0 ? smoothstep(0.97, 1.03 - 0.02 * along, length(q - sun * along)) : 1.0;
  float toward = 0.5 + 0.5 * dot(normalize(q), normalize(sun - n * dot(sun, n)));
  float glow = (front ? 0.62 + 0.25 * toward : 0.26 + 1.6 * pow(toward, 3.0)) * shadow;
  float cover = away < near ? 1.0 : 1.0 - body, tone = band(r, 5.0, foot, 21.0);
  vec3 ring = pale ? mix(c, deep * 0.85, 0.6 * min(1.0, d) * cover) : c * (1.0 - 0.75 * min(1.0, d) * cover);
  ring = add(ring, deep, d * glow * (1.5 - tone) * 1.5 * cover * power, pale);
  ring = add(ring, bright, d * d * glow * (0.35 + tone) * 1.5 * cover * power, pale);
  return add(ring, white, d * d * d * glow * glow * 0.5 * cover * power, pale);
}`;

/** A ringed planet with the sun behind it, behind whatever you put inside. */
export function PlanetRings({ variant = "saturn", colors = planetRingsColors[variant], pattern = "classic", look = "backlit", animation = "orbit", radius = 230, position = 0.67, offsetY = 10, tilt = 11, roll = 16, inner = 1.3, outer = 2.6, detail = 1, intensity = 1, stars = 0.3, grain = 0.2, interactive = true, speed, children, className }: PlanetRingsProps) {
  return (
    <ShaderCanvas
      shade={shade}
      colors={colors}
      values={{ pattern: patterns.indexOf(pattern), look: looks.indexOf(look), motion: animations.indexOf(animation), radius: Math.max(20, radius), place: position, lift: offsetY, tilt: (Math.min(85, Math.max(3, tilt)) * Math.PI) / 180, roll: (roll * Math.PI) / 180, inner: Math.min(3.8, Math.max(1.05, inner)), outer: Math.min(4, Math.max(inner + 0.1, outer)), detail: Math.max(0.2, detail), intensity, stars, grain }}
      pointer={interactive}
      speed={speed}
      background={colors[0] ?? "#000"}
      className={className}
    >
      {children}
    </ShaderCanvas>
  );
}
