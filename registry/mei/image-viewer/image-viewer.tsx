"use client";

/* eslint-disable @next/next/no-img-element */
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { animate, AnimatePresence, motion, useMotionValue, usePresence, useTransform, type PanInfo } from "motion/react";
import { Dialog } from "radix-ui";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { inkOn } from "@/registry/mei/tint/tint";

/**
 * grid: pictures of the same size, side by side.
 * cover: one large picture with the others beside it.
 * strip: a row to scroll through.
 * stack: a pile of prints that fans out under the mouse.
 */
export type ImageViewerVariant = "grid" | "cover" | "strip" | "stack";
export type ViewerImage = {
  src: string;
  /** Describes the picture, for screen readers. */
  alt: string;
  caption?: string;
  /** A smaller file for the small pictures. It needs the same proportions. */
  thumb?: string;
};

export type ImageViewerProps = {
  images: ViewerImage[];
  variant?: ImageViewerVariant;
  /** Corner radius of the small pictures in px. */
  radius?: number;
  /** Any CSS color for what is behind an open picture. The buttons on it turn black or white to suit. */
  color?: string;
  className?: string;
};

const ZOOM = 2.4;
const spring = { type: "spring" as const, stiffness: 300, damping: 32 };
const ANGLES = [-7, 5, -2, 8, -5]; // of the prints in a pile

/** The largest a picture can be in the window with room for the buttons around it. */
function fit(ratio: number) {
  const wide = window.innerWidth - (window.innerWidth < 640 ? 24 : 160);
  const high = window.innerHeight - 240;
  return wide / ratio > high ? { width: high * ratio, height: high } : { width: wide, height: wide / ratio };
}

type Spot = { x: number; y: number; width: number; height: number; turn: number };

