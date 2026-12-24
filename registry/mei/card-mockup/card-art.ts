// What is printed on ID Card and Visa Card, drawn on 2D canvases. A unit is a tenth of a millimeter.
import { CanvasTexture, Color, SRGBColorSpace } from "three";

export type IdLook = { kind: "id"; variant: "staff" | "event" | "dark" | "holder"; hanger: "lanyard" | "clip" | "none"; color: string; company: string; name: string; role: string; number: string };
export type VisaLook = { kind: "visa"; variant: "metal" | "plastic" | "glass" | "holo"; color: string; company: string; name: string; number: string; expires: string; code: string; network: string };
export type CardLook = IdLook | VisaLook;

/** `loading` leaves its place plain; without one a head and shoulders stands in. */
export type Photo = HTMLImageElement | "loading" | undefined;

type Pen = CanvasRenderingContext2D;
const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

export const mix = (a: string, b: string, much: number) => new Color(a).lerp(new Color(b), much).getStyle();
export const isLight = (color: string) => { const { r, g, b } = new Color(color); return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.35; };
const inkOn = (color: string) => (isLight(color) ? "#16171B" : "#FFFFFF");
/** The first color, seen through. */
const thin = (color: string, much: number) => new Color(color).getStyle().replace("rgb", "rgba").replace(")", `,${much})`);

export function sheet(w: number, h: number, draw: (pen: Pen) => void, picture = true) {
  const c = document.createElement("canvas"), pen = c.getContext("2d");
  c.width = w * 2;
  c.height = h * 2;
  if (pen) { pen.scale(2, 2); draw(pen); }
  const map = new CanvasTexture(c);
  if (picture) map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

type Letters = { size: number; font: string; weight?: number | string; color?: string; align?: CanvasTextAlign; fit?: number; spacing?: number };
/** One line of text, made smaller when it is wider than `fit`. */
function write(pen: Pen, text: string, x: number, y: number, { size, font, weight = 600, color, align = "left", fit = Infinity, spacing = 0 }: Letters) {
  const set = (s: number) => { pen.font = `${weight} ${s}px ${font}`; pen.letterSpacing = `${spacing * s}px`; };
  if (color) pen.fillStyle = color;
  pen.textAlign = align;
  set(size);
  const wide = pen.measureText(text).width;
  if (wide > fit) set((size * fit) / wide);
  pen.fillText(text, x, y);
}
function box(pen: Pen, x: number, y: number, w: number, h: number, r: number, color?: string | CanvasGradient) {
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  if (color) { pen.fillStyle = color; pen.fill(); }
}
/** Bars that look like a barcode, always the same for the same text. */
function bars(pen: Pen, text: string, x: number, y: number, w: number, h: number, color: string) {
  pen.fillStyle = color;
  let seed = [...text].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  for (let at = 0; at < w - 6; ) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const bar = 2 + ((seed >>> 16) % 3) * 2;
    pen.fillRect(x + at, y, bar, h);
    at += bar + 3 + ((seed >>> 20) % 3) * 2;
  }
}
/** Fills the box like CSS object-fit: cover. */
function cover(pen: Pen, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.width, h / image.height), sw = w / scale, sh = h / scale;
  pen.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, w, h);
}
/** Stands in for a photo: a head and shoulders. */
function person(pen: Pen, x: number, y: number, w: number, h: number, color: string) {
  const g = pen.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, mix(color, "#fff", 0.55));
  g.addColorStop(1, mix(color, "#fff", 0.2));
  pen.fillStyle = g;
  pen.fillRect(x, y, w, h);
  pen.fillStyle = mix(color, "#000", 0.25);
  pen.beginPath();
  pen.arc(x + w / 2, y + h * 0.42, h * 0.19, 0, Math.PI * 2);
  pen.ellipse(x + w / 2, y + h * 1.06, h * 0.4, h * 0.38, 0, 0, Math.PI * 2);
  pen.fill();
}

export const ID = { w: 640, h: 960 };
export const VISA = { w: 856, h: 540 };

