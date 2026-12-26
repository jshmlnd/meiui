"use client";

import { ArrowUp, LoaderCircle, Mic, X } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, bouncy, card, focusRing, glass, iconButton, spring, still } from "@/registry/mei/app-look/app-look";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a button that stretches into a row of bars.
 * line: one line that swings like a string.
 * gooey: drops that leave the button with your voice.
 * rings: rings that spread around the button.
 * glass: a see-through bar.
 */
export type VoiceInputVariant = "default" | "line" | "gooey" | "rings" | "glass";

export type VoiceInputProps = {
  /** Gets the recording, and how many seconds it is. Return a promise to show that it is being worked on, such as while a server turns it into text. */
  onRecord: (audio: Blob, seconds: number) => unknown;
  onStart?: () => void;
  /** The recording was thrown away. */
  onCancel?: () => void;
  /** The microphone could not be used, or the promise failed. */
  onError?: (message: string) => void;
  /** Stops by itself after this many seconds. */
  maxSeconds?: number;
  /** Your own loudness, 0 to 1, instead of the microphone's. Nothing is recorded then, and onRecord gets an empty Blob. */
  level?: () => number;
  /** What the button does, read by screen readers. */
  label?: string;
  disabled?: boolean;
  /** How big the button and the bar are. */
  size?: Size;
  variant?: VoiceInputVariant;
  /** Any CSS color for the button and what moves with your voice. */
  color?: string;
  className?: string;
};

const BARS = 28;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** The last moments as bars, the newest on the right. */
function Bars({ loud }: { loud: MotionValue<number> }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const past: number[] = Array(BARS).fill(0);
    const timer = setInterval(() => {
      past.push(loud.get());
      past.shift();
      [...box.current!.children].forEach((bar, i) => ((bar as HTMLElement).style.scale = `1 ${0.1 + past[i] * 0.9}`));
    }, 70);
    return () => clearInterval(timer);
  }, [loud]);
  return <span ref={box} className="flex h-7 w-full items-center justify-between">{Array.from({ length: BARS }, (_, i) => <span key={i} className="h-full w-0.75 rounded-full bg-(--tint,var(--foreground)) transition-[scale] duration-75" style={{ scale: "1 0.1", opacity: 0.35 + (i / BARS) * 0.65 }} />)}</span>;
}

