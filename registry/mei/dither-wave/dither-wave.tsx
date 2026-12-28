"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { followPointer, type Hand } from "@/registry/mei/shader-gradient/follow-pointer";

export type DitherWaveVariant = "dither" | "halftone";

export type DitherWaveProps = {
  /** dither: square pixels in a retro pattern. halftone: round ink dots that grow and merge, like newsprint. */
  variant?: DitherWaveVariant;
  /** Any CSS color. The gaps are transparent, so the page or a bg-* class shows through. */
  color?: string;
  /** Size of one dither dot in px. Halftone dots sit three times this far apart. */
  pixelSize?: number;
  /** Dither only. Tones including the empty one: 2 is pure on/off, higher is smoother. */
  levels?: number;
  /** Distance between crests in px. */
  waveSize?: number;
  /** How far the crests bend; 0 gives straight bands. */
  amplitude?: number;
  /** The waves light up around the cursor. */
  interactive?: boolean;
  /** 1 is normal, 0 freezes the waves. */
  speed?: number;
  /** Content shown on top of the waves. */
  children?: React.ReactNode;
  className?: string;
};

const vertex = "attribute vec2 pos; void main() { gl_Position = vec4(pos, 0.0, 1.0); }";

// For dither the canvas has one real pixel per dot and CSS scales it up; halftone draws round dots at full resolution.
// unit is the CSS px one canvas pixel covers, which keeps the waves the same size either way. spacing is 0 for dither.
const fragment = `
precision highp float;
uniform float time, unit, spacing, levels, waveSize, amplitude;
uniform vec4 color;
uniform vec3 cursor; // where the pointer is in canvas pixels, and how present it is, 0 to 1

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// 8x8 ordered (Bayer) threshold, built up from the 2x2 one
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(a * 0.5) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(a * 0.5) * 0.25 + bayer2(a); }

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 p = cell * unit / waveSize;
  float swell = noise(p * 0.7 + vec2(time * 0.12, -time * 0.05));
  float bend = 0.3 * sin(p.x * 1.3 + time * 0.5) + 0.15 * sin(p.x * 2.9 - time * 0.35) + swell;
  float wave = 0.5 + 0.5 * sin(6.2832 * (p.y + amplitude * bend) - time * 0.6);
  float light = wave * wave * (0.35 + 0.65 * noise(p * 0.5 - time * 0.08 + 9.0));
  // the waves light up around the cursor
  vec2 off = (gl_FragCoord.xy - cursor.xy) * unit / 150.0;
  light += 0.6 * cursor.z * exp(-dot(off, off)) * (0.35 + 0.65 * wave);
  float tone;
  if (spacing > 0.0) {
    // a print screen turned 45 degrees: ink wherever the light beats it, so dots swell, touch, then merge
    vec2 grid = mat2(0.7071, 0.7071, -0.7071, 0.7071) * cell * unit * 6.2832 / spacing;
    float screen = 0.5 + 0.25 * (cos(grid.x) + cos(grid.y));
    float soft = 1.6 * unit / spacing; // about one pixel of smoothing at the rim
    tone = smoothstep(-soft, soft, light * 1.3 - 0.06 - soft + screen - 1.0);
  } else {
    float steps = levels - 1.0;
    tone = min(1.0, floor(light * 1.25 * steps + bayer8(cell)) / steps);
  }
  gl_FragColor = vec4(color.rgb, 1.0) * color.a * tone;
}`;

type Gpu = { gl: WebGLRenderingContext; at: (name: string) => WebGLUniformLocation | null };

function setup(canvas: HTMLCanvasElement): Gpu | null {
  const gl = canvas.getContext("webgl", { antialias: false, depth: false });
  if (!gl) return null; // no WebGL: the background is simply empty
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null; // context already lost
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  // one triangle big enough to cover the whole canvas
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, "pos");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  return { gl, at: (name) => gl.getUniformLocation(program, name) };
}

/** Lets the browser turn any CSS color, var() included, into 0-1 rgba. */
function toRgba(canvas: HTMLCanvasElement) {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return [1, 1, 1, 1] as const;
  ctx.fillStyle = getComputedStyle(canvas).color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255, a / 255] as const;
}

/** Slow waves drawn in retro dither or halftone dots, behind whatever you put inside. */
export function DitherWave({ variant = "dither", color = "#4F7CFF", pixelSize = 4, levels = 4, waveSize = 220, amplitude = 1, interactive = true, speed = 1, children, className }: DitherWaveProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const gpu = useRef<Gpu | null>(null);
  const time = useRef(12); // starts mid-flow
  const hand = useRef<Hand>({ x: 0.5, y: 0.5, power: 0 });
  const inView = useInView(ref);
  const [restored, setRestored] = useState(0);

  // the browser can drop the GPU context (sleep, too many canvases); rebuild when it comes back
  useEffect(() => {
    const canvas = ref.current!;
    gpu.current = setup(canvas);
    const lost = (e: Event) => e.preventDefault(); // asks the browser to restore it
    const back = () => setRestored((n) => n + 1);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", back);
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
    };
  }, [restored]);

  useEffect(() => {
    const canvas = ref.current!;
    if (!gpu.current || !inView) return;
    const { gl, at } = gpu.current;
    const dot = Math.max(1, pixelSize);
    const halftone = variant === "halftone";
    // shortcut: read once per change, so a var() color that differs by theme needs a re-render after a theme switch
    gl.uniform4f(at("color"), ...toRgba(canvas));
    gl.uniform1f(at("spacing"), halftone ? dot * 3 : 0);
    gl.uniform1f(at("levels"), Math.max(2, Math.round(levels)));
    gl.uniform1f(at("waveSize"), Math.max(1, waveSize));
    gl.uniform1f(at("amplitude"), amplitude);
    const clock = at("time"), spot = at("cursor");

    const draw = () => {
      gl.uniform1f(clock, time.current);
      gl.uniform3f(spot, hand.current.x * canvas.width, (1 - hand.current.y) * canvas.height, interactive ? hand.current.power : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const resize = () => {
      const box = canvas.parentElement!;
      const unit = halftone ? 1 / Math.min(2, devicePixelRatio || 1) : dot;
      const [w, h] = [Math.ceil(box.clientWidth / unit), Math.ceil(box.clientHeight / unit)];
      gl.uniform1f(at("unit"), unit);
      canvas.width = w;
      canvas.height = h;
      // rounded up to whole dots (the parent clips the rest), so every dot is the same size
      canvas.style.width = `${w * unit}px`;
      canvas.style.height = `${h * unit}px`;
      gl.viewport(0, 0, w, h);
      draw(); // resizing clears the canvas
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement!);

    let frame = 0;
    const listening = new AbortController();
    if (!reduce && (speed !== 0 || interactive)) {
      const follow = interactive ? followPointer(canvas, hand.current, listening.signal) : () => false;
      let last = performance.now();
      const tick = (now: number) => {
        // capped so returning to a background tab doesn't jump
        const step = Math.min(100, Math.max(0, now - last)) / 1000;
        time.current += step * speed;
        last = now;
        if (follow(step) || speed !== 0) draw();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      listening.abort();
    };
  }, [variant, color, pixelSize, levels, waveSize, amplitude, interactive, speed, reduce, inView, restored]);

  return (
    <div className={cn("relative isolate overflow-hidden", className)}>
      <canvas ref={ref} aria-hidden style={{ color, imageRendering: variant === "halftone" ? "auto" : "pixelated" }} className="pointer-events-none absolute left-0 top-0 -z-10 max-w-none" />
      {children}
    </div>
  );
}
