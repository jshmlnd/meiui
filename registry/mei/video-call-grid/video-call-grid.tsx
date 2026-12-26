"use client";

import { Hand, Mic, MicOff, PhoneOff, Pin, PinOff, Video, VideoOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Avatar, colorOf } from "@/registry/mei/avatar/avatar";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: everyone the same size.
 * speaker: whoever speaks is large, with the others beside.
 * floating: you float in a corner, to drag around.
 * gooey: buttons that swim apart and melt together.
 * glass: names and buttons on frosted glass.
 */
export type VideoCallGridVariant = "default" | "speaker" | "floating" | "gooey" | "glass";
export type CallPerson = {
  id: string;
  name: string;
  /** Their video, such as <video autoPlay />. Without one, their initials show. */
  video?: React.ReactNode;
  muted?: boolean;
  speaking?: boolean;
  /** They raised their hand. */
  hand?: boolean;
};

export type VideoCallGridProps = {
  people: CallPerson[];
  /** Your own id. */
  me?: string;
  /** Turns your microphone on or off. */
  onMutedChange?: (muted: boolean) => void;
  /** Whether your camera is on. */
  camera?: boolean;
  /** Turns your camera on or off. */
  onCameraChange?: (on: boolean) => void;
  /** Raises your hand or takes it down. */
  onHandChange?: (up: boolean) => void;
  /** Leaves the call. */
  onLeave?: () => void;
  /** More buttons between the others. */
  controls?: React.ReactNode;
  /** What it is, read by screen readers. */
  label?: string;
  /** How big the names and buttons are. */
  size?: Size;
  variant?: VideoCallGridVariant;
  /** Any CSS color for the ring around whoever speaks, and for buttons that are on. */
  color?: string;
  className?: string;
};

/** How many columns show some people the largest, in a place of some shape (width divided by height). */
export function columnsFor(count: number, shape = 16 / 10) {
  let best = 1;
  let largest = 0;
  for (let columns = 1; columns <= count; columns++) {
    const [width, height] = [shape / columns, 1 / Math.ceil(count / columns)];
    // tiles crop to 16:10, so what counts is the picture that fits
    const area = Math.min(width, height * 1.6) ** 2;
    // side by side, when both are as large
    if (area > largest - 1e-9) [best, largest] = [columns, area];
  }
  return best;
}