export function idFront(look: IdLook, font: string, photo: Photo) {
  const { variant, color, company, name, role, number } = look;
  const first = company.trim().slice(0, 1).toUpperCase();
  return sheet(ID.w, ID.h, (pen) => {
    if (variant === "event") {
      const ink = inkOn(color), band = isLight(color) ? "#16171B" : "#FFFFFF";
      pen.fillStyle = color;
      pen.fillRect(0, 0, ID.w, ID.h);
      pen.lineWidth = 34;
      for (let i = 0; i < 7; i++) {
        pen.strokeStyle = thin(i % 2 ? "#000" : "#fff", 0.1);
        pen.beginPath();
        pen.arc(ID.w, 300, 60 + i * 74, 0, Math.PI * 2);
        pen.stroke();
      }
      write(pen, company, 48, 188, { size: 56, font, weight: 700, color: ink, fit: 544, spacing: -0.03 });
      write(pen, number, 48, 232, { size: 24, font: mono, weight: 500, color: thin(ink, 0.75), fit: 544 });
      if (photo && photo !== "loading") {
        pen.save();
        pen.beginPath();
        pen.arc(168, 392, 120, 0, Math.PI * 2);
        pen.clip();
        cover(pen, photo, 48, 272, 240, 240);
        pen.restore();
      }
      const words = name.trim().split(/\s+/), last = words.length > 1 ? words.pop()! : "";
      const lines = [words.join(" "), last].filter(Boolean);
      lines.forEach((line, i) => write(pen, line, 44, 722 - (lines.length - 1 - i) * 104, { size: 122, font, weight: 800, color: ink, fit: 552, spacing: -0.05 }));
      pen.fillStyle = band;
      pen.fillRect(0, 790, ID.w, 170);
      write(pen, role.toUpperCase(), 48, 902, { size: 74, font, weight: 800, color: isLight(color) ? color : mix(color, "#000", 0.15), fit: 544, spacing: -0.02 });
      return;
    }
    const dark = variant === "dark", paper = dark ? "#15161A" : "#F7F5F0", ink = dark ? "#F4F4F5" : "#1B1C20", soft = dark ? "#A1A1AA" : "#6B6A66";
    const accent = dark && !isLight(color) ? mix(color, "#fff", 0.35) : color;
    pen.fillStyle = paper;
    pen.fillRect(0, 0, ID.w, ID.h);
    box(pen, 48, 118, 56, 56, 16, color);
    write(pen, first, 76, 160, { size: 38, font, weight: 800, color: inkOn(color), align: "center" });
    write(pen, company, 122, 158, { size: 36, font, weight: 700, color: ink, fit: 470, spacing: -0.02 });
    pen.save();
    box(pen, 48, 208, 544, 448, 30);
    pen.clip();
    if (photo === "loading") box(pen, 48, 208, 544, 448, 0, mix(color, paper, 0.7));
    else if (photo) cover(pen, photo, 48, 208, 544, 448);
    else person(pen, 48, 208, 544, 448, color);
    pen.restore();
    write(pen, name, 46, 740, { size: 74, font, weight: 700, color: ink, fit: 548, spacing: -0.045 });
    write(pen, role, 48, 788, { size: 33, font, weight: 500, color: dark || !isLight(color) ? accent : soft, fit: 544 });
    bars(pen, number, 48, 846, 280, 62, ink);
    write(pen, number, 592, 904, { size: 26, font: mono, weight: 500, color: soft, align: "right", fit: 240 });
  });
}

export function idBack(look: IdLook, font: string) {
  const { variant, color, company, number } = look;
  const paper = variant === "event" ? color : variant === "dark" ? "#15161A" : "#F7F5F0", ink = inkOn(paper);
  return sheet(ID.w, ID.h, (pen) => {
    pen.fillStyle = paper;
    pen.fillRect(0, 0, ID.w, ID.h);
    pen.fillStyle = "#26241F";
    pen.fillRect(0, 130, ID.w, 118);
    write(pen, "Found this card? Please return it to", 48, 360, { size: 28, font, weight: 400, color: thin(ink, 0.7), fit: 544 });
    write(pen, company, 46, 440, { size: 76, font, weight: 700, color: ink, fit: 548, spacing: -0.045 });
    ["This card stays the property of its owner.", "Wear it where people can see it, and", "report it at once when it is lost."].forEach((line, i) => write(pen, line, 48, 520 + i * 38, { size: 26, font, weight: 400, color: thin(ink, 0.7), fit: 544 }));
    bars(pen, number, 48, 780, 544, 84, ink);
    write(pen, number, 48, 904, { size: 26, font: mono, weight: 500, color: thin(ink, 0.7), fit: 544 });
  });
}