function Lightbox({ images, index, dir, go, close, spotOf, ratioOf, radius, color, back }: { images: ViewerImage[]; index: number; dir: number; go: (step: number) => void; close: () => void; spotOf: (i: number) => Spot | null; ratioOf: (i: number) => number; radius: number; color: string; back: () => void }) {
  const reduce = useReducedMotion();
  const [present, gone] = usePresence();
  const picture = useRef<HTMLImageElement>(null);
  const moved = useRef(false);
  const [zoomed, setZoomed] = useState(false);
  const [, redraw] = useState(0);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const veil = useMotionValue(0);
  const dim = useTransform(() => veil.get() * (scale.get() > 1.01 ? 1 : 1 - Math.min(0.6, Math.abs(y.get()) / 500)));
  const { width, height } = fit(ratioOf(index));
  const many = images.length > 1;

  /** The picture as it sits in the page: scaled down, moved there, and cropped like the small one. */
  const inPlace = () => {
    const spot = spotOf(index);
    if (!spot) return { x: 0, y: 0, scale: 0.8, rotate: 0, clipPath: "inset(0px 0px round 12px)" };
    const by = Math.max(spot.width / width, spot.height / height);
    const crop = [(height - spot.height / by) / 2, (width - spot.width / by) / 2].map((v) => `${Math.max(0, v)}px`);
    return { x: spot.x - window.innerWidth / 2, y: spot.y - window.innerHeight / 2, scale: by, rotate: spot.turn, clipPath: `inset(${crop[0]} ${crop[1]} round ${radius / by}px)` };
  };
  const opened = { x: 0, y: 0, scale: 1, rotate: 0, clipPath: "inset(0px 0px round 12px)" };

  useLayoutEffect(() => {
    const from = inPlace();
    animate(veil, 1, { duration: reduce ? 0 : 0.25 });
    if (!reduce) animate(picture.current!, Object.fromEntries(Object.entries(opened).map(([k, v]) => [k, [from[k as keyof typeof from], v]])), spring);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when it opens
  }, []);
  useEffect(() => {
    if (present) return;
    if (reduce || !picture.current) return gone();
    animate(veil, 0, { duration: 0.25 });
    for (const [value, rest] of [[x, 0], [y, 0], [scale, 1]] as const) animate(value, rest, { type: "spring", stiffness: 380, damping: 38 });
    animate(picture.current, inPlace(), { type: "spring", stiffness: 380, damping: 38 }).then(gone);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when it closes
  }, [present]);
  useEffect(() => {
    const onResize = () => redraw((n) => n + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  useEffect(() => {
    for (const step of [1, -1]) new Image().src = images[(index + step + images.length) % images.length].src; // the next one is there at once
  }, [images, index]);

  const rest = (to = { x: 0, y: 0, scale: 1 }) => {
    const how = reduce ? { duration: 0 } : spring;
    animate(x, to.x, how);
    animate(y, to.y, how);
    animate(scale, to.scale, how);
    setZoomed(to.scale > 1);
  };
  const step = (by: number) => {
    if (!many) return;
    rest();
    go(by);
  };
  const hold = (value: number, size: number) => Math.max((-size * (ZOOM - 1)) / 2, Math.min((size * (ZOOM - 1)) / 2, value));
  /** Zooms in on a point, given from the middle of the window, or back out. */
  const zoom = (point = { x: 0, y: 0 }) => rest(zoomed ? undefined : { x: hold(-point.x * (ZOOM - 1), width), y: hold(-point.y * (ZOOM - 1), height), scale: ZOOM });

  const pan = {
    onPointerDown: () => { moved.current = false; },
    onPanStart: () => { moved.current = true; },
    onPan: (_: PointerEvent, { offset, delta }: PanInfo) => {
      if (zoomed) {
        x.set(hold(x.get() + delta.x, width));
        y.set(hold(y.get() + delta.y, height));
      } else if (many && Math.abs(offset.x) > Math.abs(offset.y)) {
        x.set(offset.x);
        y.set(0);
      } else {
        x.set(0);
        y.set(offset.y);
      }
    },
    onPanEnd: (_: PointerEvent, { velocity }: PanInfo) => {
      if (zoomed) return;
      if (Math.abs(y.get()) > 110 || (Math.abs(y.get()) > 20 && Math.abs(velocity.y) > 600)) return close();
      if (Math.abs(x.get()) > 90 || (Math.abs(x.get()) > 20 && Math.abs(velocity.x) > 500)) return step(x.get() < 0 ? 1 : -1);
      rest();
    },
    onTap: (e: MouseEvent | TouchEvent | PointerEvent) => {
      if (!moved.current && "clientX" in e) zoom({ x: e.clientX - window.innerWidth / 2, y: e.clientY - window.innerHeight / 2 });
    },
  };

  const button = "pointer-events-auto relative flex size-10 cursor-pointer items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--ink)_14%,transparent)] outline-none backdrop-blur transition-colors hover:bg-[color-mix(in_oklab,var(--ink)_26%,transparent)] focus-visible:ring-2 focus-visible:ring-(--ink) motion-reduce:transition-none [&_svg]:size-5";
  const { alt, caption } = images[index];
  return (
    <Dialog.Content
      forceMount
      aria-describedby={undefined}
      onCloseAutoFocus={back}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      style={{ "--ink": inkOn(color), color: "var(--ink)" } as React.CSSProperties}
      className="fixed inset-0 z-50 overflow-hidden outline-none select-none"
    >
      <Dialog.Title className="sr-only">{alt}</Dialog.Title>
      <motion.div aria-hidden style={{ opacity: dim, backgroundColor: color }} className="absolute inset-0" onClick={close} />
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <motion.div {...pan} data-picture tabIndex={-1} style={{ x, y, scale, width, height }} className={cn("pointer-events-auto relative touch-none outline-none", zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in")}>
          <AnimatePresence initial={false} custom={dir}>
            <motion.div
              key={index}
              custom={dir}
              variants={{ before: (d: number) => ({ x: reduce ? 0 : `${d * 70}%`, opacity: 0, scale: reduce ? 1 : 0.86 }), now: { x: 0, opacity: 1, scale: 1 }, after: (d: number) => ({ x: reduce ? 0 : `${d * -70}%`, opacity: 0, scale: reduce ? 1 : 0.86 }) }}
              initial="before"
              animate="now"
              exit="after"
              transition={reduce ? { duration: 0 } : { ...spring, opacity: { duration: 0.2 } }}
              className="absolute inset-0 grid place-items-center"
            >
              <img ref={(el) => { if (el) picture.current = el; /* the last one leaves after the next one came */ }} src={images[index].src} alt={alt} draggable={false} className="size-full rounded-xl object-cover" />
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
      <motion.div style={{ opacity: veil }} className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-5">
        <div className="flex items-center justify-between">
          <span aria-live="polite" className="px-2 text-sm font-medium tabular-nums">{many && <>{index + 1} <span className="opacity-60">/ {images.length}</span></>}</span>
          <span className="flex gap-2">
            <button type="button" aria-label={zoomed ? "Zoom out" : "Zoom in"} onClick={() => zoom()} className={button}>{zoomed ? <ZoomOut aria-hidden /> : <ZoomIn aria-hidden />}</button>
            <Dialog.Close aria-label="Close" className={button}><X aria-hidden /></Dialog.Close>
          </span>
        </div>
        {many && (
          <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between max-sm:hidden sm:inset-x-5">
            <button type="button" aria-label="Previous picture" onClick={() => step(-1)} className={button}><ChevronLeft aria-hidden /></button>
            <button type="button" aria-label="Next picture" onClick={() => step(1)} className={button}><ChevronRight aria-hidden /></button>
          </div>
        )}
        <div className="grid justify-items-center gap-3">
          {caption && <p className="max-w-xl text-center text-sm text-balance">{caption}</p>}
          {many && (
            <div className="pointer-events-auto flex max-w-full gap-1.5 overflow-x-auto p-1 [scrollbar-width:none]">
              {images.map((image, i) => (
                <button key={image.src} type="button" aria-label={`Show picture ${i + 1}`} aria-current={i === index} onClick={() => i !== index && step(i - index)} className={cn("h-11 shrink-0 cursor-pointer overflow-hidden rounded-lg outline-none transition-[width,opacity] duration-300 focus-visible:ring-2 focus-visible:ring-(--ink) motion-reduce:transition-none", i === index ? "w-16" : "w-9 opacity-45 hover:opacity-80")}>
                  <img src={image.thumb ?? image.src} alt="" draggable={false} className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </Dialog.Content>
  );
}

/** Small pictures that grow out of the page when pressed. Swipe, use the arrow keys, zoom in, or pull one down to put it back. */
export function ImageViewer({ images, variant = "grid", radius = 14, color = "#0A0A0A", className }: ImageViewerProps) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [lent, setLent] = useState(false); // the small picture stays away until the large one is back in its place
  const [{ index, dir }, setAt] = useState({ index: 0, dir: 1 });
  const small = useRef<(HTMLButtonElement | null)[]>([]);
  const stack = variant === "stack";
  const shown = variant === "cover" ? 5 : stack ? 5 : images.length;
  const more = images.length - shown;

  const spotOf = (i: number) => {
    const el = small.current[i];
    const box = el?.getBoundingClientRect();
    if (!el || !box || box.bottom < 0 || box.top > window.innerHeight) return null;
    const turn = stack ? Number(el.dataset.turn) : 0;
    // a turned print reaches further than it is wide
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, width: turn ? el.offsetWidth : box.width, height: turn ? el.offsetHeight : box.height, turn };
  };
  const ratioOf = (i: number) => {
    const img = small.current[i]?.querySelector("img");
    return img?.naturalWidth ? img.naturalWidth / img.naturalHeight : 3 / 2;
  };

  const layout = {
    grid: "grid grid-cols-2 gap-2 sm:grid-cols-3",
    cover: "grid grid-cols-4 grid-rows-2 gap-2",
    strip: "flex snap-x gap-2 overflow-x-auto [scrollbar-width:none]",
    stack: "group/pile relative mx-auto grid aspect-[4/3] w-[min(100%,20rem)] place-items-center",
  }[variant];
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <div className={cn("w-full", layout, className)}>
        {images.map((image, i) => {
          const hidden = i >= shown;
          const middle = (Math.min(shown, images.length) - 1) / 2;
          const turn = ANGLES[i % ANGLES.length];
          return (
            <motion.button
              key={image.src}
              ref={(el) => { small.current[i] = el; }}
              type="button"
              data-turn={turn}
              aria-label={`Open ${image.alt}`}
              aria-haspopup="dialog"
              onClick={() => {
                setAt({ index: i, dir: 1 });
                setOpen(true);
                setLent(true);
              }}
              initial={false}
              whileHover={reduce ? undefined : { scale: stack ? 1.05 : 1.02 }}
              whileTap={reduce ? undefined : { scale: 0.97 }}
              transition={spring}
              style={{ borderRadius: radius, visibility: lent && i === index ? "hidden" : undefined, ...(stack && { rotate: turn, zIndex: shown - i, "--away": i - middle } as object) }}
              className={cn(
                "group relative block cursor-zoom-in overflow-hidden bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                variant === "grid" && "aspect-[4/3]",
                variant === "cover" && (i ? "aspect-square" : "col-span-2 row-span-2"),
                variant === "strip" && "h-44 shrink-0 snap-start sm:h-56",
                stack && "col-start-1 row-start-1 aspect-[4/5] w-[52%] border-4 border-white shadow-xl shadow-black/30 transition-[translate] duration-500 ease-[cubic-bezier(0.3,1.4,0.5,1)] group-focus-within/pile:[translate:calc(var(--away)*38%)] group-hover/pile:[translate:calc(var(--away)*38%)] motion-reduce:transition-none",
                hidden && "hidden",
              )}
            >
              <img src={image.thumb ?? image.src} alt="" loading="lazy" draggable={false} className={cn("object-cover", variant === "strip" ? "h-full w-auto max-w-none" : "size-full")} />
              {variant === "cover" && more > 0 && i === shown - 1 && <span aria-hidden className="absolute inset-0 grid place-items-center bg-black/55 text-xl font-semibold text-white">+{more}</span>}
            </motion.button>
          );
        })}
      </div>
      <AnimatePresence onExitComplete={() => setLent(false)}>
        {open && (
          <Dialog.Portal forceMount key="viewer">
            <Lightbox images={images} index={index} dir={dir} radius={radius} color={color} close={() => setOpen(false)} back={() => small.current[Math.min(index, shown - 1)]?.focus({ preventScroll: true })} spotOf={spotOf} ratioOf={ratioOf} go={(by) => setAt(({ index }) => ({ index: (index + by + images.length) % images.length, dir: Math.sign(by) }))} />
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
