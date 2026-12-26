"use client";

import { Check, ChevronDown, CircleCheck, CircleX, TriangleAlert, Wrench } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { boxOf, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";
import { land, place } from "./land";

/**
 * default: a bar for every day of each service.
 * list: only how each service is now.
 * map: the services on a map of the world.
 * gooey: days that melt into each other.
 * glass: see-through cards.
 */
export type IncidentStatusPageVariant = "default" | "list" | "map" | "gooey" | "glass";
export type ServiceStatus = "up" | "slow" | "down" | "repair";
export type Service = {
  id: string;
  name: string;
  description?: string;
  /** How it is now. */
  status: ServiceStatus;
  /** How each of the last days was, the oldest first. null is a day without data. */
  days?: (ServiceStatus | null)[];
  /** Where it stands, as latitude and longitude, for the look map. */
  at?: [number, number];
};
export type Incident = {
  id: string;
  title: string;
  /** Whether it is over. */
  solved?: boolean;
  /** How bad it was. */
  status?: Exclude<ServiceStatus, "up">;
  /** What happened, the newest first. */
  updates: { when: string; title: string; text?: React.ReactNode }[];
};

export type IncidentStatusPageProps = {
  services: Service[];
  incidents?: Incident[];
  title?: string;
  /** When it was last looked at, in your own words. */
  checked?: React.ReactNode;
  /** How big the bars and letters are. */
  size?: Size;
  variant?: IncidentStatusPageVariant;
  /** Any CSS color for what works. The other colors keep their meaning. */
  color?: string;
  className?: string;
};

const looks: Record<ServiceStatus, { word: string; color: string; ink: string; icon: React.ReactNode; bad: number }> = {
  up: { word: "Works", color: "var(--tint, #10B981)", ink: "text-(--tint,#059669) dark:text-(--tint,#34D399)", icon: <CircleCheck />, bad: 0 },
  repair: { word: "Being repaired", color: "#3B82F6", ink: "text-blue-600 dark:text-blue-400", icon: <Wrench />, bad: 1 },
  slow: { word: "Slow", color: "#F59E0B", ink: "text-amber-700 dark:text-amber-400", icon: <TriangleAlert />, bad: 2 },
  down: { word: "Down", color: "#EF4444", ink: "text-red-600 dark:text-red-400", icon: <CircleX />, bad: 3 },
};
/** The share of days without trouble in percent, or null without any data. A slow day counts half, and planned repairs don't count against it. */
export function uptimeOf(days: (ServiceStatus | null)[]) {
  const known = days.filter((day) => day !== null);
  if (!known.length) return null;
  return (known.reduce((sum, day) => sum + (day === "down" ? 0 : day === "slow" ? 0.5 : 1), 0) / known.length) * 100;
}
/** The worst status there is right now. */
export const worstOf = (services: Service[]) => services.reduce<ServiceStatus>((worst, { status }) => (looks[status].bad > looks[worst].bad ? status : worst), "up");
const told = (count: number) => (count === 0 ? "Today" : count === 1 ? "Yesterday" : `${count} days ago`);

function Days({ days, name, gooey }: { days: (ServiceStatus | null)[]; name: string; gooey: boolean }) {
  const id = useId();
  const reduce = useReducedMotion();
  const [on, setOn] = useState<number | null>(null);
  const day = on === null ? undefined : days[on];
  const uptime = uptimeOf(days);
  const counts = (["down", "slow", "repair"] as const).flatMap((status) => { const count = days.filter((one) => one === status).length; return count ? [`${count} ${looks[status].word.toLowerCase()}`] : []; });
  return (
    <div className="relative">
      <div
        role="img"
        aria-label={`${name}, the last ${days.length} days: ${uptime === null ? "no data" : `${uptime.toFixed(2)}% without trouble`}${counts.length ? `, days that were ${counts.join(", ")}` : ""}`}
        onPointerMove={(e) => { const box = e.currentTarget.getBoundingClientRect(); setOn(Math.min(days.length - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * days.length)))); }}
        onPointerLeave={() => setOn(null)}
        style={gooey && !reduce ? { filter: `url(#${id})` } : undefined}
        className={cn("flex h-9 items-center", gooey ? "" : "gap-px @md:gap-0.75")}
      >
        {gooey && !reduce && <Goo id={id} blur={2} />}
        {days.map((status, i) => <motion.span key={i} initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: on === i ? 1.16 : gooey && status !== "up" ? 1 : gooey ? 0.5 : 1 }} transition={reduce ? still : { ...spring, delay: on === null ? i * 0.006 : 0 }} style={{ background: status ? looks[status].color : "color-mix(in oklab, var(--foreground) 14%, var(--card))" }} className={cn("h-8 min-w-0 flex-1", gooey ? "-mx-px rounded-full" : "rounded-xs", !gooey && on !== null && on !== i && "opacity-75")} />)}
      </div>
      <AnimatePresence>
        {on !== null && <motion.span aria-hidden initial={{ opacity: 0, y: reduce ? 0 : 5, left: `${((on + 0.5) / days.length) * 100}%` }} animate={{ opacity: 1, y: 0, left: `${((on + 0.5) / days.length) * 100}%` }} exit={{ opacity: 0 }} transition={reduce ? still : { ...spring, opacity: { duration: 0.1 } }} className={cn("pointer-events-none absolute bottom-full z-20 mb-1 rounded-lg bg-foreground px-2.5 py-1.5 text-xs whitespace-nowrap text-background shadow-lg", on < days.length * 0.2 ? "" : on > days.length * 0.8 ? "-translate-x-full" : "-translate-x-1/2")}><b className="font-medium">{day ? looks[day].word : "No data"}</b> · {told(days.length - 1 - on)}</motion.span>}
      </AnimatePresence>
    </div>
  );
}

