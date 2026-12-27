"use client";

// Shared by Shader Gradient, Shader Wave, Shader Ray, Dithering, Vortex, Glass Shift, Voxel Wave, ASCII Blaze, ASCII Map, Light Streak and Light Flow: runs a small color shader behind some content.
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type ShaderCanvasProps = {
  /** GLSL defining `vec3 shade(vec2 px)`. Uniforms named in `values` must be declared in it, except `grain`. */
  shade: string;
  /** One to six CSS colors, read in the shader with palette(0.0 to 1.0) or colors[i]. */
  colors: string[];
  /** Extra uniforms: numbers become floats, strings are CSS colors and become vec3. */
  values?: Record<string, number | string>;
  /** Characters the shader can draw with glyph(index, uv), in cells of glyphSize canvas pixels. width and height are of one cell in CSS px. */
  glyphs?: { characters: string; width: number; height: number };
  /** Address of an image the shader can read with texture2D(picture, uv), y up. It is black until loaded. */
  picture?: string;
  speed?: number;
  /** CSS background shown when WebGL is missing. */
  background: string;
  children?: React.ReactNode;
  className?: string;
};

const vertex = "attribute vec2 pos; void main() { gl_Position = vec4(pos, 0.0, 1.0); }";

const before = `
precision highp float;
uniform vec2 size;
uniform float time, ratio, count, grain; // ratio is canvas pixels per CSS px, grain is 0 to 1
uniform vec3 colors[6];
uniform sampler2D sheet, picture;
uniform float glyphCount;
uniform vec2 glyphSize;

float glyph(float i, vec2 uv) { return texture2D(sheet, vec2((i + uv.x) / glyphCount, uv.y)).a; }

float hash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// blends light, not hex values, so mixes stay bright instead of going muddy
vec3 palette(float v) {
  v = clamp(v, 0.0, 1.0) * (count - 1.0);
  vec3 c = colors[0] * colors[0];
  for (int i = 1; i < 6; i++) if (float(i) < count) c = mix(c, colors[i] * colors[i], smoothstep(0.0, 1.0, v - float(i - 1)));
  return sqrt(c);
}
`;
const after = `
void main() {
  vec3 c = shade(gl_FragCoord.xy);
  // stronger where it is bright, like film; the small fixed part hides color banding
  float amount = 0.02 + 0.16 * grain * (0.3 + max(c.r, max(c.g, c.b)));
  gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - 0.5) * amount, 1.0);
}`;

type Gpu = { gl: WebGLRenderingContext; at: (name: string) => WebGLUniformLocation | null };

/** Hands the shader to the graphics card, which may take half a second. `ready` can be asked meanwhile without waiting for it. */
function build(canvas: HTMLCanvasElement, shade: string) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
  if (!gl) return null; // no WebGL: the background style shows instead
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, before + shade + after]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null; // context already lost
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  return { gl, program, ready: () => !parallel || gl.isContextLost() || gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) === true };
}

function finish({ gl, program }: { gl: WebGLRenderingContext; program: WebGLProgram }): Gpu | null {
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

/** Lets the browser turn any CSS color, var() included, into 0-1 rgb. */
function toRgb(canvas: HTMLCanvasElement, color: string) {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); // kept off the graphics card, where reading waits for all other work
  if (!ctx) return [0, 0, 0] as const;
  canvas.style.color = color;
  ctx.fillStyle = getComputedStyle(canvas).color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255] as const;
}

/** All characters side by side at the size they are shown, so none of them is scaled. */
function drawGlyphs(canvas: HTMLCanvasElement, characters: string[], width: number, height: number) {
  const sheet = document.createElement("canvas");
  sheet.width = width * characters.length;
  sheet.height = height;
  const pen = sheet.getContext("2d");
  if (!pen) return null;
  pen.font = `700 ${width / 0.6}px ${getComputedStyle(canvas).fontFamily}`; // monospace characters are 0.6em wide
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  characters.forEach((character, i) => {
    pen.save();
    pen.beginPath();
    pen.rect(i * width, 0, width, height); // wide characters must not spill into their neighbor
    pen.clip();
    pen.fillText(character, (i + 0.5) * width, height * 0.54);
    pen.restore();
  });
  return sheet;
}

