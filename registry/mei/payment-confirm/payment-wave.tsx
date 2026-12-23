"use client";

import * as React from "react";

/** Seconds: sparks gather for LEAD, the front crosses the card in SWEEP, then its light fades on the edges until END. */
const LEAD = 0.22;
const SWEEP = 0.62;
const END = 2.8;
const CURVE = 1.35; // the front speeds up as it goes; the shader uses the same number

export type WaveKind = "rainbow" | "green";

/** Where the wave starts (a flat line for a button, a point for an icon) and how far it has to go, in the card's px. */
export function measureWave(card: HTMLElement) {
  const scale = card.getBoundingClientRect().width / card.offsetWidth || 1; // the card may sit in a scaled parent
  const box = (el: Element) => {
    const a = el.getBoundingClientRect(), b = card.getBoundingClientRect();
    return { x: (a.left + a.width / 2 - b.left) / scale, y: (a.top + a.height / 2 - b.top) / scale, half: a.width / scale / 2 };
  };
  const start = box(card.querySelector("[data-wave-origin]") ?? card);
  const half = start.half > 60 ? start.half * 0.3 : 0;
  const distance = (x: number, y: number) => Math.hypot(Math.max(0, Math.abs(x - start.x) - half), y - start.y);
  const w = card.offsetWidth, h = card.offsetHeight;
  const reach = Math.max(1, ...[[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => distance(x, y)));
  return {
    x: start.x, y: start.y, half, reach,
    /** When the front gets to an element, and which way it pushes. */
    hit(el: Element) {
      const p = box(el);
      const d = distance(p.x, p.y);
      return { at: LEAD + 0.06 + SWEEP * (d / reach) ** (1 / CURVE), x: d ? (p.x - start.x) / Math.hypot(p.x - start.x, p.y - start.y) : 0, y: d ? (p.y - start.y) / Math.hypot(p.x - start.x, p.y - start.y) : 0 };
    },
  };
}

const vertex = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";
const fragment = `
precision highp float;
uniform vec2 size, origin;
uniform float px, half_, reach, radius, t, rainbow;
uniform vec3 outerL, outerR, innerL, innerR;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * px - gl_FragCoord.y) / px; // px from the top left, like the page
  vec2 q = p - origin;
  float side = clamp(q.x / size.x + 0.5, 0.0, 1.0); // 0 left, 1 right
  float d = length(vec2(max(0.0, abs(q.x) - half_), q.y));
  float go = clamp((t - ${LEAD.toFixed(2)}) / ${SWEEP.toFixed(2)}, 0.0, 1.0);
  float front = reach * 1.12 * pow(go, ${CURVE.toFixed(2)});
  float turn = atan(q.y, q.x + 0.001); // whole multiples only, or a seam shows where the angle wraps
  float lump = (sin(turn * 2.0 + 0.6 + t) * 14.0 + sin(turn * 3.0 - t * 1.4) * 9.0) * min(1.0, front / 200.0);
  float x = d + lump - front; // px ahead of the front
  float grow = 0.55 + 0.75 * go;

  // the front itself: color ahead, a white ridge, a haze behind
  float on = smoothstep(${(LEAD - 0.06).toFixed(2)}, ${(LEAD + 0.12).toFixed(2)}, t) * (1.0 - smoothstep(${(LEAD + SWEEP * 0.8).toFixed(2)}, ${(LEAD + SWEEP + 0.25).toFixed(2)}, t));
  vec3 outer = mix(outerL, outerR, smoothstep(0.2, 0.85, side));
  vec3 inner = mix(innerL, innerR, smoothstep(0.35, 0.8, side));
  float ahead = (x - 16.0 * grow) / (24.0 * grow), ridge = (x + 6.0) / (13.0 * grow), haze = (x + 48.0 * grow) / (46.0 * grow);
  vec3 col = on * (outer * exp(-ahead * ahead) * 0.72 + vec3(0.8, 0.77, 0.8) * exp(-ridge * ridge) * 0.62 + inner * exp(-haze * haze) * 0.62);

  // light left behind on the edges the front has passed, bulging inward and dying away
  vec2 c = abs(p - size * 0.5) - size * 0.5 + radius;
  float e = -(length(max(c, 0.0)) + min(max(c.x, c.y), 0.0) - radius);
  vec2 at01 = p / size;
  float fade = 1.0 - smoothstep(0.85, 2.1, t);
  float bulge = (0.5 + 0.5 * sin(at01.x * 5.0 + at01.y * 7.0 + 1.0 + t * 0.7)) * (0.5 + 0.5 * sin(at01.y * 9.0 - at01.x * 4.0 + 3.0 - t * 0.6));
  float passed = smoothstep(10.0, -40.0, x);
  vec3 hue = mix(mix(innerL, outerL, 0.5 + 0.5 * sin(at01.x * 4.0 + at01.y * 6.0)), 0.56 + 0.34 * cos(6.28318 * (at01.y * 0.75 - at01.x * 0.55 + t * 0.08 + vec3(0.0, 0.33, 0.67))), rainbow);
  float width = (4.0 + 46.0 * bulge) * (0.35 + 0.65 * fade);
  col += passed * hue * (exp(-e / width) * fade * mix(0.9, 0.75, rainbow));
  col += passed * mix(hue, vec3(0.8), 0.4) * exp(-max(e, 0.0) / 0.9) * (1.0 - smoothstep(1.6, ${END.toFixed(2)}, t)) * 0.6;

  // sparks thrown out from the start
  for (int i = 0; i < 54; i++) {
    float n = float(i);
    float a = atan(size.y * 0.5 - origin.y, 0.001) + (hash(n) - 0.5) * (half_ > 0.0 ? 2.2 : 6.283);
    float age = t - 0.05 - hash(n + 40.0) * 0.35;
    float far = (30.0 + reach * 0.85 * hash(n + 80.0)) * (1.0 - exp(-max(age, 0.0) * 2.2));
    vec2 at = origin + vec2((hash(n + 9.0) - 0.5) * 2.6 * half_, 0.0) + vec2(cos(a), sin(a)) * far + vec2(noise(n + t * 1.5) - 0.5, noise(n + 50.0 + t * 1.5) - 0.5) * 14.0;
    float life = smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.7, 1.9, age)) * (0.45 + 0.55 * noise(n * 3.0 + t * 9.0));
    col += vec3(0.95) * life * 0.8 * smoothstep(0.75 + 0.7 * hash(n + 5.0), 0.1, length(p - at));
  }

  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col, max(col.r, max(col.g, col.b))); // premultiplied, so it tints light cards too
}`;

const palettes: Record<WaveKind, Record<"outerL" | "outerR" | "innerL" | "innerR", [number, number, number]>> = {
  rainbow: { outerL: [1, 0.24, 0.66], outerR: [1, 0.55, 0.28], innerL: [0.5, 0.26, 0.72], innerR: [0.1, 0.52, 0.62] },
  green: { outerL: [0.4, 0.8, 0.06], outerR: [0.45, 0.78, 0.1], innerL: [0, 0.5, 0.24], innerR: [0.02, 0.56, 0.24] },
};

/** Plays the light of one wave over its positioned parent, then removes itself. Without WebGL it shows nothing. */
export function PaymentWave({ kind }: { kind: WaveKind }) {
  const host = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const card = host.current?.parentElement;
    if (!card || !host.current) return;
    const began = performance.now(); // before the shader compiles, so the light stays in step with the content
    // made here, not in the markup: a canvas whose context was released can't get a new one
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", { antialias: false, depth: false });
    if (!gl) return;
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, "a");
    gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);

    const ratio = Math.min(2, devicePixelRatio || 1); // past 2x costs a lot and looks the same
    const w = card.offsetWidth, h = card.offsetHeight;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    canvas.style.cssText = "display:block;width:100%;height:100%";
    host.current.append(canvas);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const at = (name: string) => gl.getUniformLocation(program, name);
    const wave = measureWave(card);
    gl.uniform2f(at("size"), w, h);
    gl.uniform2f(at("origin"), wave.x, wave.y);
    gl.uniform1f(at("px"), ratio);
    gl.uniform1f(at("half_"), wave.half);
    gl.uniform1f(at("reach"), wave.reach);
    gl.uniform1f(at("radius"), parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0);
    gl.uniform1f(at("rainbow"), kind === "rainbow" ? 1 : 0);
    for (const [name, color] of Object.entries(palettes[kind])) gl.uniform3f(at(name), ...color);

    let frame = 0;
    const draw = () => {
      const t = (performance.now() - began) / 1000;
      if (t > END) return canvas.remove();
      gl.uniform1f(at("t"), t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [kind]);
  return <span ref={host} aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[inherit]" />;
}