/** Whether everything works, how it was lately, and what went wrong. */
export function IncidentStatusPage({ services, incidents = [], title, checked, variant = "default", size, color, className }: IncidentStatusPageProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [opened, setOpened] = useState<string[]>(incidents.filter((one) => !one.solved).map((one) => one.id));
  const [spot, setSpot] = useState<string | null>(null);
  const move = reduce ? still : spring;
  const worst = worstOf(services);
  const troubled = services.filter(({ status }) => status !== "up").length;
  const headline = title ?? (worst === "up" ? "Everything works" : worst === "repair" ? "We are repairing something" : `${troubled} of ${services.length} ${troubled === 1 ? "has" : "have"} trouble`);
  const box = boxOf(variant);
  const badge = (status: ServiceStatus) => <span className={cn("flex shrink-0 items-center gap-1.5 font-medium [&_svg]:size-4", looks[status].ink)}><motion.span key={status} aria-hidden initial={reduce ? false : { scale: 0.4 }} animate={{ scale: 1 }} transition={move} className="flex">{looks[status].icon}</motion.span>{looks[status].word}</span>;

  return (
    <section aria-label="Status" style={{ ...tint(color), ...sized(size) }} className={cn("@container w-full min-w-0 space-y-3 text-sm", className)}>
      <header role="status" className={cn(box, "relative flex items-center gap-4 overflow-hidden p-5")}>
        <span aria-hidden className="absolute inset-0 opacity-12 transition-[background] duration-500" style={{ background: looks[worst].color }} />
        <span aria-hidden className="relative grid size-11 shrink-0 place-items-center">
          {!reduce && <motion.span animate={{ scale: [1, 1.7], opacity: [0.45, 0] }} transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }} style={{ background: looks[worst].color }} className="absolute inset-0 rounded-full" />}
          <motion.span key={worst} initial={reduce ? false : { scale: 0.4, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={move} style={{ background: looks[worst].color }} className="relative grid size-11 place-items-center rounded-full text-white [&_svg]:size-5.5">{worst === "up" ? <Check strokeWidth={3} /> : looks[worst].icon}</motion.span>
        </span>
        <div className="relative min-w-0"><h3 className="text-lg font-semibold tracking-tight text-balance">{headline}</h3>{checked && <p className="text-muted-foreground">{checked}</p>}</div>
      </header>
      {variant === "map" && (
        <div className={cn(box, "relative overflow-hidden p-3")}>
          <div className="relative">
            <svg aria-hidden viewBox="0 0 100 50" className="block w-full fill-current text-foreground/18">{land.map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r=".5" />)}</svg>
            {services.map((service) => {
              if (!service.at) return null;
              const { x, y } = place(...service.at);
              const on = spot === service.id;
              return (
                <button key={service.id} type="button" aria-label={`${service.name}: ${looks[service.status].word}`} onPointerEnter={() => setSpot(service.id)} onPointerLeave={() => setSpot(null)} onFocus={() => setSpot(service.id)} onBlur={() => setSpot(null)} style={{ left: `${x}%`, top: `${y * 2}%`, "--dot": looks[service.status].color } as React.CSSProperties} className={cn("absolute grid size-8 -translate-1/2 cursor-default place-items-center rounded-full", on && "z-10", focusRing)}>
                  {!reduce && <motion.span aria-hidden animate={{ scale: [0.4, 1.15], opacity: [0.7, 0] }} transition={{ duration: service.status === "up" ? 2.6 : 1.2, repeat: Infinity, ease: "easeOut", delay: (x % 10) / 10 }} className="absolute inset-0 rounded-full bg-(--dot)" />}
                  <motion.span aria-hidden initial={reduce ? false : { scale: 0 }} animate={{ scale: on ? 1.3 : 1 }} transition={move} className="size-3 rounded-full border-2 border-card bg-(--dot)" />
                  <AnimatePresence>{on && <motion.span aria-hidden initial={{ opacity: 0, y: reduce ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={reduce ? still : { duration: 0.15 }} className={cn("absolute z-10 rounded-lg bg-foreground px-2.5 py-1.5 text-xs whitespace-nowrap text-background shadow-lg", y < 12 ? "top-full" : "bottom-full", x > 75 ? "right-0" : x < 25 ? "left-0" : "")}><b className="font-medium">{service.name}</b> · {looks[service.status].word}</motion.span>}</AnimatePresence>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <ul className={cn(box, "divide-y divide-border")}>
        {services.map((service, i) => {
          const uptime = service.days && uptimeOf(service.days);
          const bars = service.days?.length && variant !== "list" && variant !== "map";
          return (
            <motion.li key={service.id} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...move, delay: reduce ? 0 : i * 0.05 }} className="px-5 py-3.5">
              <div className="flex items-center gap-3"><span className="min-w-0 flex-1"><span className="block truncate font-medium">{service.name}</span>{service.description && <span className="block truncate text-xs text-muted-foreground">{service.description}</span>}</span>{!bars && uptime != null && <span className="text-xs text-muted-foreground tabular-nums">{uptime.toFixed(2)}%</span>}{badge(service.status)}</div>
              {bars ? <div className="pt-2.5"><Days days={service.days!} name={service.name} gooey={variant === "gooey"} /><div aria-hidden className="flex justify-between pt-1 text-xs text-muted-foreground tabular-nums"><span>{service.days!.length} days ago</span><span>{uptime == null ? "" : `${uptime.toFixed(2)}%`}</span><span>Today</span></div></div> : null}
            </motion.li>
          );
        })}
      </ul>
      {incidents.length > 0 && (
        <ul aria-label="What went wrong" className={cn(box, "divide-y divide-border overflow-hidden")}>
          {incidents.map((incident) => {
            const open = opened.includes(incident.id);
            return (
              <li key={incident.id}>
                <button type="button" aria-expanded={open} aria-controls={open ? `${id}${incident.id}` : undefined} onClick={() => setOpened(open ? opened.filter((one) => one !== incident.id) : [...opened, incident.id])} className={cn("flex w-full cursor-pointer items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-foreground/4", focusRing, "focus-visible:ring-inset")}><span aria-hidden className={cn("flex shrink-0 [&_svg]:size-4", incident.solved ? looks.up.ink : looks[incident.status ?? "slow"].ink)}>{incident.solved ? <CircleCheck /> : looks[incident.status ?? "slow"].icon}</span><span className="min-w-0 flex-1"><span className="block truncate font-medium">{incident.title}</span><span className="block truncate text-xs text-muted-foreground">{incident.solved ? "Solved" : "Still going on"} · {incident.updates[0]?.when}</span></span><motion.span aria-hidden initial={false} animate={{ rotate: open ? 180 : 0 }} transition={move} className="flex text-muted-foreground"><ChevronDown className="size-4" /></motion.span></button>
                <Fold id={`${id}${incident.id}`} open={open}>
                  <ol className="relative mx-5 mb-4 ml-7 space-y-3.5 border-l border-border pl-5">{incident.updates.map((update, i) => <li key={i} className="relative"><span aria-hidden className={cn("absolute top-1.5 -left-6 size-2 rounded-full ring-4 ring-card", i ? "bg-[color-mix(in_oklab,var(--foreground)_30%,var(--card))]" : "bg-foreground")} /><p><b className="font-medium">{update.title}</b><span className="text-xs text-muted-foreground"> · {update.when}</span></p>{update.text && <p className="text-pretty text-muted-foreground">{update.text}</p>}</li>)}</ol>
                </Fold>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