const digits = (number: string) => (/^\d{13,19}$/.test(number) ? number.replace(/(\d{4})(?=\d)/g, "$1 ") : number);
/** Metal and glass keep the number on the back. */
const numbered = (look: VisaLook) => look.variant === "plastic" || look.variant === "holo";
const visaInk = ({ variant, color }: VisaLook) => (variant === "holo" ? "#1C1D24" : variant === "metal" ? (isLight(color) ? "#2B2C31" : "#D9DBE1") : inkOn(color));

/** Number and names, which are also raised on plastic and cut into metal. */
function visaWords(pen: Pen, look: VisaLook, font: string, ink: string) {
  if (numbered(look)) {
    write(pen, digits(look.number), 58, 374, { size: 56, font: mono, weight: 500, color: ink, fit: 740, spacing: 0.02 });
    write(pen, look.expires, 58, 420, { size: 24, font: mono, weight: 500, color: ink });
  }
  write(pen, look.name, 58, 486, { size: 31, font, weight: 500, color: ink, fit: 470, spacing: 0.02 });
}
export function visaFront(look: VisaLook, font: string) {
  const { variant, color, company, network } = look, ink = visaInk(look);
  return sheet(VISA.w, VISA.h, (pen) => {
    if (variant === "plastic") {
      const g = pen.createLinearGradient(0, 0, VISA.w, VISA.h);
      g.addColorStop(0, mix(color, "#fff", 0.16));
      g.addColorStop(1, mix(color, "#000", 0.35));
      pen.fillStyle = g;
      pen.fillRect(0, 0, VISA.w, VISA.h);
      for (let i = 0; i < 5; i++) {
        pen.fillStyle = thin("#fff", 0.045);
        pen.beginPath();
        pen.arc(760 - i * 26, 620 - i * 20, 640 - i * 108, 0, Math.PI * 2);
        pen.fill();
      }
    } else if (variant === "glass") {
      // light that falls across it
      for (const [x, w, much] of [[300, 190, 0.16], [520, 50, 0.12], [-40, 90, 0.08]]) {
        const g = pen.createLinearGradient(0, 0, 0, VISA.h);
        g.addColorStop(0, thin("#fff", much));
        g.addColorStop(1, thin("#fff", 0));
        pen.fillStyle = g;
        pen.beginPath();
        pen.moveTo(x + 200, 0);
        pen.lineTo(x + 200 + w, 0);
        pen.lineTo(x + w - 60, VISA.h);
        pen.lineTo(x - 60, VISA.h);
        pen.fill();
      }
    } else {
      pen.fillStyle = variant === "holo" ? mix(color, "#fff", 0.72) : color;
      pen.fillRect(0, 0, VISA.w, VISA.h);
    }
    write(pen, company, 56, 100, { size: 46, font, weight: 650, color: ink, fit: 560, spacing: -0.03 });
    pen.strokeStyle = ink;
    pen.lineWidth = 6;
    pen.lineCap = "round";
    for (let i = 0; i < 4; i++) { pen.beginPath(); pen.arc(206, 254, 14 + i * 13, -0.62, 0.62); pen.stroke(); }
    visaWords(pen, look, font, ink);
    write(pen, network, 802, 486, { size: 96, font, weight: "italic 900", color: ink, align: "right", fit: 240, spacing: -0.05 });
  });
}
export function visaRelief(look: VisaLook, font: string) {
  return sheet(VISA.w, VISA.h, (pen) => {
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, VISA.w, VISA.h);
    pen.filter = "blur(1px)";
    visaWords(pen, look, font, "#fff");
  }, false);
}
export function visaBack(look: VisaLook, font: string) {
  const { variant, color, company, name, number, expires, code, network } = look, ink = visaInk(look);
  return sheet(VISA.w, VISA.h, (pen) => {
    if (variant !== "glass") {
      pen.fillStyle = variant === "holo" ? mix(color, "#fff", 0.72) : variant === "plastic" ? mix(color, "#000", 0.2) : color;
      pen.fillRect(0, 0, VISA.w, VISA.h);
    }
    pen.fillStyle = variant === "metal" && !isLight(color) ? "#050506" : "#1D1B19";
    pen.fillRect(0, 52, VISA.w, 104);
    box(pen, 56, 196, 420, 70, 6, "#EFEDE6");
    pen.strokeStyle = "#D5D1C4";
    pen.lineWidth = 2;
    for (let y = 208; y < 264; y += 10) { pen.beginPath(); pen.moveTo(62, y); pen.lineTo(470, y); pen.stroke(); }
    write(pen, name, 76, 242, { size: 34, font: "'Segoe Script', 'Bradley Hand', 'Snell Roundhand', cursive", weight: 400, color: "#23305E", fit: 380 });
    box(pen, 490, 196, 108, 70, 6, "#FFFFFF");
    write(pen, code, 544, 243, { size: 34, font: mono, weight: "italic 600", color: "#16171B", align: "center", fit: 90 });
    write(pen, digits(number), 56, 356, { size: 48, font: mono, weight: 500, color: ink, fit: 744, spacing: 0.02 });
    write(pen, `Valid thru ${expires}`, 56, 402, { size: 26, font, weight: 500, color: ink });
    write(pen, `Issued by ${company}. Lost it? Block it in the app at once.`, 56, 478, { size: 20, font, weight: 400, color: thin(ink, 0.75), fit: 520 });
    write(pen, network, 802, 478, { size: 70, font, weight: "italic 900", color: ink, align: "right", fit: 190, spacing: -0.05 });
  });
}

