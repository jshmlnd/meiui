"use client";

import { motion } from "motion/react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Segments } from "@/registry/mei/fields/fields";
import { follow } from "@/registry/mei/follow/follow";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a frame with lines at the thirds.
 * circle: a round frame, for pictures of people.
 * corners: only the corners of the frame.
 * gooey: soft drops to pull the frame by.
 * glass: what is cut off turns to frosted glass.
 */
export type ImageCropperVariant = "default" | "circle" | "corners" | "gooey" | "glass";
/** Shares of the picture, from 0 to 1. */
export type Crop = { x: number; y: number; width: number; height: number };
export type CropHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

export type ImageCropperProps = {
  src: string;
  alt?: string;
  value?: Crop;
  /** What is kept, as shares of the picture from 0 to 1. Without it, most of the middle. */
  defaultValue?: Crop;
  /** The frame moves. */
  onValueChange?: (crop: Crop) => void;
  /** Width divided by height that the frame keeps, such as 16 / 9. */
  ratio?: number;
  /** Shapes to switch between, such as [{ label: "Wide", ratio: 16 / 9 }]. One without a ratio is free. */
  ratios?: { label: string; ratio?: number }[];
  /** The smallest the frame can get, as a share of the picture. */
  min?: number;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the handles and letters are. */
  size?: Size;
  variant?: ImageCropperVariant;
  /** Any CSS color for the frame and its handles. */
  color?: string;
  className?: string;
};

const between = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));
/** The frame moved by shares of the picture, and kept inside it. */
export const moveCrop = (crop: Crop, dx: number, dy: number): Crop => ({ ...crop, x: between(crop.x + dx, 0, 1 - crop.width), y: between(crop.y + dy, 0, 1 - crop.height) });
/** The frame pulled at a handle. The opposite side stays where it is. `ratio` is the width divided by the height, both as shares. */
export function resizeCrop(crop: Crop, handle: CropHandle, dx: number, dy: number, min = 0.08, ratio?: number): Crop {
  const [west, north, east, south] = ["w", "n", "e", "s"].map((letter) => handle.includes(letter));
  const [right, bottom] = [crop.x + crop.width, crop.y + crop.height];
  // the room there is, from the side that stays
  const wide = west ? right : east ? 1 - crop.x : 1;
  const high = north ? bottom : south ? 1 - crop.y : 1;
  let width = between(crop.width + (west ? -dx : east ? dx : 0), min, wide);
  let height = between(crop.height + (north ? -dy : south ? dy : 0), min, high);
  if (ratio) {
    if (!west && !east) width = height * ratio;
    else if (!north && !south) height = width / ratio;
    else if (Math.abs(dx) >= Math.abs(dy) * ratio) height = width / ratio;
    else width = height * ratio;
    const small = Math.max(1, min / width, min / height);
    const large = Math.min(1, wide / (width * small), high / (height * small));
    width *= small * large;
    height *= small * large;
  }
  const middle = (start: number, was: number, is: number) => between(start + (was - is) / 2, 0, 1 - is);
  return { x: west ? right - width : east ? crop.x : middle(crop.x, crop.width, width), y: north ? bottom - height : south ? crop.y : middle(crop.y, crop.height, height), width, height };
}
/** The largest frame of a shape around the middle of another one. */
export function fitCrop(crop: Crop, ratio: number): Crop {
  const area = Math.sqrt(crop.width * crop.height);
  const scale = Math.min(1, 1 / (area * Math.sqrt(ratio)), Math.sqrt(ratio) / area);
  const [width, height] = [area * Math.sqrt(ratio) * scale, (area / Math.sqrt(ratio)) * scale];
  return { x: between(crop.x + (crop.width - width) / 2, 0, 1 - width), y: between(crop.y + (crop.height - height) / 2, 0, 1 - height), width, height };
}
/** Cuts the picture and gives back a file to upload. The picture has to come from your own site, or allow others to read it. */
export async function cropImage(src: string, crop: Crop, { width: widest = 2048, type = "image/webp", quality = 0.9 }: { width?: number; type?: string; quality?: number } = {}): Promise<Blob> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  const [w, h] = [image.naturalWidth * crop.width, image.naturalHeight * crop.height];
  const scale = Math.min(1, widest / w);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  canvas.getContext("2d")!.drawImage(image, image.naturalWidth * crop.x, image.naturalHeight * crop.y, w, h, 0, 0, canvas.width, canvas.height);
  return new Promise((done, failed) => canvas.toBlob((blob) => (blob ? done(blob) : failed(new Error("The picture could not be cut"))), type, quality));
}

