"use client";

import { ChevronLeft, ChevronRight, Download, LoaderCircle, WandSparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, boxOf, button, focusRing, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { fieldBox, menuLook, Pick, Segments } from "@/registry/mei/fields/fields";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: pictures in a grid.
 * filmstrip: a row to scroll through.
 * focus: one large picture, with the others below.
 * gooey: a drop of light runs around while it works.
 * glass: a see-through card.
 */
export type ImageGeneratorPanelVariant = "default" | "filmstrip" | "focus" | "gooey" | "glass";
export type GeneratedImage = { id: string; src: string; alt?: string };
export type ImageRequest = { prompt: string; ratio: string; count: number; style?: string };

export type ImageGeneratorPanelProps = {
  /** Makes the pictures and returns them. An error thrown in it is shown. */
  onGenerate: (request: ImageRequest) => Promise<GeneratedImage[]>;
  /** The pictures it starts with. */
  defaultImages?: GeneratedImage[];
  /** The words it starts with. */
  defaultPrompt?: string;
  /** The shapes to pick from, as width:height. */
  ratios?: string[];
  /** Looks to pick from, such as Photo and Drawing. */
  styles?: string[];
  /** How many pictures one press makes. */
  count?: number;
  /** Shows a button on every picture that takes it. */
  onPick?: (image: GeneratedImage) => void;
  pickLabel?: string;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the fields and letters are. */
  size?: Size;
  variant?: ImageGeneratorPanelVariant;
  /** Any CSS color for the button and the light of what is on its way. */
  color?: string;
  className?: string;
};

const grain = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/></filter><rect width="160" height="160" filter="url(#n)"/></svg>')}")`;
const shape = (ratio: string) => { const [w, h] = ratio.split(":").map(Number); return w > 0 && h > 0 ? `${w} / ${h}` : "1 / 1"; };

/** A picture that sharpens out of noise, or the noise while there is none yet. */
function Frame({ image, ratio, i, children, className }: { image?: GeneratedImage; ratio: string; i: number; children?: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  const [loaded, setLoaded] = useState(false);
  const sharp = !!image && loaded;
  return (
    <span style={{ aspectRatio: shape(ratio) }} className={cn("group/frame relative block overflow-hidden rounded-xl bg-foreground/8", className)}>
      {image && (
        <motion.img src={image.src} alt={image.alt ?? ""} draggable={false} ref={(el) => { if (el?.complete && el.naturalWidth) setLoaded(true); }} onLoad={() => setLoaded(true)} onError={() => setLoaded(true)} initial={{ opacity: 0, filter: reduce ? "blur(0px)" : "blur(28px)", scale: reduce ? 1 : 1.12 }} animate={sharp ? { opacity: 1, filter: "blur(0px)", scale: 1 } : {}} transition={{ duration: reduce ? 0.2 : 1.3, delay: reduce ? 0 : i * 0.12, ease: [0.2, 0.7, 0.2, 1] }} className="absolute inset-0 size-full object-cover" />
      )}
      <AnimatePresence>
        {!sharp && (
          <motion.span key="noise" aria-hidden exit={{ opacity: 0 }} transition={{ duration: reduce ? 0.2 : 1.1, delay: reduce ? 0 : i * 0.12 }} className="absolute inset-0">
            <motion.span animate={reduce ? undefined : { backgroundPosition: ["20% 10%", "80% 40%", "30% 90%", "20% 10%"] }} transition={{ duration: 7 + i, repeat: Infinity, ease: "easeInOut" }} style={{ backgroundSize: "260% 260%", backgroundImage: "radial-gradient(circle at 30% 30%, var(--tint, #7C83FF), transparent 42%), radial-gradient(circle at 72% 62%, color-mix(in oklab, var(--tint, #FF8FB1) 60%, white), transparent 46%)" }} className="absolute inset-0 opacity-55 blur-xl" />
            <motion.span animate={reduce ? undefined : { x: [0, -34, 21, -12, 0], y: [0, 18, -27, 9, 0] }} transition={{ duration: 0.7, repeat: Infinity, ease: "linear", times: [0, 0.25, 0.5, 0.75, 1] }} style={{ backgroundImage: grain }} className="absolute -inset-12 opacity-45 mix-blend-overlay" />
          </motion.span>
        )}
      </AnimatePresence>
      {children}
    </span>
  );
}

/** Words in, pictures out. They sharpen out of noise as they arrive. */
export function ImageGeneratorPanel({ onGenerate, defaultImages = [], defaultPrompt = "", ratios = ["1:1", "4:3", "16:9", "3:4"], styles, count = 4, onPick, pickLabel = "Use it", label = "Image generator", variant = "default", size, color, className }: ImageGeneratorPanelProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [ratio, setRatio] = useState(ratios[0] ?? "1:1");
  const [drawn, setDrawn] = useState(ratio);
  const [style, setStyle] = useState(styles?.[0]);
  const [images, setImages] = useState(defaultImages);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [at, setAt] = useState(0);
  const focus = variant === "focus";
  const film = variant === "filmstrip";
  const gooey = variant === "gooey";
  const move = reduce ? still : spring;
  const many = busy ? Math.max(1, count) : images.length;
  const now = Math.min(at, Math.max(0, many - 1));
  const generate = async () => {
    const words = prompt.trim();
    if (!words || busy) return;
    setBusy(true);
    setError("");
    setDrawn(ratio);
    setAt(0);
    try {
      setImages(await onGenerate({ prompt: words, ratio, count, style }));
    } catch (reason) {
      setError(reason instanceof Error && reason.message ? reason.message : "It did not work. Try again.");
    }
    setBusy(false);
  };
  const frame = (i: number, extra?: string) => {
    const image = busy ? undefined : images[i];
    return (
      <Frame key={image?.id ?? `wait${i}`} image={image} ratio={drawn} i={i} className={extra}>
        {image && onPick && <button type="button" aria-label={`${pickLabel}: ${image.alt ?? `picture ${i + 1}`}`} onClick={() => onPick(image)} className={cn("absolute right-2 bottom-2 flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-black/65 px-2.5 text-xs font-medium text-white opacity-0 backdrop-blur-sm transition-opacity group-hover/frame:opacity-100 hover:bg-black/80 focus-visible:opacity-100 pointer-coarse:opacity-100 [&_svg]:size-3.5", focusRing)}><Download aria-hidden />{pickLabel}</button>}
      </Frame>
    );
  };

  return (
    <section aria-label={label} style={{ ...tint(color), ...sized(size) }} className={cn("@container flex w-full min-w-0 flex-col overflow-hidden text-sm", boxOf(variant), className)}>
      <form onSubmit={(e) => { e.preventDefault(); generate(); }} className="shrink-0 space-y-2.5 p-3">
        <div className="relative">
          {gooey && (
            <AnimatePresence>
              {busy && !reduce && (
                <motion.span key="run" aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute -inset-1 overflow-hidden rounded-2xl" style={{ filter: `url(#${id})` }}>
                  <Goo id={id} blur={6} />
                  {[0, 1, 2].map((i) => <motion.span key={i} animate={{ left: ["-6%", "100%", "100%", "-6%", "-6%"], top: ["-10%", "-10%", "80%", "80%", "-10%"] }} transition={{ duration: 3.2, repeat: Infinity, ease: "linear", delay: i * 0.16, times: [0, 0.42, 0.5, 0.92, 1] }} style={{ scale: 1 - i * 0.22 }} className="absolute size-9 rounded-full bg-(--tint,#7C83FF)" />)}
                </motion.span>
              )}
            </AnimatePresence>
          )}
          <textarea aria-label="What to draw" placeholder="A lighthouse at dawn, soft light" rows={2} value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); generate(); } }} className={cn(fieldBox, "relative block h-auto resize-none rounded-xl py-2.5", gooey && "bg-[color-mix(in_oklab,var(--foreground)_7%,var(--card))] hover:bg-[color-mix(in_oklab,var(--foreground)_7%,var(--card))]", focusRing)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segments label="Shape" value={ratio} onChange={setRatio} gooey={gooey} options={ratios.map((one) => ({ value: one, label: one }))} />
          {styles && styles.length > 0 && <Pick label="Style" value={style} onChange={setStyle} options={styles.map((one) => ({ value: one, label: one }))} look={menuLook(variant)} color={color} size={size} className="w-32" />}
          <button type="submit" disabled={busy || !prompt.trim()} aria-busy={busy} className={cn(button, accent, "ml-auto")}>{busy ? <LoaderCircle aria-hidden className="animate-spin" /> : <WandSparkles aria-hidden />}{busy ? "Drawing" : "Draw"}</button>
        </div>
        <p role={error ? "alert" : "status"} className={cn(error ? "text-destructive" : "sr-only")}>{error || (busy ? "Drawing" : images.length ? `${images.length} pictures are ready` : "")}</p>
      </form>
      {many > 0 && (
        <div className="min-h-0 flex-1 overflow-hidden border-t border-border">
          {focus ? (
            <div className="space-y-2.5 p-3">
              <div className="relative mx-auto w-full" style={{ maxWidth: `min(100%, calc(var(--spacing) * 90 * ${shape(drawn)}))` }}>
                <AnimatePresence initial={false} mode="popLayout"><motion.div key={`${busy} ${now}`} initial={reduce ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={move}>{frame(now)}</motion.div></AnimatePresence>
              </div>
              <div role="group" aria-label="Pictures" className="flex justify-center gap-2">
                <button type="button" aria-label="Previous picture" disabled={now === 0} onClick={() => setAt(now - 1)} className={cn(button, "px-1.5 text-muted-foreground hover:text-foreground")}><ChevronLeft /></button>
                {Array.from({ length: many }, (_, i) => <button key={i} type="button" aria-label={`Show picture ${i + 1}`} aria-current={i === now || undefined} onClick={() => setAt(i)} className={cn("relative w-12 cursor-pointer rounded-lg", focusRing)}>{i === now && <motion.span aria-hidden layoutId={reduce ? undefined : id} transition={move} className="absolute -inset-1 rounded-xl ring-2 ring-(--tint,var(--foreground))" />}<Frame image={busy ? undefined : images[i]} ratio="1:1" i={i} className="rounded-lg" /></button>)}
                <button type="button" aria-label="Next picture" disabled={now >= many - 1} onClick={() => setAt(now + 1)} className={cn(button, "px-1.5 text-muted-foreground hover:text-foreground")}><ChevronRight /></button>
              </div>
            </div>
          ) : (
            <motion.div layout={!reduce} transition={move} tabIndex={film ? 0 : undefined} className={cn("p-3 outline-none", film ? ["flex snap-x gap-2.5 overflow-x-auto", thinScroll] : "grid grid-cols-2 gap-2.5 @2xl:grid-cols-4")}>
              {Array.from({ length: many }, (_, i) => frame(i, film ? "h-52 shrink-0 snap-start" : undefined))}
            </motion.div>
          )}
        </div>
      )}
    </section>
  );
}