/** Everyone in a call. The tiles find new places when somebody comes, goes or speaks. */
export function VideoCallGrid({ people, me, onMutedChange, camera = true, onCameraChange, onHandChange, onLeave, controls, label = "Video call", variant = "default", size, color, className }: VideoCallGridProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [heard, setHeard] = useState(people.find((person) => person.speaking && person.id !== me)?.id);
  const speaking = people.find((person) => person.speaking && person.id !== me)?.id;
  // whoever spoke last stays large while nobody speaks
  if (speaking && speaking !== heard) setHeard(speaking);
  const mine = people.find((person) => person.id === me);
  const gooey = variant === "gooey" && !reduce;
  const glassy = variant === "glass";
  const floats = variant === "floating" && mine && people.length > 1;
  const pin = people.some((person) => person.id === pinned) ? pinned : null;
  const star = pin ?? (variant === "speaker" ? (people.some((person) => person.id === heard) ? heard : (people.find((person) => person.id !== me) ?? people[0])?.id) : null);
  const tiles = people.filter((person) => !(floats && person.id === me && star !== me));
  const large = people.length > 1 ? tiles.find((person) => person.id === star) : undefined;
  const small = tiles.filter((person) => person !== large);
  const beside = small.length > 4 ? 2 : 1;
  const move = reduce ? still : { ...spring, stiffness: 260, damping: 28 };
  const columns = columnsFor(large ? 1 : small.length);

  const tile = (person: CallPerson, look?: string, style?: React.CSSProperties) => (
    // borderRadius last: Motion writes it there in the browser, and React compares the order with the server's
    <motion.li key={person.id} layout={!reduce} layoutId={reduce ? undefined : `${id}${person.id}`} initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: reduce ? 1 : 0.7, transition: { duration: reduce ? 0 : 0.18 } }} transition={move} style={{ ...style, borderRadius: 16 }} className={cn("group/tile relative min-h-0 min-w-0 overflow-hidden bg-neutral-800 text-white", look)}>
      <motion.div layout={reduce ? false : "position"} transition={move} style={{ background: `radial-gradient(circle at 50% 35%, color-mix(in oklab, ${colorOf(person.name)} 45%, #17181c), #17181c)` }} className="absolute inset-0 grid place-items-center [&_img]:size-full [&_img]:object-cover [&_video]:size-full [&_video]:object-cover">
        {person.video && !(person.id === me && !camera) ? <div className="absolute inset-0">{person.video}</div> : <Avatar name={person.name} className={large && person !== large ? "-mt-6 size-8 text-xs" : "size-14 text-lg"} />}
      </motion.div>
      <motion.span aria-hidden initial={false} animate={{ opacity: person.speaking && !person.muted ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.2 }} className="absolute inset-0 rounded-[inherit] border-3 border-(--ring-color)" />
      <motion.div layout={reduce ? false : "position"} transition={move} className={cn("absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium", glassy ? "border border-white/20 bg-white/15 backdrop-blur-md" : "bg-black/60")}>
        <span className="truncate">{person.id === me ? "You" : person.name}</span>
        {person.muted ? <MicOff aria-label="Muted" className="size-3 shrink-0 text-red-400" /> : person.speaking && <span role="img" aria-label="Speaking" className="flex h-3 shrink-0 items-center gap-0.5">{[0, 1, 2].map((i) => <motion.span key={i} animate={reduce ? undefined : { height: ["30%", "100%", "45%", "80%", "30%"] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.13 }} className="h-1/2 w-0.75 rounded-full bg-(--ring-color)" />)}</span>}
      </motion.div>
      <AnimatePresence>{person.hand && <motion.span key="hand" role="img" aria-label="Hand raised" initial={reduce ? false : { scale: 0, rotate: -60 }} animate={reduce ? { scale: 1 } : { scale: 1, rotate: [0, 18, -12, 14, 0] }} exit={{ scale: 0 }} transition={reduce ? still : { scale: bouncy, rotate: { duration: 0.9, delay: 0.15 } }} className="absolute top-2 left-2 grid size-8 origin-bottom place-items-center rounded-full bg-amber-400 text-black shadow-lg"><Hand aria-hidden className="size-4.5" /></motion.span>}</AnimatePresence>
      {people.length > 1 && !(floats && person.id === me) && <button type="button" aria-pressed={pin === person.id} aria-label={`${pin === person.id ? "Unpin" : "Pin"} ${person.id === me ? "yourself" : person.name}`} onClick={() => setPinned(pin === person.id ? null : person.id)} className={cn("absolute top-2 right-2 grid size-8 cursor-pointer place-items-center rounded-full bg-black/55 opacity-0 transition-opacity group-focus-within/tile:opacity-100 group-hover/tile:opacity-100 hover:bg-black/75 aria-pressed:opacity-100 pointer-coarse:opacity-100 [&_svg]:size-4", focusRing)}>{pin === person.id ? <PinOff /> : <Pin />}</button>}
    </motion.li>
  );
  const round = (key: string, name: string, on: boolean, icon: React.ReactNode, press: () => void, look?: string) => (
    <button key={key} type="button" aria-label={name} title={name} aria-pressed={key === "leave" ? undefined : on} onClick={press} className={cn("group/round relative grid h-11 cursor-pointer place-items-center text-white transition-transform active:scale-92 [&_svg]:size-5", key === "leave" ? "w-15" : "w-11", "rounded-full", focusRing, "focus-visible:ring-white")}>
      {!gooey && <span aria-hidden className={cn("absolute inset-0 rounded-full transition-colors", look)} />}
      <motion.span key={String(on)} initial={reduce ? false : { scale: 0.6 }} animate={{ scale: 1 }} transition={reduce ? still : bouncy} className="relative flex">{icon}</motion.span>
    </button>
  );
  const off = glassy ? "border border-white/20 bg-white/12 group-hover/round:bg-white/22" : "bg-white/14 group-hover/round:bg-white/24";
  const red = "bg-red-600 group-hover/round:bg-red-500";
  const buttons = [
    onMutedChange && { key: "mic", wide: false, fill: mine?.muted ? "#DC2626" : "#3a3b41", el: round("mic", mine?.muted ? "Turn the microphone on" : "Turn the microphone off", !!mine?.muted, mine?.muted ? <MicOff /> : <Mic />, () => onMutedChange(!mine?.muted), mine?.muted ? red : off) },
    onCameraChange && { key: "camera", wide: false, fill: camera ? "#3a3b41" : "#DC2626", el: round("camera", camera ? "Turn the camera off" : "Turn the camera on", !camera, camera ? <Video /> : <VideoOff />, () => onCameraChange(!camera), camera ? off : red) },
    onHandChange && { key: "hand", wide: false, fill: mine?.hand ? "#D97706" : "#3a3b41", el: round("hand", mine?.hand ? "Take your hand down" : "Raise your hand", !!mine?.hand, <Hand />, () => onHandChange(!mine?.hand), mine?.hand ? "bg-amber-600" : off) },
    onLeave && { key: "leave", wide: true, fill: "#DC2626", el: round("leave", "Leave the call", false, <PhoneOff />, onLeave, red) },
  ].filter((one) => !!one);

  return (
    <section aria-label={label} style={{ ...tint(color), ...sized(size), "--ring-color": "var(--tint, #34D399)" } as React.CSSProperties} className={cn("@container relative flex h-104 w-full min-w-0 flex-col gap-2.5 overflow-hidden rounded-3xl bg-[#0E0F12] p-2.5 text-sm text-white", className)}>
      <div ref={stage} className="relative min-h-0 flex-1">
        <ul aria-label="People in the call" className={cn("flex size-full gap-2.5", !large ? "flex-wrap content-stretch justify-center" : small.length > 0 && "grid grid-cols-[repeat(var(--few),minmax(0,1fr))] grid-rows-[minmax(0,1fr)_28%] @lg:grid-cols-[minmax(50%,1fr)_repeat(var(--beside),minmax(0,calc(var(--spacing)*44)))] @lg:grid-rows-[repeat(var(--rows),minmax(0,1fr))]")} style={large && { "--few": Math.min(4, small.length), "--beside": beside, "--rows": Math.max(2, Math.ceil(small.length / beside)) } as React.CSSProperties}>
          <AnimatePresence initial={false} mode="popLayout">
            {large && tile(large, small.length ? "col-span-full @lg:col-span-1 @lg:row-span-full" : "flex-1")}
            {small.map((person) => tile(person, large ? "@max-lg:nth-[n+6]:hidden" : "", large ? undefined : { width: `calc((100% - ${columns - 1} * var(--spacing) * 2.5) / ${columns})`, height: `calc((100% - ${Math.ceil(small.length / columns) - 1} * var(--spacing) * 2.5) / ${Math.ceil(small.length / columns)})` }))}
          </AnimatePresence>
        </ul>
        {floats && star !== me && (
          <motion.ul aria-label="You" drag dragConstraints={stage} dragElastic={0.15} dragMomentum={!reduce} whileDrag={reduce ? undefined : { scale: 1.05 }} className="absolute right-3 bottom-3 z-10 h-24 w-36 cursor-grab touch-none shadow-2xl shadow-black/60 active:cursor-grabbing [&>li]:size-full [&>li]:ring-2 [&>li]:ring-white/25">{tile(mine)}</motion.ul>
        )}
      </div>
      {(buttons.length > 0 || controls) && (
        <div role="group" aria-label="Controls" className="relative flex shrink-0 items-center justify-center gap-2.5 py-1">
          {gooey && (
            <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center" style={{ filter: `url(#${id})` }}>
              <Goo id={id} blur={5} />
              {buttons.map(({ key, wide, fill }, i) => <motion.span key={key} initial={{ x: (buttons.length / 2 - i - 0.5) * 54, scale: 0.7 }} animate={{ x: 0, scale: 1, backgroundColor: fill }} transition={{ type: "spring", stiffness: 150, damping: 14, delay: 0.1 + i * 0.05, backgroundColor: { duration: 0.2 } }} className={cn("h-11 rounded-full", wide ? "w-15" : "w-11", i > 0 && "ml-2.5")} />)}
            </span>
          )}
          {buttons.slice(0, -1).map(({ el }) => el)}
          {!gooey && controls}
          {buttons.at(-1)?.el}
          {gooey && controls}
        </div>
      )}
    </section>
  );
}