const handles: [CropHandle, string, string][] = [["nw", "0%", "0%"], ["n", "50%", "0%"], ["ne", "100%", "0%"], ["e", "100%", "50%"], ["se", "100%", "100%"], ["s", "50%", "100%"], ["sw", "0%", "100%"], ["w", "0%", "50%"]];
const names: Record<CropHandle, string> = { nw: "top left corner", n: "top side", ne: "top right corner", e: "right side", se: "bottom right corner", s: "bottom side", sw: "bottom left corner", w: "left side" };
const cursors: Record<CropHandle, string> = { nw: "cursor-nwse-resize", se: "cursor-nwse-resize", ne: "cursor-nesw-resize", sw: "cursor-nesw-resize", n: "cursor-ns-resize", s: "cursor-ns-resize", e: "cursor-ew-resize", w: "cursor-ew-resize" };

/** A frame on a picture that says which part to keep. */
export function ImageCropper({ src, alt = "", value, defaultValue = { x: 0.1, y: 0.1, width: 0.8, height: 0.8 }, onValueChange, ratio, ratios, min = 0.08, label = "Crop", variant = "default", size, color, className }: ImageCropperProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultValue);
  const [picture, setPicture] = useState<number>();
  const [picked, setPicked] = useState(0);
  const [held, setHeld] = useState(false);
  const round = variant === "circle";
  const gooey = variant === "gooey";
  const corners = variant === "corners";
  const asked = ratios?.length ? ratios[picked]?.ratio : (ratio ?? (round ? 1 : undefined));
  const share = asked && picture ? asked / picture : undefined;
  const raw = value ?? own;
  // a shape that is asked for holds from the start, before anything is pulled
  const crop = share && Math.abs(raw.width / raw.height / share - 1) > 0.01 ? fitCrop(raw, share) : raw;
  const move = held || reduce ? still : spring;
  const set = (next: Crop) => {
    setOwn(next);
    onValueChange?.(next);
  };
  const grab = (e: React.PointerEvent, handle?: CropHandle) => {
    const area = box.current?.getBoundingClientRect();
    if (e.button || !area) return;
    e.stopPropagation();
    const start = crop;
    setHeld(true);
    follow(
      e,
      (dx, dy) => set(handle ? resizeCrop(start, handle, dx / area.width, dy / area.height, min, share) : moveCrop(start, dx / area.width, dy / area.height)),
      (kept) => {
        setHeld(false);
        if (!kept) set(start);
      },
    );
  };
  const nudge = (e: React.KeyboardEvent, handle?: CropHandle) => {
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0];
    if (!dx && !dy) return;
    e.preventDefault();
    e.stopPropagation();
    const by = e.shiftKey ? 0.05 : 0.01;
    set(handle ? resizeCrop(crop, handle, dx * by, dy * by, min, share) : moveCrop(crop, dx * by, dy * by));
  };
  const place = { left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.width * 100}%`, height: `${crop.height * 100}%` };
  const inset = { clipPath: `inset(${crop.y * 100}% ${(1 - crop.x - crop.width) * 100}% ${(1 - crop.y - crop.height) * 100}% ${crop.x * 100}% round ${round ? "50%" : gooey ? "18px" : "0px"})` };
  const shown = handles.filter(([handle]) => handle.length === 2 || (!share && !corners)).map(([handle, left, top]) => (round ? ([handle, left === "0%" ? "14.6%" : "85.4%", top === "0%" ? "14.6%" : "85.4%"] as const) : ([handle, left, top] as const)));

  return (
    <div role="group" aria-label={label} style={{ ...tint(color), ...sized(size), "--line": "var(--tint, #fff)" } as React.CSSProperties} className={cn("flex w-full min-w-0 flex-col items-center gap-3 text-sm", className)}>
      <div ref={box} className="relative w-full touch-none overflow-hidden rounded-2xl bg-black select-none">
        {/* eslint-disable-next-line @next/next/no-img-element -- it can be any address */}
        <img src={src} alt={alt} draggable={false} ref={(el) => { if (el?.complete && el.naturalWidth && !picture) setPicture(el.naturalWidth / el.naturalHeight); }} onLoad={(e) => e.currentTarget.naturalWidth && setPicture(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} className={cn("block w-full transition-[filter] duration-300", variant === "glass" ? "blur-md brightness-75 saturate-125" : held ? "brightness-[.35]" : "brightness-50")} />
        {/* the same picture again, and only its kept part shows */}
        <motion.img src={src} alt="" aria-hidden draggable={false} initial={false} animate={inset} transition={move} className="absolute inset-0 size-full" />
        <motion.div initial={false} animate={place} transition={move} className="absolute">
          <div
            role="slider"
            tabIndex={0}
            aria-label={`${label}: position`}
            aria-valuenow={Math.round(crop.x * 100)}
            aria-valuetext={`${Math.round(crop.x * 100)}% from the left, ${Math.round(crop.y * 100)}% from the top, ${Math.round(crop.width * 100)}% wide, ${Math.round(crop.height * 100)}% high`}
            onPointerDown={(e) => grab(e)}
            onKeyDown={(e) => nudge(e)}
            className={cn("absolute inset-0 cursor-move outline-none focus-visible:ring-4 focus-visible:ring-(--line)/50", round && "rounded-full", !corners && !gooey && "border-2 border-(--line)", variant === "glass" && "rounded-sm shadow-2xl shadow-black/60")}
          >
            {!round && !gooey && <span aria-hidden className={cn("absolute inset-0 transition-opacity duration-200", held ? "opacity-100" : corners || variant === "glass" ? "opacity-0" : "opacity-50")}>{["33.33%", "66.66%"].map((at) => <span key={at}><span style={{ left: at }} className="absolute inset-y-0 w-px bg-white/60" /><span style={{ top: at }} className="absolute inset-x-0 h-px bg-white/60" /></span>)}</span>}
          </div>
          {gooey && (
            <span aria-hidden className="pointer-events-none absolute -inset-4" style={reduce ? undefined : { filter: `url(#${id})` }}>
              {!reduce && <Goo id={id} blur={3} />}
              <span className="absolute inset-4 rounded-[18px] border-[6px] border-(--line)" />
              <span className="absolute inset-4">{shown.map(([handle, left, top]) => <motion.span key={handle} initial={false} animate={{ scale: held ? 1.25 : 1 }} transition={reduce ? still : spring} style={{ left, top }} className="absolute -mt-2.25 -ml-2.25 size-4.5 rounded-full bg-(--line)" />)}</span>
            </span>
          )}
          {shown.map(([handle, left, top]) => (
            <button key={handle} type="button" aria-label={`Move the ${names[handle]}`} onPointerDown={(e) => grab(e, handle)} onKeyDown={(e) => nudge(e, handle)} style={{ left, top }} className={cn("group/handle absolute grid size-8 -translate-1/2 touch-none place-items-center rounded-full", cursors[handle], focusRing)}>
              {!gooey && (corners ? <span aria-hidden className={cn("size-5 border-(--line) transition-transform group-hover/handle:scale-110", { nw: "translate-1/2 border-t-4 border-l-4", ne: "-translate-x-1/2 translate-y-1/2 border-t-4 border-r-4", se: "-translate-1/2 border-r-4 border-b-4", sw: "translate-x-1/2 -translate-y-1/2 border-b-4 border-l-4" }[handle as "nw"])} />
                : <span aria-hidden className={cn("rounded-full bg-(--line) shadow-md ring-1 shadow-black/40 ring-black/20 transition-transform group-hover/handle:scale-125 group-active/handle:scale-90", handle.length === 2 ? "size-3.5" : /[ns]/.test(handle) ? "h-1.5 w-5" : "h-5 w-1.5")} />)}
            </button>
          ))}
        </motion.div>
      </div>
      {ratios && ratios.length > 1 && <Segments label="Shape" gooey={gooey} value={String(picked)} onChange={(next) => { const to = ratios[Number(next)].ratio; setPicked(Number(next)); if (to && picture) set(fitCrop(crop, to / picture)); }} options={ratios.map((one, i) => ({ value: String(i), label: one.label }))} />}
    </div>
  );
}
