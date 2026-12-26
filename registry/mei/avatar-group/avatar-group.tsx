"use client";

import { AnimatePresence, motion } from "motion/react";
import { Popover } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, bouncy, focusRing, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Avatar } from "@/registry/mei/avatar/avatar";
import { Goo } from "@/registry/mei/goo/goo";
import { PopPanel } from "@/registry/mei/pop-panel/pop-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { scaleOf, sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: people who make room for the one you point at.
 * spread: people who move apart when you point at them.
 * wave: people who rise around the pointer.
 * gooey: people in one liquid shape.
 * rings: a light turns around those who are online.
 */
export type AvatarGroupVariant = "default" | "spread" | "wave" | "gooey" | "rings";
export type AvatarGroupPerson = {
  name: string;
  src?: string;
  icon?: React.ReactNode;
  /** Below the name when you point at them, such as Designer. */
  detail?: string;
  status?: "online" | "away" | "busy" | "offline";
};

export type AvatarGroupProps = {
  people: AvatarGroupPerson[];
  /** How many show. The others stand behind a number that opens the list. */
  max?: number;
  /** Shows a dot for everyone's status. */
  showStatus?: boolean;
  /** A person was pressed. */
  onSelect?: (person: AvatarGroupPerson) => void;
  /** Who they are, read by screen readers. */
  label?: string;
  /** How big the pictures are. */
  size?: Size;
  variant?: AvatarGroupVariant;
  /** Any CSS color for the liquid, the light and the number. */
  color?: string;
  className?: string;
};

const states = { online: ["Online", "bg-emerald-500"], away: ["Away", "bg-amber-500"], busy: ["Busy", "bg-red-600"], offline: ["Offline", "bg-zinc-400"] } as const;

