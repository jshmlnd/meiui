"use client";

import { Captions, CaptionsOff, FastForward, Maximize, Minimize, PictureInPicture2, Rewind, RotateCcw, Volume1, Volume2, VolumeX } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useSpring, type MotionValue } from "motion/react";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { inkOn } from "@/registry/mei/tint/tint";

/**
 * glass: one frosted bar that floats over the picture.
 * gooey: drops that melt together when the controls leave.
 * minimal: bare controls, and a thin line of progress that stays.
 * panel: a card under the picture whose controls never leave.
 */
export type VideoPlayerVariant = "glass" | "gooey" | "minimal" | "panel";
export type VideoChapter = { /** Where it starts, in seconds. */ time: number; title: string };

export type VideoPlayerProps = {
  src: string;
  title: string;
  /** The picture shown until it plays. Without it, the video's first frame. */
  poster?: string;
  /** Address of a WebVTT file on your own site. */
  captions?: string;
  chapters?: VideoChapter[];
  /** A smaller file of the same video, for the picture above the timeline. */
  previewSrc?: string;
  variant?: VideoPlayerVariant;
  /** Any CSS color for the play button and the part that has played. */
  color?: string;
  /** Light from the picture falls on what is around the player. */
  ambient?: boolean;
  /** Corner radius in px. */
  radius?: number;
  /** Width by height, as CSS writes it. */
  ratio?: string;
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 420, damping: 32 };
const flying = { type: "spring" as const, stiffness: 210, damping: 24 };
const SPEEDS = [1, 1.25, 1.5, 2, 0.5, 0.75];
const PREVIEW = 160; // its width in px
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const clock = (s: number) => {
  const [h, m, sec] = [Math.floor(s / 3600), Math.floor(s / 60) % 60, String(Math.floor(s % 60)).padStart(2, "0")];
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};
const never = () => () => {};
const usePictureInPicture = () => useSyncExternalStore(never, () => Boolean(document.pictureInPictureEnabled), () => false);

/** A triangle whose two halves become the two bars of the pause sign. */
function PlayPause({ playing, reduce, className }: { playing: boolean; reduce: boolean; className?: string }) {
  const halves = playing ? ["M7 5L10 5L10 19L7 19Z", "M14 5L17 5L17 19L14 19Z"] : ["M7 5L12.5 8.5L12.5 15.5L7 19Z", "M12.5 8.5L18 12L18 12L12.5 15.5Z"];
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" className={className}>
      {halves.map((d, i) => <motion.path key={i} initial={false} animate={{ d }} transition={reduce ? { duration: 0 } : { duration: 0.22, ease: "easeInOut" }} />)}
    </svg>
  );
}

/** Another copy of the video that shows the moment under the pointer. */
function Preview({ src, time }: { src: string; time: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current!;
    // one jump at a time, so that a quick pointer doesn't leave it loading forever
    const go = () => { if (!el.seeking && Math.abs(el.currentTime - time) > 0.25) el.currentTime = time; };
    go();
    el.addEventListener("seeked", go);
    return () => el.removeEventListener("seeked", go);
  }, [time]);
  return <video ref={ref} src={src} muted playsInline preload="auto" tabIndex={-1} aria-hidden className="aspect-video w-full rounded-lg bg-white/10 object-cover" />;
}

type TimelineProps = { progress: MotionValue<number>; time: number; duration: number; buffered: number; chapters: VideoChapter[]; src: string; reduce: boolean; seek: (to: number) => void; hold: (on: boolean) => void };

