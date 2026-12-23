// h 0–360, s/v 0–100, a 0–1. HSV stays unrounded so hex → hsv → hex round-trips exactly.
export type Hsva = { h: number; s: number; v: number; a: number };
export type ColorFormat = "hex" | "rgb" | "hsl";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function hsvToRgb({ h, s, v }: Hsva): [number, number, number] {
  const sv = s / 100;
  const vv = v / 100;
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return (vv - vv * sv * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return [f(5), f(3), f(1)];
}

function rgbToHsv(r: number, g: number, b: number, a: number): Hsva {
  const [rr, gg, bb] = [r / 255, g / 255, b / 255];
  const max = Math.max(rr, gg, bb);
  const d = max - Math.min(rr, gg, bb);
  let h = 0;
  if (d) h = max === rr ? ((gg - bb) / d + 6) % 6 : max === gg ? (bb - rr) / d + 2 : (rr - gg) / d + 4;
  return { h: h * 60, s: max ? (d / max) * 100 : 0, v: max * 100, a };
}

function hslToHsv(h: number, s: number, l: number, a: number): Hsva {
  const sl = s / 100;
  const ll = l / 100;
  const v = ll + sl * Math.min(ll, 1 - ll);
  return { h, s: v ? 2 * (1 - ll / v) * 100 : 0, v: v * 100, a };
}

const num = (token: string, scale: number) => {
  const pct = token.endsWith("%");
  const n = Number(pct ? token.slice(0, -1) : token.replace(/deg$/i, ""));
  return Number.isNaN(n) || token === "" ? NaN : pct ? (n / 100) * scale : n;
};

export function parseColor(input: string): Hsva | null {
  const text = input.trim();
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text);
  if (hex) {
    let d = hex[1];
    if (d.length <= 4) d = [...d].map((c) => c + c).join("");
    const [r, g, b, a = 255] = d.match(/../g)!.map((p) => parseInt(p, 16));
    return rgbToHsv(r, g, b, a / 255);
  }
  const fn = /^(rgba?|hsla?)\(([^)]*)\)$/i.exec(text);
  if (!fn) return null;
  const args = fn[2].split(/[\s,/]+/).filter(Boolean);
  if (args.length < 3 || args.length > 4) return null;
  const isRgb = fn[1].toLowerCase().startsWith("rgb");
  const [x, y, z] = [num(args[0], isRgb ? 255 : 360), num(args[1], isRgb ? 255 : 100), num(args[2], isRgb ? 255 : 100)];
  const a = args[3] === undefined ? 1 : num(args[3], 1);
  if ([x, y, z, a].some(Number.isNaN)) return null;
  const alpha = clamp(a, 0, 1);
  if (isRgb) return rgbToHsv(clamp(x, 0, 255), clamp(y, 0, 255), clamp(z, 0, 255), alpha);
  return hslToHsv(((x % 360) + 360) % 360, clamp(y, 0, 100), clamp(z, 0, 100), alpha);
}

export function formatColor(c: Hsva, format: ColorFormat): string {
  const a = Math.round(c.a * 100) / 100;
  if (format === "hsl") {
    const l = (c.v / 100) * (1 - c.s / 200);
    const s = l === 0 || l === 1 ? 0 : ((c.v / 100 - l) / Math.min(l, 1 - l)) * 100;
    const body = `${Math.round(c.h) % 360}, ${Math.round(s)}%, ${Math.round(l * 100)}%`;
    return c.a < 1 ? `hsla(${body}, ${a})` : `hsl(${body})`;
  }
  const rgb = hsvToRgb(c).map(Math.round);
  if (format === "rgb") return c.a < 1 ? `rgba(${rgb.join(", ")}, ${a})` : `rgb(${rgb.join(", ")})`;
  const parts = c.a < 1 ? [...rgb, Math.round(c.a * 255)] : rgb;
  return "#" + parts.map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase();
}