/** The gold contacts, seen from above. */
export const chipArt = () => sheet(130, 100, (pen) => {
  pen.fillStyle = "#E3C27A";
  pen.fillRect(0, 0, 130, 100);
  pen.strokeStyle = "#7A5B22";
  pen.lineWidth = 2.5;
  for (const line of [[0, 34, 42, 34], [0, 66, 42, 66], [88, 34, 130, 34], [88, 66, 130, 66], [65, 0, 65, 22], [65, 78, 65, 100]]) {
    pen.beginPath();
    pen.moveTo(line[0], line[1]);
    pen.lineTo(line[2], line[3]);
    pen.stroke();
  }
  box(pen, 42, 22, 46, 56, 12);
  pen.stroke();
});

/** Brushed steel: fine lines from side to side. */
export const brushed = () => sheet(256, 256, (pen) => {
  pen.fillStyle = "#999";
  pen.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    pen.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,.13)" : "rgba(0,0,0,.13)";
    pen.fillRect(Math.random() * 300 - 60, Math.random() * 256, 40 + Math.random() * 160, 0.5);
  }
}, false);

/** Soft hills and valleys: how thick the foil is, which decides its color. */
export const foil = () => sheet(256, 256, (pen) => {
  pen.fillStyle = "#777";
  pen.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    const x = (i * 97) % 256, y = (i * 61) % 256, r = 50 + ((i * 37) % 70), g = pen.createRadialGradient(x, y, 0, x, y, r), tone = i % 2 ? "255,255,255" : "0,0,0";
    g.addColorStop(0, `rgba(${tone},.55)`);
    g.addColorStop(1, `rgba(${tone},0)`);
    pen.fillStyle = g;
    pen.fillRect(0, 0, 256, 256);
  }
}, false);

/** The band of the lanyard with the company woven in, over and over. */
export const ribbon = (color: string, text: string, font: string) => sheet(150, 1200, (pen) => {
  pen.fillStyle = color;
  pen.fillRect(0, 0, 150, 1200);
  pen.fillStyle = "rgba(0,0,0,.07)";
  for (let y = 0; y < 1200; y += 4) pen.fillRect(0, y, 150, 2);
  pen.fillStyle = "rgba(0,0,0,.16)";
  for (const x of [0, 140]) pen.fillRect(x, 0, 10, 1200);
  pen.translate(75, 1200);
  pen.rotate(-Math.PI / 2);
  const label = { size: 58, font, weight: 700, color: inkOn(color), fit: 520, spacing: -0.02 };
  write(pen, text, 40, 20, label);
  write(pen, text, 640, 20, label);
});