function Timeline({ progress, time, duration, buffered, chapters, src, reduce, seek, hold }: TimelineProps) {
  const bar = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0); // where the pointer is, 0 to 1
  const [over, setOver] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [met, setMet] = useState(false); // the preview loads the first time it is needed
  const x = useMotionValue(0);
  const smooth = useSpring(x, { stiffness: 600, damping: 45 });
  const active = over || dragging;

  const starts = [0, ...chapters.map((c) => c.time).filter((t) => t > 0 && t < duration)].sort((a, b) => a - b);
  const parts = starts.map((start, i) => ({ from: duration ? start / duration : 0, to: duration && i + 1 < starts.length ? starts[i + 1] / duration : 1 }));
  const titleAt = (seconds: number) => chapters.findLast((c) => c.time <= seconds)?.title;

  const track = (e: PointerEvent) => {
    const box = bar.current!.getBoundingClientRect();
    const player = bar.current!.closest("[data-player]")!.getBoundingClientRect();
    const shrunk = box.width / bar.current!.offsetWidth || 1;
    const share = clamp((e.clientX - box.left) / (box.width || 1), 0, 1);
    const half = PREVIEW / 2 + 8;
    const to = clamp((share * box.width) / shrunk, (player.left - box.left) / shrunk + half, (player.right - box.left) / shrunk - half);
    x.set(to);
    if (!active) smooth.jump(to);
    setAt(share);
    return share;
  };
  const release = () => {
    setDragging(false);
    setOver(false);
    hold(false);
  };
  return (
    <motion.div
      ref={bar}
      role="slider"
      data-pointed={active || undefined}
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.floor(duration)}
      aria-valuenow={Math.floor(time)}
      aria-valuetext={[`${clock(time)} of ${clock(duration)}`, titleAt(time)].filter(Boolean).join(", ")}
      onPointerEnter={(e) => { if (e.pointerType !== "touch") { track(e); setOver(true); setMet(true); } }}
      onPointerLeave={() => setOver(false)}
      onPointerDown={(e) => {
        if (e.button || !duration) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setMet(true);
        setDragging(true);
        hold(true);
        seek(track(e) * duration);
      }}
      onPointerMove={(e) => {
        const share = track(e);
        if (dragging) seek(share * duration);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      style={{ "--p": progress } as object}
      className="group/line relative flex h-6 min-w-0 flex-1 cursor-pointer touch-none items-center gap-[3px] rounded-full outline-none select-none focus-visible:ring-2 focus-visible:ring-(--ink)"
    >
      {parts.map(({ from, to }) => {
        const share = (of: string) => `scaleX(clamp(0, (${of} - ${from}) / ${to - from}, 1))`;
        const here = active && at >= from && at <= to;
        return (
          <span key={from} style={{ flexGrow: to - from }} className={cn("relative h-1 basis-0 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--ink)_24%,transparent)] transition-[height] duration-200 motion-reduce:transition-none", active && "h-1.5", here && "h-2.5")}>
            <span style={{ transform: share(String(buffered)) }} className="absolute inset-0 origin-left bg-[color-mix(in_oklab,var(--ink)_28%,transparent)] transition-transform duration-500 motion-reduce:transition-none" />
            <span style={{ transform: share("var(--p)") }} className="absolute inset-0 origin-left bg-(--accent)" />
          </span>
        );
      })}
      <span aria-hidden className={cn("pointer-events-none absolute top-1/2 left-[calc(var(--p)*100%)] size-3.5 -translate-1/2 rounded-full bg-(--accent) shadow-md shadow-black/40 transition-[scale] duration-200 group-focus-visible/line:scale-100 motion-reduce:transition-none", active ? "scale-100" : "scale-0", dragging && "scale-125")} />
      {met && (
        <motion.div
          aria-hidden
          initial={false}
          animate={{ opacity: active ? 1 : 0, y: active || reduce ? 0 : 10, scale: active || reduce ? 1 : 0.85 }}
          transition={reduce ? { duration: 0 } : spring}
          style={{ x: reduce ? x : smooth, width: PREVIEW, marginLeft: -PREVIEW / 2 }}
          className="pointer-events-none absolute bottom-full left-0 z-10 mb-3 origin-bottom rounded-xl border border-white/15 bg-black/85 p-1 text-center text-white shadow-xl shadow-black/40"
        >
          <Preview src={src} time={at * duration} />
          <span className="block truncate px-1 pt-1 text-xs"><span className="font-medium tabular-nums">{clock(at * duration)}</span> {titleAt(at * duration) && <span className="text-white/65">{titleAt(at * duration)}</span>}</span>
        </motion.div>
      )}
    </motion.div>
  );
}

type Slot = { key: string; width: number; node: ReactNode; className?: string };