export function ShaderCanvas({ shade, colors, values = {}, glyphs, picture, speed = 1, background, children, className }: ShaderCanvasProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const gpu = useRef<Gpu | null>(null);
  const time = useRef(8); // starts mid-flow
  const inView = useInView(ref);
  const [restored, setRestored] = useState(0);
  const [loaded, setLoaded] = useState(0); // counts up when the shader or the picture is there
  const settings = JSON.stringify({ colors, values, glyphs }); // compared by content: callers pass new objects every render

  // the browser can drop the GPU context (sleep, too many canvases); rebuild when it comes back
  useEffect(() => {
    const canvas = ref.current!;
    const pause = gpu.current ? 0 : 1200; // on a first visit the graphics card is busy with the page itself for about a second, and asking it for WebGL would freeze the page until then
    gpu.current = null;
    const image = new Image();
    let building: ReturnType<typeof build> | undefined;
    // asked again and again instead of waited for, so the page never stands still
    let timer = setTimeout(function start() {
      building ??= build(canvas, shade);
      if (!building) return;
      if (!building.ready()) return void (timer = setTimeout(start, 16));
      gpu.current = finish(building);
      if (!gpu.current) return;
      setLoaded((n) => n + 1);
      if (!picture) return;
      const { gl, at } = gpu.current;
      image.onload = () => {
        gl.activeTexture(gl.TEXTURE1); // the first one holds the characters
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(at("picture"), 1);
        setLoaded((n) => n + 1);
      };
      image.src = picture;
    }, pause);
    const lost = (e: Event) => e.preventDefault(); // asks the browser to restore it
    const back = () => setRestored((n) => n + 1);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", back);
    return () => {
      clearTimeout(timer);
      image.onload = null;
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", back);
    };
  }, [shade, picture, restored]);

  useEffect(() => {
    const canvas = ref.current!;
    if (!gpu.current || !inView) return;
    const { gl, at } = gpu.current;
    const { colors, values, glyphs } = JSON.parse(settings) as Required<Pick<ShaderCanvasProps, "colors" | "values">> & Pick<ShaderCanvasProps, "glyphs">;
    // shortcut: read once per change, so var() colors that differ by theme need a re-render after a theme switch
    const list = (colors.length ? colors : ["#000"]).slice(0, 6).map((c) => toRgb(canvas, c));
    gl.uniform3fv(at("colors"), list.flat());
    gl.uniform1f(at("count"), list.length);
    for (const [name, value] of Object.entries(values)) {
      if (typeof value === "number") gl.uniform1f(at(name), value);
      else gl.uniform3f(at(name), ...toRgb(canvas, value));
    }
    const clock = at("time");

    const draw = () => {
      gl.uniform1f(clock, time.current);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const texture = glyphs ? gl.createTexture() : null;
    let drawn = ""; // which sheet of characters the texture holds
    const resize = () => {
      const ratio = Math.min(2, devicePixelRatio || 1); // past 2x costs a lot and looks the same
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at("size"), canvas.width, canvas.height);
      gl.uniform1f(at("ratio"), ratio);
      if (glyphs) {
        const characters = [...glyphs.characters];
        const width = Math.max(2, Math.round(glyphs.width * ratio));
        const height = Math.max(2, Math.round(glyphs.height * ratio));
        const id = `${width} ${height}`;
        const sheet = id === drawn ? null : drawGlyphs(canvas, characters, width, height);
        if (sheet) {
          drawn = id;
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
          for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
          for (const size of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, size, gl.NEAREST);
          gl.uniform1f(at("glyphCount"), characters.length);
          gl.uniform2f(at("glyphSize"), width, height);
        }
      }
      draw(); // resizing clears the canvas
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let frame = 0;
    if (!reduce && speed !== 0) {
      let last = performance.now();
      const tick = (now: number) => {
        // capped so returning to a background tab doesn't jump
        time.current += (Math.min(100, Math.max(0, now - last)) / 1000) * speed;
        last = now;
        draw();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      gl.deleteTexture(texture);
    };
  }, [shade, settings, speed, reduce, inView, restored, loaded]);

  return (
    <div style={{ background }} className={cn("relative isolate overflow-hidden", className)}>
      {/* black until the first drawing, so the background shows through until then */}
      <canvas ref={ref} aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 size-full font-mono transition-opacity duration-500 motion-reduce:transition-none", !loaded && "opacity-0")} />
      {children}
    </div>
  );
}