/** People on top of each other, with their status. */
export function AvatarGroup({ people, max = 5, showStatus = true, onSelect, label = "People", variant = "default", size = "md", color, className }: AvatarGroupProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [near, setNear] = useState<number>();
  const [open, setOpen] = useState(false);
  const gooey = variant === "gooey";
  const wave = variant === "wave";
  const spread = variant === "spread";
  const rings = variant === "rings";
  const scale = scaleOf[size];
  // one person behind a number would take as much room as the number
  const shown = people.length > max ? people.slice(0, Math.max(1, max - 1)) : people;
  const rest = people.slice(shown.length);
  const move = reduce ? still : bouncy;
  const over = near !== undefined;
  const place = (i: number) => {
    if (!over || reduce) return { x: 0, y: 0, scale: 1 };
    const away = i - near;
    if (wave) return { x: 0, y: -10 * scale * Math.exp(-(away ** 2) / 1.2), scale: 1 + 0.16 * Math.exp(-(away ** 2) / 1.2) };
    if (spread || gooey) return { x: 0, y: 0, scale: away ? 1 : 1.08 };
    return { x: away ? Math.sign(away) * 7 * scale : 0, y: away ? 0 : -3 * scale, scale: away ? 1 : 1.12 };
  };
  const gap = (i: number) => (i ? ((spread && (over || open) && !reduce ? 5 : gooey ? (over && !reduce ? 1 : -5) : rings ? 3 : -10) * scale) : 0);
  const spoken = (person: AvatarGroupPerson) => [person.name, person.detail, showStatus && person.status && states[person.status][0]].filter(Boolean).join(", ");
  const dot = (person: AvatarGroupPerson, small = false) => showStatus && person.status && <motion.span key={person.status} aria-hidden initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={move} className={cn("absolute right-0 bottom-0 rounded-full border-2 border-background", small ? "size-2.5" : "size-3", states[person.status][1])} />;

  return (
    <div role="group" aria-label={label} style={{ ...tint(color), ...sized(size) }} onPointerLeave={() => setNear(undefined)} className={cn("relative flex w-fit items-center text-sm", className)}>
      {gooey && !reduce && <Goo id={id} blur={5} />}
      {gooey && (
        <span aria-hidden className="absolute -inset-1 flex items-center px-1" style={reduce ? undefined : { filter: `url(#${id})` }}>
          {[...shown, ...(rest.length ? [null] : [])].map((_, i) => <motion.span key={i} initial={false} animate={{ marginLeft: gap(i), scale: near === i && !reduce ? 1.12 : 1 }} transition={move} className="relative size-10 shrink-0"><span className={cn("absolute -inset-1 rounded-full bg-(--tint,color-mix(in_oklab,var(--foreground)_22%,var(--card)))")} /></motion.span>)}
        </span>
      )}
      <AnimatePresence initial={false} mode="popLayout">
        {shown.map((person, i) => {
          const Part = onSelect ? motion.button : motion.span;
          return (
            <motion.span key={person.name} layout={reduce ? false : "position"} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1, marginLeft: gap(i) }} exit={{ opacity: 0, scale: 0.4 }} transition={move} style={{ zIndex: near === i ? 20 : shown.length - i }} className="relative flex shrink-0">
              <Part
                {...(onSelect ? { type: "button" as const, onClick: () => onSelect(person) } : { role: "img" })}
                tabIndex={0}
                aria-label={spoken(person)}
                onPointerEnter={() => setNear(i)}
                onFocus={() => setNear(i)}
                onBlur={() => setNear(undefined)}
                animate={place(i)}
                transition={move}
                className={cn("relative block rounded-full", onSelect && "cursor-pointer", rings && "p-0.75", focusRing)}
              >
                {rings && person.status === "online" && <motion.span aria-hidden animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }} className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,var(--tint,#10b981),transparent_60%,var(--tint,#10b981))]" />}
                {rings && person.status === "online" && <span aria-hidden className="absolute inset-0.5 rounded-full bg-background" />}
                <span aria-hidden className="relative block"><Avatar {...person} className={cn("size-10 text-sm", !gooey && !rings && "ring-2 ring-background")} /></span>
                {dot(person)}
              </Part>
              <AnimatePresence>
                {near === i && !open && (
                  <motion.span key="tip" aria-hidden initial={{ opacity: 0, y: 6, x: "-50%", scale: 0.85 }} animate={{ opacity: 1, y: wave && !reduce ? -10 * scale : 0, x: "-50%", scale: 1 }} exit={{ opacity: 0, x: "-50%", scale: 0.9, transition: { duration: reduce ? 0 : 0.1 } }} transition={reduce ? still : spring} className="pointer-events-none absolute bottom-full left-1/2 mb-2.5 rounded-lg bg-foreground px-2.5 py-1 text-center text-xs whitespace-nowrap text-background">
                    <span className="font-medium">{person.name}</span>{person.detail && <span className="block opacity-70">{person.detail}</span>}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.span>
          );
        })}
      </AnimatePresence>
      {rest.length > 0 && (
        <Popover.Root open={open} onOpenChange={setOpen}>
          <motion.span initial={false} animate={{ marginLeft: gap(1), ...place(shown.length) }} transition={move} className="relative flex" style={{ zIndex: near === shown.length ? 20 : 0 }}>
            <Popover.Trigger aria-label={`Show ${rest.length} more`} onPointerEnter={() => setNear(shown.length)} className={cn("grid size-10 cursor-pointer place-items-center rounded-full font-medium tabular-nums transition-colors", gooey ? "text-(--tint-ink,var(--foreground))" : ["ring-2 ring-background", color ? "bg-(--tint) text-(--tint-ink)" : cn(blob, "text-foreground")], focusRing)}>
              <span className="grid overflow-hidden"><AnimatePresence initial={false}><motion.span key={rest.length} initial={reduce ? false : { y: "100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }} transition={reduce ? still : spring} className="col-start-1 row-start-1">+{rest.length}</motion.span></AnimatePresence></span>
            </Popover.Trigger>
          </motion.span>
          <AnimatePresence>
            {open && (
              <Popover.Portal forceMount>
                <Popover.Content forceMount asChild sideOffset={10} collisionPadding={8} aria-label={label}>
                  <PopPanel variant={gooey ? "gooey" : "default"} color={color} size={size} className="w-60 p-1.5">
                    <ul tabIndex={0} aria-label={label} className={cn("max-h-64 overflow-y-auto rounded-xl", thinScroll, focusRing)}>
                      {rest.map((person, i) => {
                        const inside = (
                          <>
                            <span aria-hidden className="relative"><Avatar {...person} />{dot(person, true)}</span>
                            <span className="min-w-0 flex-1 text-left"><span className="block truncate font-medium">{person.name}</span>{person.detail && <span className="block truncate text-xs text-muted-foreground">{person.detail}</span>}</span>
                            {showStatus && person.status && <span className="text-xs text-muted-foreground">{states[person.status][0]}</span>}
                          </>
                        );
                        const row = "flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5";
                        return <motion.li key={person.name} initial={reduce ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ ...(reduce ? still : spring), delay: reduce ? 0 : i * 0.03 }}>{onSelect ? <button type="button" onClick={() => { setOpen(false); onSelect(person); }} className={cn(row, "cursor-pointer hover:bg-foreground/7", focusRing, "focus-visible:ring-inset")}>{inside}</button> : <span className={row}>{inside}</span>}</motion.li>;
                      })}
                    </ul>
                  </PopPanel>
                </Popover.Content>
              </Popover.Portal>
            )}
          </AnimatePresence>
        </Popover.Root>
      )}
    </div>
  );
}
