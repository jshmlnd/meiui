"use client";

import { Magnet, Pause, Play, SkipBack, ZoomIn } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Slider } from "radix-ui";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { boxOf, focusRing, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { colorOf } from "@/registry/mei/avatar/avatar";
import { follow } from "@/registry/mei/follow/follow";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: tracks with their names beside them.
 * compact: thin tracks without names.
 * waveform: sound waves in every clip.
 * gooey: clips that melt together where they touch.
 * glass: a see-through card.
 */
export type MediaTimelineVariant = "default" | "compact" | "waveform" | "gooey" | "glass";
export type MediaTrack = { id: string; name: string; icon?: React.ReactNode };
export type MediaClip = {
  id: string;
  /** The id of its track. */
  track: string;
  name: string;
  /** In seconds. */
  start: number;
  /** In seconds. */
  length: number;
  /** Seconds cut off its beginning. It can be pulled back out by as much. */
  cut?: number;
  /** How long the file is, in seconds. The clip can't get longer than that. */
  source?: number;
  color?: string;
  /** How loud it is, 0 to 1, for sound waves. */
  peaks?: number[];
  /** A picture that repeats inside the clip. */
  src?: string;
};

export type MediaTimelineProps = {
  tracks: MediaTrack[];
  clips: MediaClip[];
  /** Lets people move and trim clips, and gets the changed one when they let go. */
  onChange?: (clip: MediaClip) => void;
  /** Deletes the clip that has the focus with the Delete key. */
  onDelete?: (id: string) => void;
  time?: number;
  /** Where it stands, in seconds. */
  defaultTime?: number;
  /** It plays, or somebody moved the line. Keep your video at this time. */
  onTimeChange?: (time: number) => void;
  onPlayingChange?: (playing: boolean) => void;
  /** Clips jump to the ends of others when they come near. */
  snapping?: boolean;
  /** Pixels for one second, when nobody zoomed yet. */
  zoom?: number;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the tracks and letters are. */
  size?: Size;
  variant?: MediaTimelineVariant;
  /** Any CSS color for the line and for clips without a color. */
  color?: string;
  className?: string;
};

const SHORTEST = 0.2;
const tidy = (seconds: number) => Math.round(seconds * 1000) / 1000;
/** The nearest of some points, when one is near enough, or the value itself. */
export const snapTo = (value: number, points: number[], near: number) => points.reduce((best, point) => (Math.abs(point - value) < Math.abs(best - value) || (best === value && Math.abs(point - value) <= near) ? (Math.abs(point - value) <= near ? point : best) : best), value);
/** The clip moved, or pulled at one of its ends, by some seconds. */
export function changeClip(clip: MediaClip, part: "move" | "start" | "end", by: number): MediaClip {
  const cut = clip.cut ?? 0;
  if (part === "move") return { ...clip, start: tidy(Math.max(0, clip.start + by)) };
  if (part === "end") return { ...clip, length: tidy(Math.max(SHORTEST, Math.min(clip.length + by, (clip.source ?? Infinity) - cut))) };
  const least = clip.source === undefined ? -clip.start : -Math.min(clip.start, cut);
  const step = Math.max(least, Math.min(by, clip.length - SHORTEST));
  return { ...clip, start: tidy(clip.start + step), length: tidy(clip.length - step), cut: tidy(Math.max(0, cut + step)) };
}
/** Such as 1:05.3. */
export const timecode = (seconds: number) => {
  const tenths = Math.round(Math.max(0, seconds) * 10);
  return `${Math.floor(tenths / 600)}:${String(Math.floor((tenths % 600) / 10)).padStart(2, "0")}.${tenths % 10}`;
};
// sound that isn't given still gets waves, and always the same ones
const wavesOf = (clip: MediaClip) => clip.peaks ?? Array.from({ length: Math.min(400, Math.ceil((clip.source ?? clip.length + (clip.cut ?? 0)) * 7)) }, (_, i) => 0.25 + 0.7 * Math.abs(Math.sin(i * 0.37 + clip.name.length) * Math.cos(i * 0.11 + clip.id.length)));

/** Clips on tracks, to move, trim and play. */
export function MediaTimeline({ tracks, clips, onChange, onDelete, time, defaultTime = 0, onTimeChange, onPlayingChange, snapping = true, zoom = 48, label = "Timeline", variant = "default", size = "md", color, className }: MediaTimelineProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultTime);
  const [playing, setPlaying] = useState(false);
  const [scale, setScale] = useState(zoom);
  const [snaps, setSnaps] = useState(snapping);
  const [draft, setDraft] = useState<MediaClip | null>(null);
  const [guide, setGuide] = useState<number | null>(null);
  const now = time ?? own;
  const compact = variant === "compact";
  const gooey = variant === "gooey";
  const height = (compact ? 30 : variant === "waveform" ? 64 : 48) * scaleOf[size];
  const shown = clips.map((clip) => (clip.id === draft?.id ? draft : clip));
  const end = clips.reduce((last, clip) => Math.max(last, clip.start + clip.length), 0);
  const room = Math.max(end, now) + 4;
  const move = reduce ? still : spring;
  const every = [0.5, 1, 2, 5, 10, 30, 60, 300].find((step) => step * scale >= 56) ?? 600;
  const hue = (clip: MediaClip) => clip.color ?? (color ? "var(--tint)" : colorOf(clip.track));
  const playhead = "var(--tint, #EF4444)";

  const seek = (next: number) => {
    const to = Math.max(0, Math.min(next, room));
    setOwn(to);
    onTimeChange?.(to);
  };
  const run = (on: boolean) => {
    if (on && now >= end) seek(0);
    setPlaying(on && end > 0);
    onPlayingChange?.(on && end > 0);
  };
  const latest = useRef({ now, seek, run, end });
  useEffect(() => { latest.current = { now, seek, run, end }; });
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(at) {
      const { now: from, seek: to, run: stop, end: over } = latest.current;
      const next = from + (at - last) / 1000;
      last = at;
      to(Math.min(next, over));
      if (next >= over) return stop(false);
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  // the line stays in sight while it plays
  useEffect(() => {
    const box = scroller.current;
    if (!box || !playing) return;
    const x = now * scale;
    if (x < box.scrollLeft || x > box.scrollLeft + box.clientWidth - 40) box.scrollLeft = x - 40;
  }, [now, scale, playing]);

  const scrub = (e: React.PointerEvent) => {
    if (e.button) return;
    const { left } = e.currentTarget.getBoundingClientRect();
    const from = (e.clientX - left) / scale;
    run(false);
    seek(from);
    follow(e, (dx) => seek(from + dx / scale), (kept) => { if (!kept) seek(now); });
  };
  const grab = (e: React.PointerEvent, clip: MediaClip, part: "move" | "start" | "end") => {
    if (e.button || !onChange) return;
    e.stopPropagation();
    const points = [0, now, ...clips.filter((one) => one.id !== clip.id).flatMap((one) => [one.start, one.start + one.length])];
    const lanes = [...e.currentTarget.closest("[data-lanes]")!.querySelectorAll<HTMLElement>("[data-lane]")];
    let next = clip;
    follow(
      e,
      (dx, _, at) => {
        next = changeClip(clip, part, dx / scale);
        let caught: number | null = null;
        if (snaps && !at.altKey) {
          const edges = part === "start" ? [next.start] : part === "end" ? [next.start + next.length] : [next.start, next.start + next.length];
          for (const edge of edges) {
            const to = snapTo(edge, points, 8 / scale);
            if (to === edge && !points.includes(edge)) continue;
            next = changeClip(next, part, to - edge);
            caught = to;
            break;
          }
        }
        if (part === "move") {
          const lane = lanes.find((el) => { const { top, bottom } = el.getBoundingClientRect(); return at.clientY >= top && at.clientY < bottom; });
          if (lane) next = { ...next, track: lane.dataset.lane! };
        }
        setGuide(caught);
        setDraft(next);
      },
      (kept, moved) => {
        setDraft(null);
        setGuide(null);
        if (kept && moved) onChange(next);
      },
    );
  };
  const spoken = (clip: MediaClip) => `${clip.name}, ${tracks.find((track) => track.id === clip.track)?.name ?? ""}, from ${timecode(clip.start)} to ${timecode(clip.start + clip.length)}`;

  return (
    <section
      aria-label={label}
      onKeyDown={(e) => {
        const target = e.target as HTMLElement;
        if (e.key !== " " || target.closest("button:not([data-clip]), input")) return;
        e.preventDefault();
        run(!playing);
      }}
      style={{ ...tint(color), ...sized(size) }}
      className={cn("w-full min-w-0 overflow-hidden text-sm", boxOf(variant), className)}
    >
      <header className="flex items-center gap-1.5 border-b border-border p-2">
        <button type="button" aria-label="Back to the start" onClick={() => seek(0)} className={iconButton}><SkipBack className="fill-current" /></button>
        <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => run(!playing)} className={cn("grid size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-foreground text-background transition-transform active:scale-90 [&_svg]:size-4 [&_svg]:fill-current", focusRing)}><motion.span key={String(playing)} initial={reduce ? false : { scale: 0.5 }} animate={{ scale: 1 }} transition={move} className="flex">{playing ? <Pause /> : <Play className="translate-x-px" />}</motion.span></button>
        <span className="pl-1.5 font-mono text-xs whitespace-nowrap tabular-nums">{timecode(now)}<span className="text-muted-foreground"> / {timecode(end)}</span></span>
        <span className="ml-auto flex min-w-0 items-center gap-2">
          {onChange && <button type="button" aria-label="Snap to other clips" title="Snap to other clips" aria-pressed={snaps} onClick={() => setSnaps(!snaps)} className={cn(iconButton, snaps && "bg-foreground/10 text-foreground")}><Magnet /></button>}
          <ZoomIn aria-hidden className="size-4 text-muted-foreground max-sm:hidden" />
          <Slider.Root min={8} max={200} value={[scale]} onValueChange={([next]) => setScale(next)} className="relative flex h-6 w-24 min-w-10 cursor-pointer touch-none items-center"><Slider.Track className="relative h-1 w-full rounded-full bg-foreground/15"><Slider.Range className="absolute h-full rounded-full bg-foreground/50" /></Slider.Track><Slider.Thumb aria-label="Zoom" className={cn("block size-3.5 rounded-full bg-foreground shadow", focusRing)} /></Slider.Root>
        </span>
      </header>
      <div className="flex">
        {!compact && <div aria-hidden className="w-28 shrink-0 border-r border-border pt-7 max-sm:w-10">{tracks.map((track) => <div key={track.id} style={{ height }} className="flex items-center gap-2 border-t border-border/60 px-3 text-xs font-medium text-muted-foreground max-sm:justify-center max-sm:px-0 [&_svg]:size-4 [&_svg]:shrink-0">{track.icon}<span className="truncate max-sm:hidden">{track.name}</span></div>)}</div>}
        <div ref={scroller} className={cn("min-w-0 flex-1 overflow-x-auto", thinScroll)}>
          <div style={{ width: room * scale }} className="relative min-w-full">
            <div onPointerDown={scrub} className="relative h-7 cursor-ew-resize touch-none">
              {Array.from({ length: Math.ceil(room / every) + 1 }, (_, i) => <span key={i} aria-hidden style={{ left: i * every * scale }} className="pointer-events-none absolute inset-y-0 border-l border-border pt-1 pl-1.5 text-xs text-muted-foreground tabular-nums">{timecode(i * every).replace(/\.0$/, "")}</span>)}
            </div>
            <div data-lanes="" className="relative">
              {tracks.map((track) => <div key={track.id} data-lane={track.id} onPointerDown={scrub} style={{ height }} className={cn("border-t border-border/60 transition-colors", draft?.track === track.id && "bg-foreground/4")} />)}
              <div role="list" aria-label="Clips" className="pointer-events-none absolute inset-0" style={gooey && !reduce ? { filter: `url(#${id})` } : undefined}>
                {gooey && !reduce && <Goo id={id} blur={5} />}
                <AnimatePresence initial={false}>
                  {shown.map((clip) => {
                    const lane = tracks.findIndex((track) => track.id === clip.track);
                    if (lane < 0) return null;
                    const held = draft?.id === clip.id;
                    return (
                      <motion.div key={clip.id} role="listitem" initial={reduce ? { opacity: 0 } : { opacity: 0, scaleY: 0.4 }} animate={{ x: clip.start * scale, y: lane * height + 1, width: clip.length * scale, opacity: 1, scaleY: 1 }} exit={{ opacity: 0, scaleY: reduce ? 1 : 0.2, transition: { duration: reduce ? 0 : 0.14 } }} transition={held && !gooey ? { ...still, y: move } : move} style={{ height: height - 1, "--clip": hue(clip), zIndex: held ? 5 : undefined } as unknown as React.CSSProperties} className="group/clip pointer-events-auto absolute top-0 left-0 p-0.5">
                        <button
                          type="button"
                          data-clip=""
                          aria-label={spoken(clip)}
                          aria-describedby={onChange ? `${id}keys` : undefined}
                          onPointerDown={(e) => grab(e, clip, "move")}
                          onClick={() => { if (now < clip.start || now > clip.start + clip.length) seek(clip.start); }}
                          onKeyDown={(e) => {
                            if (e.key === "Delete" && onDelete) { e.preventDefault(); return onDelete(clip.id); }
                            const [dx, dy] = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0];
                            if (!onChange || (!dx && !dy)) return;
                            e.preventDefault();
                            if (dx) onChange(changeClip(clip, e.shiftKey ? "end" : "move", dx));
                            else if (tracks[lane + dy]) onChange({ ...clip, track: tracks[lane + dy].id });
                          }}
                          className={cn("relative block size-full touch-pan-y overflow-hidden text-left", compact ? "rounded-md" : gooey ? "rounded-full" : "rounded-lg", onChange ? "cursor-grab active:cursor-grabbing" : "cursor-pointer", variant === "glass" ? "border border-(--clip) bg-[color-mix(in_oklab,var(--clip)_32%,transparent)] text-foreground" : "bg-[color-mix(in_oklab,var(--clip)_78%,black)] text-white", clip.src && "text-white", held && !gooey && "shadow-xl shadow-black/40", focusRing, "focus-visible:ring-inset")}
                        >
                          {clip.src && <span aria-hidden style={{ backgroundImage: `linear-gradient(rgb(0 0 0 / .35), rgb(0 0 0 / .35)), url("${clip.src}")`, backgroundSize: "auto 100%", backgroundPositionX: -(clip.cut ?? 0) * scale }} className="absolute inset-0" />}
                          {(variant === "waveform" || clip.peaks) && !clip.src && (
                            <svg aria-hidden preserveAspectRatio="none" viewBox="0 0 80 40" style={{ width: (clip.source ?? clip.length + (clip.cut ?? 0)) * scale, left: -(clip.cut ?? 0) * scale }} className="absolute inset-y-0 h-full max-w-none opacity-60">
                              {wavesOf(clip).map((loud, i, all) => <rect key={i} x={(i / all.length) * 80 + 0.2} width={(80 / all.length) * 0.6} y={24 - loud * 14} height={Math.max(0.6, loud * 28)} fill="currentColor" />)}
                            </svg>
                          )}
                          <span className={cn("block max-w-full truncate text-xs font-medium", variant === "waveform" ? "absolute top-1 left-1 max-w-[calc(100%-var(--spacing)*2)] rounded-md bg-black/45 px-1.5 py-0.5" : "relative px-2.5", gooey && "px-4")}>{clip.name}</span>
                        </button>
                        {onChange && (["start", "end"] as const).map((part) => <span key={part} aria-hidden onPointerDown={(e) => grab(e, clip, part)} className={cn("absolute inset-y-0 flex w-3 cursor-ew-resize touch-none items-center justify-center opacity-0 transition-opacity group-focus-within/clip:opacity-100 group-hover/clip:opacity-100 pointer-coarse:opacity-100", part === "start" ? "left-0.5" : "right-0.5")}><span className="h-1/2 w-1 rounded-full bg-white shadow ring-1 ring-black/25" /></span>)}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
              {guide !== null && <span aria-hidden style={{ left: guide * scale }} className="pointer-events-none absolute inset-y-0 z-10 w-px bg-amber-400" />}
            </div>
            <span style={{ transform: `translateX(${now * scale}px)` }} className="pointer-events-none absolute inset-y-0 left-0 z-20 w-0">
              <span aria-hidden style={{ background: playhead }} className="absolute inset-y-0 -left-px w-0.5" />
              <span role="slider" tabIndex={0} aria-label="Time" aria-valuemin={0} aria-valuemax={Math.round(end)} aria-valuenow={Math.round(now)} aria-valuetext={timecode(now)} onKeyDown={(e) => { const step = { ArrowLeft: -0.1, ArrowRight: 0.1, PageDown: -5, PageUp: 5, Home: -Infinity, End: Infinity }[e.key]; if (!step) return; e.preventDefault(); seek(step === Infinity ? end : now + (e.shiftKey ? step * 10 : step)); }} style={{ background: playhead }} className={cn("absolute top-0 -left-1.75 h-4 w-3.5 rounded-t-sm rounded-b-full", focusRing)} />
            </span>
          </div>
        </div>
      </div>
      <span id={`${id}keys`} hidden>Arrow keys move it, with Shift they change its end{onDelete ? ", Delete removes it" : ""}</span>
    </section>
  );
}
