"use client";

// Shared by Shader Gradient, Shader Wave, Shader Ray, Dithering, Vortex, Glass Shift, Voxel Wave, ASCII Blaze, ASCII Map, Light Streak, Light Flow, Topograph, Liquid Glass, Eclipse, Aurora, Liquid Chrome, Nebula, Caustics, Orb, Marble, Ridgeline, Black Hole, Light Beam, Planet Rings, Heatwave, Vinyl, Galaxy, Glass Grid, Portal, Filament, Blades, Ferrofluid, Obsidian, Ripple, Window Light, Curtain, Reeded Glass, Silk, Brushed Metal, Neon, Wet Asphalt, Guilloché, Light Trails, Strands, Lava Lamp, Colonnade, Iridescence, Agate, Projector, Dither Butterfly, Leather, Walnut, Laser, Oscilloscope, Fiber Optics, Plasma, Twist, Silicon, Mirror Ball, Origami, LED Wall, Dither Cloud, Dither Knot, Dither Drape, Dither Jellyfish, Dither Ribbon, ASCII Eye, ASCII Helix, ASCII Tree, ASCII Koi, ASCII City, Carbon Fiber, Slats, Echo, Twisted Glass, Turbine, Aperture, Chain, Tiger Eye, ASCII Lily, Piano, Halo, Cradle: runs a small color shader behind some content.
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { followPointer } from "@/registry/mei/shader-gradient/follow-pointer";
import { cn } from "@/lib/utils";