/** A video with controls of its own. Space plays, the arrows jump, and M, C and F are for sound, captions and full screen. */
export function VideoPlayer({ src, title, poster, captions, chapters = [], previewSrc, variant = "glass", color, ambient = true, radius = 18, ratio = "16 / 9", className }: VideoPlayerProps) {
  const reduce = useReducedMotion();
  const goo = `goo-${useId().replace(/\W/g, "")}`;
  const canFloat = usePictureInPicture();
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const captionTrack = useRef<HTMLTrackElement>(null);
  const light = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLButtonElement>(null); // the play button among the controls
  const big = useRef<HTMLButtonElement>(null); // the one on the picture
  const sleep = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastTap = useRef(0);
  const progress = useMotionValue(0);

  const [stage, setStage] = useState<"new" | "on" | "ended" | "failed">("new");
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [loud, setLoud] = useState(false); // the volume slider is out
  const [speed, setSpeed] = useState(1);
  const [reading, setReading] = useState(true);
  const [cue, setCue] = useState("");
  const [full, setFull] = useState(false);
  const [awake, setAwake] = useState(true);
  const [held, setHeld] = useState(false);
  const [sign, setSign] = useState<{ n: number; what: "play" | "pause" | "back" | "forward" } | null>(null);
  const [flight, setFlight] = useState({ x: 0, y: 0, scale: 0.6 });

  const panel = variant === "panel";
  const started = stage === "on";
  const shown = started && (panel || awake || !playing || held);
  const quiet = muted || volume === 0;
  const chapter = chapters.findLast((c) => c.time <= time)?.title;

  /** Shows the controls, and hides them again after a while. */
  const wake = () => {
    setAwake(true);
    clearTimeout(sleep.current);
    sleep.current = setTimeout(() => setAwake(false), 2600);
  };
  useEffect(() => () => clearTimeout(sleep.current), []);

  const flash = (what: NonNullable<typeof sign>["what"]) => setSign((last) => ({ n: (last?.n ?? 0) + 1, what }));
  const play = () => video.current!.play()?.catch(() => { /* the browser said no: the button stays */ });
  /** The big button flies to its place among the controls. */
  const begin = () => {
    const [a, b, box] = [big.current!.getBoundingClientRect(), small.current!.getBoundingClientRect(), root.current!];
    const shrunk = box.getBoundingClientRect().width / box.offsetWidth || 1;
    setFlight({ x: (b.x + b.width / 2 - a.x - a.width / 2) / shrunk, y: (b.y + b.height / 2 - a.y - a.height / 2) / shrunk, scale: b.width / a.width || 0.6 });
    root.current!.focus({ preventScroll: true });
    wake();
    play();
  };
  const toggle = (show = false) => {
    if (stage !== "on") return stage !== "failed" && begin();
    const el = video.current!;
    if (show) flash(el.paused ? "play" : "pause");
    if (el.paused) play();
    else el.pause();
    wake();
  };
  const seek = (to: number) => {
    const el = video.current!;
    const end = el.duration || 0;
    el.currentTime = clamp(to, 0, end);
    setTime(el.currentTime);
    progress.set(end ? el.currentTime / end : 0);
  };
  const skip = (by: number) => {
    if (!started) return;
    seek(video.current!.currentTime + by);
    flash(by < 0 ? "back" : "forward");
    wake();
  };
  const loudness = (to: number, mute = to === 0) => {
    const el = video.current!;
    el.volume = clamp(to, 0, 1);
    el.muted = mute;
  };
  const mute = () => loudness(volume || 0.5, !quiet);
  const nextSpeed = () => { video.current!.playbackRate = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; };
  const fullScreen = () => {
    const el = video.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.fullscreenEnabled) root.current!.requestFullscreen().catch(() => {});
    else el.webkitEnterFullscreen?.(); // iPhones only do this for the video itself
  };
  const float = () => {
    if (document.pictureInPictureElement) document.exitPictureInPicture();
    else video.current!.requestPictureInPicture().catch(() => {});
  };

  // what loaded, or failed, before React was there
  useEffect(() => {
    const el = video.current!;
    if (el.error) el.dispatchEvent(new Event("error"));
    else if (el.readyState >= 1) el.dispatchEvent(new Event("loadedmetadata"));
    if (el.readyState >= 2) el.dispatchEvent(new Event("loadeddata"));
  }, [src]);
  useEffect(() => {
    const change = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  useEffect(() => {
    const track = captionTrack.current?.track;
    if (!track) return;
    track.mode = "hidden"; // read, but drawn here instead of by the browser
    const change = () => setCue(Array.from(track.activeCues ?? [], (c) => (c as VTTCue).text.replace(/<[^>]+>/g, "")).join("\n"));
    track.addEventListener("cuechange", change);
    return () => track.removeEventListener("cuechange", change);
  }, [captions]);
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const el = video.current;
      if (el?.duration) progress.set(el.currentTime / el.duration);
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [playing, progress]);

  /** Paints the picture very small behind the player, where it is blurred into light. */
  const shine = (share = 1) => {
    const [canvas, el] = [light.current, video.current];
    if (!canvas || !el || el.readyState < 2) return;
    const pen = canvas.getContext("2d")!;
    pen.globalAlpha = share;
    pen.drawImage(el, 0, 0, canvas.width, canvas.height);
  };
  useEffect(() => {
    if (!playing || !ambient || reduce) return;
    const timer = setInterval(() => shine(0.12), 80); // a bit at a time, so that a cut in the video is a fade in the light
    return () => clearInterval(timer);
  }, [playing, ambient, reduce]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || stage === "failed") return;
    const on = e.target as HTMLElement;
    const slides = on.tagName === "INPUT"; // the volume slider has its own arrows
    const line = on.getAttribute("role") === "slider";
    const keys: Record<string, (() => void) | false> = {
      " ": on.tagName !== "BUTTON" && (() => toggle(true)),
      k: () => toggle(true),
      ArrowLeft: !slides && (() => skip(-5)),
      ArrowRight: !slides && (() => skip(5)),
      j: () => skip(-10),
      l: () => skip(10),
      Home: line && (() => seek(0)),
      End: line && (() => seek(duration)),
      m: mute,
      c: Boolean(captions) && (() => setReading(!reading)),
      f: fullScreen,
    };
    const does = keys[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    wake();
    if (!does) return;
    e.preventDefault();
    does();
  };
  const onPicture = (e: PointerEvent) => {
    if (e.button || !started) return;
    if (e.pointerType !== "touch") return toggle(true);
    const box = e.currentTarget.getBoundingClientRect();
    const share = (e.clientX - box.left) / box.width;
    const twice = e.timeStamp - lastTap.current < 320;
    lastTap.current = e.timeStamp;
    if (twice && share < 0.35) skip(-10);
    else if (twice && share > 0.65) skip(10);
    else if (awake && playing) setAwake(false);
    else wake();
  };

  const button = "relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-full outline-none transition-[background-color,scale] hover:bg-[color-mix(in_oklab,var(--ink)_14%,transparent)] focus-visible:ring-2 focus-visible:ring-(--ink) active:scale-90 motion-reduce:transition-none [&_svg]:size-5";
  const gooey = variant === "gooey";
  const VolumeIcon = quiet ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const playSlot = (
    <button ref={small} type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => toggle()} className={cn(button, gooey && "text-(--accent-ink) hover:bg-transparent")}>
      <PlayPause playing={playing} reduce={reduce} />
    </button>
  );
  const slots: Slot[] = [
    {
      key: "volume",
      width: loud ? 132 : 40,
      className: variant === "glass" || gooey ? "hidden @sm:block" : undefined, // the timeline shares their only row
      node: (
        <div className="flex items-center overflow-hidden rounded-full" onPointerEnter={(e) => e.pointerType !== "touch" && setLoud(true)} onPointerLeave={() => setLoud(false)} onFocus={(e) => e.target.matches(":focus-visible") && setLoud(true)} onBlur={() => setLoud(false)}>
          <button type="button" aria-label={quiet ? "Unmute" : "Mute"} onClick={mute} className={button}><VolumeIcon aria-hidden /></button>
          <input
            type="range"
            aria-label="Volume"
            min={0}
            max={1}
            step={0.05}
            value={quiet ? 0 : volume}
            onChange={(e) => loudness(Number(e.target.value))}
            style={{ background: `linear-gradient(to right, var(--accent) ${quiet ? 0 : volume * 100}%, color-mix(in oklab, var(--ink) 26%, transparent) 0)` }}
            className="h-1 w-[78px] shrink-0 cursor-pointer appearance-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-(--ink) [&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-(--accent) [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-(--accent)"
          />
        </div>
      ),
    },
    {
      key: "speed",
      width: 40,
      className: "hidden @md:block",
      node: (
        <button type="button" aria-label={`Speed ${speed}×`} onClick={nextSpeed} className={cn(button, "overflow-hidden text-xs font-semibold tabular-nums")}>
          <AnimatePresence initial={false}>
            <motion.span key={speed} initial={reduce ? false : { y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { y: -16, opacity: 0 }} transition={spring} className="col-start-1 row-start-1">{speed}×</motion.span>
          </AnimatePresence>
        </button>
      ),
    },
    ...(captions ? [{ key: "captions", width: 40, node: <button type="button" aria-label="Captions" aria-pressed={reading} onClick={() => setReading(!reading)} className={cn(button, !reading && "opacity-60")}>{reading ? <Captions aria-hidden /> : <CaptionsOff aria-hidden />}</button> }] : []),
    ...(canFloat ? [{ key: "float", width: 40, className: "hidden @lg:block", node: <button type="button" aria-label="Picture in picture" onClick={float} className={button}><PictureInPicture2 aria-hidden /></button> }] : []),
    { key: "full", width: 40, node: <button type="button" aria-label={full ? "Leave full screen" : "Full screen"} onClick={fullScreen} className={button}>{full ? <Minimize aria-hidden /> : <Maximize aria-hidden />}</button> },
  ];
  const timeline = <Timeline progress={progress} time={time} duration={duration} buffered={buffered} chapters={chapters} src={previewSrc ?? src} reduce={reduce} seek={seek} hold={(on) => { setHeld(on); wake(); }} />;
  const times = <span className="shrink-0 text-xs font-medium tabular-nums">{clock(time)}<span className="opacity-60"> / {clock(duration)}</span></span>;

  const how = reduce ? { duration: 0 } : spring;
  // Drops start as one, and part when the controls come up. Their backs lie under the controls, so only those are melted.
  const drops = (back: boolean) => {
    const drop = (key: string, width: number | null, node: ReactNode, i: number, extra?: string) => (
      <motion.div
        key={key}
        initial={false}
        animate={{ marginLeft: i ? (shown || reduce ? 10 : -34) : 0, ...(width && { width }) }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 22 }}
        className={cn("h-10 rounded-full", !width && "flex min-w-0 flex-1 items-center gap-3 px-4", back && (i ? "bg-neutral-950" : "bg-(--accent)"), extra)}
      >
        {back ? null : node}
      </motion.div>
    );
    return (
      <div key={String(back)} aria-hidden={back || undefined} style={back && !reduce ? { filter: `url(#${goo})` } : undefined} className={cn("flex items-center", back ? "absolute inset-0" : "relative")}>
        {drop("play", 40, playSlot, 0)}
        {drop("line", null, <>{timeline}<span className="hidden @lg:block">{times}</span></>, 1)}
        {slots.map((slot, i) => drop(slot.key, slot.width, slot.node, i + 2, slot.className))}
      </div>
    );
  };
  const row = (list: Slot[]) => list.map((slot) => (
    <motion.div key={slot.key} initial={false} animate={{ width: slot.width }} transition={how} className={cn("shrink-0", slot.className)}>{slot.node}</motion.div>
  ));
  const [sound, ...others] = slots;
  const controls = {
    glass: <div className="flex items-center gap-1 rounded-2xl border border-white/15 bg-black/45 p-1.5 pr-2 shadow-lg shadow-black/30 backdrop-blur-xl backdrop-saturate-150">{playSlot}<span className="mr-2 hidden @lg:block">{times}</span><div className="mx-1.5 flex min-w-0 flex-1">{timeline}</div>{row(slots)}</div>,
    gooey: <div className="relative"><Goo id={goo} blur={6} />{drops(true)}{drops(false)}</div>,
    minimal: <>{timeline}<div className="flex items-center">{playSlot}{row([sound])}<span className="ml-2">{times}</span><span className="flex-1" />{row(others)}</div></>,
    panel: <><div className="flex px-1.5">{timeline}</div><div className="flex items-center">{playSlot}{row([sound])}<span className="mx-2">{times}</span><p className="min-w-0 flex-1 truncate text-sm font-medium"><span className="hidden @md:inline">{title}{chapter && <span className="font-normal text-muted-foreground"> · {chapter}</span>}</span></p>{row(others)}</div></>,
  }[variant];

  const Sign = sign?.what === "back" ? Rewind : FastForward;
  const aside = sign?.what === "back" || sign?.what === "forward";
  return (
    <div
      ref={root}
      data-player
      role="group"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onPointerMove={(e) => e.pointerType !== "touch" && started && wake()}
      onPointerLeave={(e) => e.pointerType !== "touch" && setAwake(false)}
      onFocus={(e) => e.target !== e.currentTarget && wake()}
      style={{ "--accent": color ?? (panel ? "var(--foreground)" : "#fff"), "--accent-ink": color ? inkOn(color) : panel ? "var(--background)" : "#0a0a0a", "--ink": panel ? "var(--foreground)" : "#fff", borderRadius: full ? 0 : radius } as CSSProperties}
      className={cn("group/player @container relative isolate w-full outline-none", full && "flex flex-col bg-black", panel && "text-card-foreground ring-1 ring-border", className)}
    >
      {ambient && !full && <canvas ref={light} aria-hidden width={32} height={18} className={cn("pointer-events-none absolute inset-x-[-4%] top-[-5%] -z-10 h-[110%] w-[108%] rounded-[inherit] blur-2xl transition-opacity duration-1000 motion-reduce:transition-none", started ? "opacity-75" : "opacity-35")} />}
      <div style={full ? undefined : { aspectRatio: ratio }} className={cn("relative isolate overflow-hidden rounded-[inherit] bg-black text-white [transform:translateZ(0)]", panel && "rounded-b-none", full && "min-h-0 flex-1", started && !shown && "cursor-none")}>
        <motion.div initial={false} animate={{ scale: stage === "new" && !reduce ? 1.05 : 1 }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} className="absolute inset-0 overflow-hidden rounded-[inherit]" onPointerUp={onPicture} onDoubleClick={() => started && fullScreen()}>
          <video
            ref={video}
            src={src}
            poster={poster}
            playsInline
            preload="metadata"
            className="size-full rounded-[inherit] object-contain"
            onLoadedMetadata={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
            onLoadedData={() => shine()}
            onDurationChange={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
            onProgress={(e) => { const { buffered: b, duration: d } = e.currentTarget; if (b.length && d) setBuffered(b.end(b.length - 1) / d); }}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onSeeked={() => shine()}
            onPlay={() => { setPlaying(true); setStage("on"); }}
            onPause={() => setPlaying(false)}
            onEnded={() => { setPlaying(false); setStage("ended"); }}
            onWaiting={() => setWaiting(true)}
            onPlaying={() => setWaiting(false)}
            onCanPlay={() => setWaiting(false)}
            onVolumeChange={(e) => { setVolume(e.currentTarget.volume); setMuted(e.currentTarget.muted); }}
            onRateChange={(e) => setSpeed(e.currentTarget.playbackRate)}
            onError={() => { setPlaying(false); setStage("failed"); }}
          >
            {captions && <track ref={captionTrack} kind="captions" src={captions} label="Captions" />}
          </video>
        </motion.div>
        <div aria-hidden className={cn("pointer-events-none absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-black/40 transition-opacity duration-300 motion-reduce:transition-none", (panel && started) || (started && !shown) ? "opacity-0" : "opacity-100")} />

        {!(panel && started) && (
          <motion.div initial={false} animate={{ opacity: started && !shown ? 0 : 1, y: started && !shown && !reduce ? -8 : 0 }} transition={how} className="pointer-events-none absolute inset-x-0 top-0 p-4 text-sm">
            <p className="truncate font-medium">{title}</p>
            <p className={cn("truncate text-xs text-white/70", started && "hidden @sm:block")}>{stage === "new" ? duration > 0 && clock(duration) : started && chapter}</p>
          </motion.div>
        )}
        {stage === "failed" && <p role="alert" className="absolute inset-0 grid place-items-center bg-black/60 p-6 text-center text-sm">This video can&apos;t be played.</p>}

        {sign && (
          <motion.span key={sign.n} aria-hidden initial={{ opacity: 0.95, scale: reduce ? 1 : 0.7, x: aside && !reduce ? (sign.what === "back" ? 14 : -14) : 0 }} animate={{ opacity: 0, scale: reduce ? 1 : 1.25, x: 0 }} transition={{ duration: 0.6, ease: "easeOut" }} className={cn("pointer-events-none absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-black/55", sign.what === "back" && "ml-[12%]", sign.what === "forward" && "mr-[12%]")}>
            {aside ? <Sign className="size-7 fill-current" /> : <PlayPause playing={sign.what === "pause"} reduce className="size-7" />}
          </motion.span>
        )}
        <AnimatePresence>
          {waiting && started && (
            <motion.span key="wait" role="status" aria-label="Loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.25 }} className="pointer-events-none absolute inset-0 grid place-items-center">
              <span className="size-12 animate-spin rounded-full border-[3px] border-white/25 border-t-(--accent) motion-reduce:animate-none" />
            </motion.span>
          )}
        </AnimatePresence>
        <AnimatePresence initial={false}>
          {(stage === "new" || stage === "ended") && (
            <motion.div key="big" initial={reduce ? { opacity: 0 } : { ...flight, opacity: 0 }} animate={{ x: 0, y: 0, scale: 1, opacity: 1 }} exit={reduce ? { opacity: 0 } : { ...flight, opacity: 0, transition: { ...flying, opacity: { delay: 0.3, duration: 0.15 } } }} transition={reduce ? { duration: 0 } : flying} className="pointer-events-none absolute inset-0 grid place-items-center">
              <motion.button ref={big} type="button" aria-label={stage === "ended" ? "Play again" : "Play"} onClick={begin} whileHover={reduce ? undefined : { scale: 1.1 }} whileTap={reduce ? undefined : { scale: 0.92 }} transition={spring} className="group pointer-events-auto relative grid size-14 cursor-pointer @md:size-[4.5rem] place-items-center rounded-full bg-(--accent) text-(--accent-ink) shadow-xl shadow-black/40 outline-none focus-visible:ring-4 focus-visible:ring-white/70">
                <span aria-hidden className="absolute inset-0 -z-10 animate-ping rounded-full bg-(--accent) opacity-30 [animation-duration:2.4s] motion-reduce:hidden" />
                {stage === "ended" ? (
                  <RotateCcw aria-hidden strokeWidth={2.4} className="size-7 transition-transform duration-500 group-hover:-rotate-180 motion-reduce:transition-none" />
                ) : (
                  <PlayPause playing={false} reduce={reduce} className="size-8" />
                )}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div aria-live="off" initial={false} animate={{ y: shown && !panel ? (variant === "minimal" ? -76 : -64) : 0 }} transition={how} className="pointer-events-none absolute inset-x-2 bottom-4 text-center @md:inset-x-6 transition-opacity duration-200 group-has-data-pointed/player:opacity-0 motion-reduce:transition-none">
          <AnimatePresence mode="popLayout">
            {reading && cue && started && (
              <motion.span key={cue} initial={reduce ? false : { opacity: 0, y: 10, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }} transition={how} className="inline-block rounded-lg bg-black/70 px-2 py-1 text-xs text-balance whitespace-pre-line @md:px-3 @md:py-1.5 @md:text-sm @2xl:text-base">{cue}</motion.span>
            )}
          </AnimatePresence>
        </motion.div>
        {variant === "minimal" && <motion.span aria-hidden style={{ "--p": progress } as object} className={cn("absolute inset-x-0 bottom-0 h-[3px] origin-left [transform:scaleX(var(--p))] bg-(--accent) transition-opacity motion-reduce:transition-none", started && !shown ? "opacity-100" : "opacity-0")} />}
      </div>
      <motion.div
        inert={!started && !panel}
        initial={false}
        animate={{ opacity: shown || panel ? 1 : 0, y: shown || panel || reduce ? 0 : 14 }}
        transition={how}
        className={cn(panel ? "rounded-b-[inherit] bg-card/90 p-2" : "absolute inset-x-3 bottom-3 text-white", variant === "minimal" && "bottom-1.5", !shown && !panel && "pointer-events-none")}
      >
        {controls}
      </motion.div>
    </div>
  );
}