function Line({ loud, still: quiet }: { loud: MotionValue<number>; still: boolean }) {
  const paths = useRef<SVGSVGElement>(null);
  useEffect(() => {
    let frame = 0;
    const draw = (now: number) => {
      const at = quiet ? 0 : now / 260;
      [...paths.current!.children].forEach((path, k) => {
        const points = Array.from({ length: 41 }, (_, i) => {
          const x = i / 40;
          return `${(x * 200).toFixed(1)} ${(20 + Math.sin(x * 14 + at * (1 + k * 0.4) + k * 1.7) * Math.sin(x * Math.PI) * (1 + loud.get() * 17) * (1 - k * 0.3)).toFixed(2)}`;
        });
        path.setAttribute("d", `M${points.join("L")}`);
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [loud, quiet]);
  return <svg ref={paths} viewBox="0 0 200 40" preserveAspectRatio="none" fill="none" className="h-9 w-full stroke-(--tint,var(--foreground))">{[1, 0.5, 0.25].map((opacity) => <path key={opacity} d="M0 20H200" vectorEffect="non-scaling-stroke" strokeWidth="2" strokeLinejoin="round" opacity={opacity} />)}</svg>;
}

function Drop({ loud, i }: { loud: MotionValue<number>; i: number }) {
  const soft = useSpring(loud, { stiffness: 220 - i * 35, damping: 14 });
  const angle = (i / 6) * Math.PI * 2;
  const x = useTransform(soft, (now) => Math.cos(angle) * (4 + now * 26));
  const y = useTransform(soft, (now) => Math.sin(angle) * (4 + now * 26));
  return <motion.span style={{ x, y }} className="absolute inset-0 m-auto size-6 rounded-full bg-(--tint,var(--foreground))" />;
}

function Ring({ loud, i }: { loud: MotionValue<number>; i: number }) {
  const soft = useSpring(loud, { stiffness: 260 - i * 70, damping: 20 });
  const scale = useTransform(soft, (now) => 1 + now * (0.45 + i * 0.4));
  return <motion.span style={{ scale }} className={cn("absolute inset-0 rounded-full bg-(--tint,var(--foreground))", ["opacity-30", "opacity-18", "opacity-10"][i])} />;
}

/** A button that records what you say, and shows that it hears you. */
export function VoiceInput({ onRecord, onStart, onCancel, onError, maxSeconds = 120, level, label = "Record a message", disabled = false, variant = "default", size, color, className }: VoiceInputProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [state, setState] = useState<"idle" | "asking" | "on" | "busy">("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const raw = useMotionValue(0);
  const loud = useSpring(raw, { stiffness: 420, damping: 30 });
  const stop = useRef<(keep: boolean) => void>(undefined);
  const alive = useRef(true);
  const latest = useRef({ onRecord, onCancel, onError, level });
  useEffect(() => {
    latest.current = { onRecord, onCancel, onError, level };
  });
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stop.current?.(false);
    };
  }, []);

  const fail = (message: string) => {
    if (!alive.current) return;
    setError(message);
    setState("idle");
    latest.current.onError?.(message);
  };
  const deliver = async (audio: Blob, length: number) => {
    setState("busy");
    try {
      await latest.current.onRecord(audio, length);
      if (alive.current) setState("idle");
    } catch (reason) {
      fail(reason instanceof Error && reason.message ? reason.message : "That did not work. Try again.");
    }
  };

  const start = async () => {
    setError("");
    setSeconds(0);
    let read = level && (() => latest.current.level?.() ?? 0);
    let stream: MediaStream | undefined;
    let audio: AudioContext | undefined;
    let recorder: MediaRecorder | undefined;
    const pieces: Blob[] = [];
    if (!read) {
      setState("asking");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!alive.current) return stream.getTracks().forEach((track) => track.stop());
        audio = new AudioContext();
        const ear = audio.createAnalyser();
        ear.fftSize = 512;
        audio.createMediaStreamSource(stream).connect(ear);
        const wave = new Uint8Array(ear.fftSize);
        read = () => {
          ear.getByteTimeDomainData(wave);
          return Math.min(1, Math.sqrt(wave.reduce((sum, now) => sum + (now - 128) ** 2, 0) / wave.length) / 28);
        };
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => pieces.push(e.data);
        recorder.start();
      } catch (reason) {
        stream?.getTracks().forEach((track) => track.stop());
        audio?.close();
        const name = reason instanceof Error ? reason.name : "";
        return fail(name === "NotAllowedError" ? "The microphone is blocked. Allow it in your browser." : name === "NotFoundError" ? "No microphone was found." : "The microphone could not be used.");
      }
    }
    const began = Date.now();
    const length = () => (Date.now() - began) / 1000;
    const timer = setInterval(() => {
      raw.set(read!());
      setSeconds(Math.floor(length()));
      if (length() >= maxSeconds) stop.current?.(true);
    }, 60);
    stop.current = (keep) => {
      stop.current = undefined;
      const took = length();
      clearInterval(timer);
      raw.set(0);
      const close = () => {
        stream?.getTracks().forEach((track) => track.stop());
        audio?.close();
        if (keep && alive.current) deliver(new Blob(pieces, { type: recorder?.mimeType ?? "audio/webm" }), took);
      };
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = close;
        recorder.stop();
      } else close();
      if (keep || !alive.current) return;
      setState("idle");
      latest.current.onCancel?.();
    };
    setState("on");
    onStart?.();
  };

  const on = state === "on";
  const round = variant === "gooey" || variant === "rings";
  const move = reduce ? still : spring;
  const working = state === "busy" || state === "asking";
  const main = (
    <button type="button" aria-label={on ? "Send recording" : label} aria-busy={working || undefined} disabled={disabled || working} onClick={() => (on ? stop.current?.(true) : start())} className={cn("relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-full transition-colors disabled:cursor-not-allowed [&_svg]:size-4.5", accent, disabled && "opacity-50", variant === "gooey" && !reduce && on && "bg-transparent", focusRing)}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span key={working ? "busy" : String(on)} initial={reduce ? false : { scale: 0.3, opacity: 0, rotate: on ? 90 : -90 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0.3, opacity: 0, transition: { duration: reduce ? 0 : 0.1 } }} transition={move} className="flex">{working ? <LoaderCircle className="animate-spin" /> : on ? <ArrowUp /> : <Mic />}</motion.span>
      </AnimatePresence>
    </button>
  );
  const cancel = <button type="button" aria-label="Throw away" onClick={() => stop.current?.(false)} className={cn(iconButton, "size-8 rounded-full")}><X /></button>;
  const time = <span role="timer" aria-label="Length" className="w-9 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{clock(seconds)}</span>;
  return (
    <div role="group" aria-label="Voice" onKeyDown={(e) => { if (on && e.key === "Escape") { e.stopPropagation(); stop.current?.(false); } }} style={{ ...tint(color), ...sized(size) }} className={cn("flex w-fit max-w-full flex-col items-center gap-2 text-sm", className)}>
      {round ? (
        <div className="flex items-center gap-3">
          <motion.span initial={false} animate={{ opacity: on ? 1 : 0, x: on ? 0 : 24 }} transition={move} inert={!on} className={cn("flex", !on && "invisible")}>{cancel}</motion.span>
          <span className={cn("relative grid place-items-center", variant === "gooey" ? "size-20" : "size-16")}>
            {variant === "gooey" && !reduce && (
              <span aria-hidden className={cn("absolute inset-0 transition-opacity", !on && "opacity-0")} style={{ filter: `url(#${id})` }}>
                <Goo id={id} blur={5} />
                <span className="absolute inset-0 m-auto size-10 rounded-full bg-(--tint,var(--foreground))" />
                {[0, 1, 2, 3, 4, 5].map((i) => <Drop key={i} loud={loud} i={i} />)}
              </span>
            )}
            <span className="relative grid">
              {(variant === "rings" || reduce) && on && <span aria-hidden className="absolute inset-0">{[2, 1, 0].map((i) => <Ring key={i} loud={loud} i={i} />)}</span>}
              {main}
            </span>
          </span>
          <motion.span initial={false} animate={{ opacity: on ? 1 : 0, x: on ? 0 : -24 }} transition={move} className={cn("flex", !on && "invisible")}>{time}</motion.span>
        </div>
      ) : (
        <motion.div initial={false} animate={{ paddingInline: on ? 6 : 0 }} transition={reduce ? still : bouncy} className={cn("flex h-13 max-w-full items-center rounded-full border border-transparent transition-colors", on && (variant === "glass" ? glass : cn(card, "shadow-lg")))}>
          <motion.div initial={false} animate={{ width: on ? "auto" : 0, opacity: on ? 1 : 0 }} transition={reduce ? still : { ...spring, damping: 26 }} inert={!on} className="min-w-0 overflow-hidden">
            <div className="flex w-64 max-w-[60vw] items-center gap-2 pr-2.5">
              {cancel}
              <span aria-hidden className="min-w-0 flex-1">{on && (variant === "line" ? <Line loud={loud} still={reduce} /> : <Bars loud={loud} />)}</span>
              {time}
            </div>
          </motion.div>
          {main}
        </motion.div>
      )}
      <span role="status" className="sr-only">{on ? "Recording" : state === "busy" ? "Working" : ""}</span>
      {error && <p role="alert" className="max-w-64 text-center text-xs text-destructive">{error}</p>}
    </div>
  );
}