export type ShaderCanvasProps = {
  /** GLSL defining `vec3 shade(vec2 px)`. Uniforms named in `values` must be declared in it, except `grain`. */
  shade: string;
  /** One to six CSS colors, read in the shader with palette(0.0 to 1.0) or colors[i]. */
  colors: string[];
  /** Extra uniforms: numbers become floats, strings are CSS colors and become vec3. */
  values?: Record<string, number | string>;
  /** Characters the shader can draw with glyph(index, uv), in cells of glyphSize canvas pixels. width and height are of one cell in CSS px. With `once`, shade() is first asked for one color per cell, with `asking` at 1 and px in cells from the corner of a grid one cell larger on every side. In the real picture it reads them from `aaFirst`: much faster for a costly scene. */
  glyphs?: { characters: string; width: number; height: number; once?: boolean };
  /** Address of an image the shader can read with texture2D(picture, uv), y up. It is black until loaded. One of 256, 512, 1024 or 2048 px on both sides repeats, and stays smooth in the distance. */
  picture?: string;
  /** Fills `cursor`, which every shader has (x and y in canvas pixels, y up, then how present it is, 0 to 1), and `uniform vec3 clicks[4]` (x, y, then seconds since that click, 0 for none). Works at speed 0 too. */
  pointer?: boolean;
  /** Smooths jagged edges. Off only for a slow shader whose own edges are soft in every pattern: it can double the work. Letters never need it. */
  smooth?: boolean;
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
uniform float glyphCount, asking;
uniform sampler2D aaFirst; // what was drawn first and kept aside
uniform vec2 glyphSize;
uniform vec3 cursor;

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
// 1 at the cursor, fading out over "far" CSS px; 0 without one
float touch(vec2 px, float far) { vec2 d = (px - cursor.xy) / (far * ratio); return cursor.z * exp(-dot(d, d)); }
// where the cursor is, seen from the middle: -1 to 1 at the edges; 0 without one
vec2 gaze() { return (cursor.xy / size * 2.0 - 1.0) * cursor.z; }
`;
// Smooth edges (anti-aliasing) for every shader. Turn 0 draws the whole picture and keeps it aside in `aaFirst`. Turn 1 shows it. The turns
// after that draw only the pixels that differ from their neighbors again, each time a little to the side, and are averaged with it.
const after = `
uniform vec2 aaShift; // in canvas pixels
uniform float aaTurn;
void main() {
  if (aaTurn > 0.5) {
    vec2 at = gl_FragCoord.xy / size, one = 1.0 / size;
    vec4 here = texture2D(aaFirst, at);
    vec4 near = vec4(texture2D(aaFirst, at + vec2(one.x, 0)).a, texture2D(aaFirst, at - vec2(one.x, 0)).a, texture2D(aaFirst, at + vec2(0, one.y)).a, texture2D(aaFirst, at - vec2(0, one.y)).a);
    float most = max(max(near.x, near.y), max(near.z, near.w)), least = min(min(near.x, near.y), min(near.z, near.w));
    gl_FragColor = vec4(here.rgb, 1.0);
    if (aaTurn < 1.5) return;
    if (max(most, here.a) - min(least, here.a) < 0.04) discard;
  }
  vec3 c = shade(gl_FragCoord.xy + aaShift);
  if (asking > 0.5) { gl_FragColor = vec4(c, 1.0); return; }
  // stronger where it is bright, like film; the small fixed part hides color banding
  float amount = 0.02 + 0.16 * grain * (0.3 + max(c.r, max(c.g, c.b)));
  gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - 0.5) * amount, dot(c, vec3(0.3333))); // the brightness without grain, to find edges by
}`;
/** Where in a pixel each drawing looks, in pixels from its middle. Sharp screens and very large ones use the first two. */
const shifts = [[-0.125, -0.375], [0.125, 0.375], [0.375, -0.125], [-0.375, 0.125]];

// on a first visit the graphics card is busy with the page itself for about a second, and asking it for WebGL would freeze the page until then
const calm = performance.now() + 1200;

const CLICKS = 4, CLICK_LIFE = 6; // how many clicks the shader knows of, and for how many seconds

/** WebGL can only repeat an image, and make it smaller beforehand for the distance, if its sides are powers of two. */
function tile(gl: WebGLRenderingContext, { width, height }: HTMLImageElement) {
  const repeats = [width, height].every((side) => side > 0 && (side & (side - 1)) === 0);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, repeats ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, repeats ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (!repeats) return;
  gl.generateMipmap(gl.TEXTURE_2D);
  const slant = gl.getExtension("EXT_texture_filter_anisotropic"); // sharper where the surface is seen from the side
  if (slant) gl.texParameterf(gl.TEXTURE_2D, slant.TEXTURE_MAX_ANISOTROPY_EXT, 8);
}

type Gpu = { gl: WebGLRenderingContext; at: (name: string) => WebGLUniformLocation | null; first: WebGLTexture | null; aside: WebGLFramebuffer | null };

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
  // unit 2 holds the first drawing; unit 3 a single dot, read while the first drawing is being made
  const [first] = [2, 3].map((unit) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const size of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, size, gl.NEAREST);
    return texture;
  });
  gl.activeTexture(gl.TEXTURE0);
  const aside = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, aside);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, first, 0);
  gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
  return { gl, at: (name) => gl.getUniformLocation(program, name), first, aside };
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

export function ShaderCanvas({ shade, colors, values = {}, glyphs, picture, pointer = false, smooth = true, speed = 1, background, children, className }: ShaderCanvasProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const gpu = useRef<Gpu | null>(null);
  const time = useRef(8); // starts mid-flow
  const hand = useRef({ x: 0, y: 0, power: 0, clicks: [] as { x: number; y: number; age: number }[] }); // places are 0 to 1 of the canvas, y down
  const inView = useInView(ref);
  const [restored, setRestored] = useState(0);
  const [loaded, setLoaded] = useState(0); // counts up when the shader or the picture is there
  const settings = JSON.stringify({ colors, values, glyphs }); // compared by content: callers pass new objects every render

  // the browser can drop the GPU context (sleep, too many canvases); rebuild when it comes back
  useEffect(() => {
    const canvas = ref.current!;
    const pause = Math.max(0, calm - performance.now());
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
        tile(gl, image);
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
    const { gl, at, first, aside } = gpu.current;
    const { colors, values, glyphs } = JSON.parse(settings) as Required<Pick<ShaderCanvasProps, "colors" | "values">> & Pick<ShaderCanvasProps, "glyphs">;
    // shortcut: read once per change, so var() colors that differ by theme need a re-render after a theme switch
    const list = (colors.length ? colors : ["#000"]).slice(0, 6).map((c) => toRgb(canvas, c));
    gl.uniform3fv(at("colors"), list.flat());
    gl.uniform1f(at("count"), list.length);
    for (const [name, value] of Object.entries(values)) {
      if (typeof value === "number") gl.uniform1f(at(name), value);
      else gl.uniform3f(at(name), ...toRgb(canvas, value));
    }
    const clock = at("time"), cursor = at("cursor"), clicks = at("clicks"), kept = at("aaFirst"), shift = at("aaShift"), turn = at("aaTurn"), asking = at("asking");

    const several = smooth && !glyphs;
    let turns = 4;
    let grid = [1, 1]; // cells across and down, with one more on every side
    const draw = () => {
      const { x, y, power, clicks: all } = hand.current, { width, height } = canvas;
      gl.uniform3f(cursor, x * width, (1 - y) * height, pointer ? power : 0);
      if (pointer) {
        gl.uniform3fv(clicks, Array.from({ length: CLICKS }, (_, i) => (all[i] ? [all[i].x * width, (1 - all[i].y) * height, all[i].age] : [0, 0, 0])).flat());
      }
      gl.uniform1f(clock, time.current);
      gl.uniform1f(turn, 0);
      gl.uniform2f(shift, several ? shifts[0][0] : 0, several ? shifts[0][1] : 0);
      gl.uniform1i(kept, 3);
      if (glyphs?.once) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, aside);
        gl.viewport(0, 0, grid[0], grid[1]);
        gl.uniform1f(asking, 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.uniform1f(asking, 0);
        gl.viewport(0, 0, width, height);
        gl.uniform1i(kept, 2);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, several ? aside : null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!several) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.uniform1i(kept, 2);
      shifts.slice(0, turns).forEach(([x, y], i) => {
        if (i === 1) gl.enable(gl.BLEND);
        gl.blendColor(0, 0, 0, 1 / (i + 1)); // each one counts as much as those before it
        gl.uniform1f(turn, i + 1);
        gl.uniform2f(shift, x, y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
      gl.disable(gl.BLEND);
    };
    const texture = glyphs ? gl.createTexture() : null;
    let drawn = ""; // which sheet of characters the texture holds
    const resize = () => {
      const ratio = Math.min(2, devicePixelRatio || 1); // past 2x costs a lot and looks the same
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at("size"), canvas.width, canvas.height);
      if (several) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, first);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.activeTexture(gl.TEXTURE0);
      }
      gl.uniform1f(at("ratio"), ratio);
      turns = ratio > 1.5 || canvas.width * canvas.height > 2.5e6 ? 2 : 4;
      if (glyphs) {
        const characters = [...glyphs.characters];
        const width = Math.max(2, Math.round(glyphs.width * ratio));
        const height = Math.max(2, Math.round(glyphs.height * ratio));
        if (glyphs.once) {
          grid = [Math.ceil(canvas.width / width) + 2, Math.ceil(canvas.height / height) + 2];
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, first);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, grid[0], grid[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.activeTexture(gl.TEXTURE0);
        }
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
    const listening = new AbortController();
    if (!reduce && (speed !== 0 || pointer)) {
      let last = performance.now();
      const h = hand.current;
      const follow = pointer ? followPointer(canvas, h, listening.signal, { press: (x, y) => (h.clicks = [{ x, y, age: 0.001 }, ...h.clicks].slice(0, CLICKS)) }) : () => false;
      const tick = (now: number) => {
        // capped so returning to a background tab doesn't jump
        const step = Math.min(100, Math.max(0, now - last)) / 1000;
        time.current += step * speed;
        last = now;
        const waves = h.clicks.length > 0;
        h.clicks = h.clicks.map((c) => ({ ...c, age: c.age + step })).filter((c) => c.age < CLICK_LIFE);
        if (follow(step) || waves || speed !== 0) draw(); // a still picture is not drawn again
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      ro.disconnect();
      listening.abort();
      cancelAnimationFrame(frame);
      gl.deleteTexture(texture);
    };
  }, [shade, settings, pointer, smooth, speed, reduce, inView, restored, loaded]);

  return (
    <div style={{ background }} className={cn("relative isolate overflow-hidden", className)}>
      {/* black until the first drawing, so the background shows through until then */}
      <canvas ref={ref} aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 size-full font-mono transition-opacity duration-500 motion-reduce:transition-none", !loaded && "opacity-0")} />
      {children}
    </div>
  );
}
