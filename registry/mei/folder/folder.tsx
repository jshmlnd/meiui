"use client";

import { motion } from "motion/react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { focusRing, still } from "@/registry/mei/app-look/app-look";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { inkOn, scaleOf, sized, type Size } from "@/registry/mei/tint/tint";

/**
 * folder: the front tips forward and the papers fan out of it.
 * envelope: the flap folds back and letters slide up.
 * glass: a frosted pocket you can see the papers through, which rise in a row.
 * box: the flaps of a parcel fold out and everything pops up.
 * sleeve: papers slide out sideways, like records.
 */
export type FolderVariant = "folder" | "envelope" | "glass" | "box" | "sleeve";

export type FolderItem = {
  id: string;
  title: string;
  /** Address of a picture. Without it, the paper shows its title over a few lines. */
  image?: string;
  /** Where a press goes. */
  href?: string;
};

export type FolderProps = {
  /** What is in it, such as "Lisbon, May". */
  title: string;
  items: FolderItem[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Someone pressed a paper. */
  onSelect?: (item: FolderItem) => void;
  size?: Size;
  variant?: FolderVariant;
  /** Any CSS color for the folder. Its text turns black or white to suit. */
  color?: string;
  className?: string;
};

const shown = 5; // more would only hide each other
type Spot = { x: number; y: number; rotate: number; scale: number };

/** Where paper `i` of `n` lies: put away, peeking out while pointed at, or out. */
function place(variant: FolderVariant, i: number, n: number, state: "in" | "peek" | "out"): Spot {
  const from = i - (n - 1) / 2;
  if (state !== "out") {
    const up = state === "peek" ? 14 : 0;
    if (variant === "sleeve") return { x: 34 + i * 3 + up * (0.6 + i * 0.25), y: from * 2, rotate: 0, scale: 0.94 };
    if (variant === "envelope") return { x: 0, y: 8 - i * 3, rotate: 0, scale: 0.98 }; // the flap covers them
    if (variant === "box") return { x: from * 10, y: 6, rotate: 0, scale: 0.8 };
    return { x: from * 7, y: -i * 4 - up - (variant === "glass" ? 6 : 0), rotate: from * (state === "peek" ? 4 : 2), scale: 0.92 };
  }
  if (variant === "envelope") return { x: from * 26, y: -104 - (n - 1 - i) * 13, rotate: from * 3.5, scale: 1 };
  if (variant === "glass") return { x: from * 58, y: -108 + Math.abs(from) * 5, rotate: 0, scale: 0.86 };
  if (variant === "box") return { x: from * 45, y: -106 + from * from * 9, rotate: from * 7, scale: 0.88 };
  if (variant === "sleeve") return { x: 82 + i * 20, y: i * 3, rotate: 2 + i * 4.5, scale: 0.96 };
  return { x: from * 46, y: -98 + from * from * 9, rotate: from * 8, scale: 1 };
}

/** Lighter or darker than the folder's own color. */
const shade = (share: number) => `color-mix(in oklab, ${share > 0 ? "white" : "black"} ${Math.abs(share)}%, var(--folder))`;

/** A folder that lets its papers out when you press it. */
export function Folder({ title, items, open, defaultOpen = false, onOpenChange, onSelect, variant = "folder", size = "md", color = "#3A3A40", className }: FolderProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultOpen);
  const [near, setNear] = useState(false);
  const isOpen = open ?? own;
  const root = useRef<HTMLDivElement>(null);
  const some = items.slice(0, shown);
  const more = items.length - some.length;
  const k = scaleOf[size];
  const sleeve = variant === "sleeve";
  const change = (to: boolean) => {
    setOwn(to);
    onOpenChange?.(to);
  };
  const state = isOpen ? "out" : near && !reduce ? "peek" : "in";
  const flap = reduce ? still : { type: "spring" as const, stiffness: 300, damping: isOpen ? 21 : 28 };
  const panel = "absolute inset-0 rounded-2xl";
  const front = {
    folder: { rotateX: isOpen ? -27 : near && !reduce ? -12 : 0 },
    glass: { rotateX: isOpen ? -20 : near && !reduce ? -7 : 0 },
    envelope: {}, box: {}, sleeve: {},
  }[variant];

  return (
    <div
      ref={root}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !isOpen) return;
        e.stopPropagation();
        change(false);
        root.current?.querySelector<HTMLElement>("[data-folder]")?.focus();
      }}
      // room for what comes out, so nothing around it moves
      style={{ ...sized(size), "--folder": color, "--on": inkOn(color), width: 340 * k, height: (sleeve ? 210 : 330) * k } as React.CSSProperties}
      className={cn("relative max-w-full text-sm", className)}
    >
      <div style={{ width: (sleeve ? 180 : 216) * k, height: 152 * k, left: sleeve ? 0 : `calc(50% - ${108 * k}px)`, bottom: 28 * k }} className="absolute perspective-[900px]">
        <div aria-hidden className={cn(panel, "shadow-[0_24px_40px_-18px_rgb(0_0_0/0.55)]")} style={{ background: variant === "envelope" || variant === "box" ? shade(-32) : shade(-18) }}>
          {(variant === "folder" || variant === "glass") && <span className="absolute -top-3 left-0 h-8 w-[42%] rounded-t-xl" style={{ background: "inherit", clipPath: "polygon(0 0, 82% 0, 100% 42%, 100% 100%, 0 100%)" }} />}
        </div>
        {variant === "box" && <motion.span aria-hidden initial={false} animate={{ scaleY: isOpen ? 1 : 0 }} transition={flap} className="absolute inset-x-0 bottom-full -mb-2 h-[22%] origin-bottom" style={{ background: shade(-24), clipPath: "polygon(4% 0, 96% 0, 100% 100%, 0 100%)" }} />}
        {variant === "envelope" && (
          <motion.span aria-hidden initial={false} animate={{ rotateX: isOpen ? 180 : near && !reduce ? 24 : 0, zIndex: isOpen ? 0 : 30 }} transition={{ ...flap, zIndex: { delay: reduce ? 0 : isOpen ? 0.08 : 0.08, duration: 0 } }} className="pointer-events-none absolute inset-x-0 top-0 h-[62%] origin-top" style={{ filter: "drop-shadow(0 2px 3px rgb(0 0 0 / 0.3))" }}>
            <span className="absolute inset-0 overflow-hidden rounded-t-2xl"><span className="absolute inset-0" style={{ background: shade(isOpen ? -20 : 8), clipPath: "polygon(0 0, 100% 0, 100% 6%, 54% 94%, 50% 97%, 46% 94%, 0 6%)" }} /></span>
          </motion.span>
        )}

        <ul id={`${id}-items`} aria-label={title} inert={!isOpen} className="absolute inset-0 z-10">
          {some.map((item, i) => {
            const spot = place(variant, i, some.length, state);
            const Tag = item.href ? motion.a : motion.button;
            const act = item.href ? { href: item.href } : { type: "button" as const };
            return (
              <motion.li
                key={item.id}
                initial={false}
                animate={{ ...spot, x: spot.x * k, y: spot.y * k }}
                transition={reduce ? still : { type: "spring", stiffness: isOpen ? 330 : 360, damping: isOpen ? 23 : 32, delay: (isOpen ? i : some.length - 1 - i) * 0.025 + (isOpen && variant === "envelope" ? 0.09 : 0) }}
                style={{ width: 112 * k, height: 134 * k, left: `calc(50% - ${56 * k}px)`, top: 8 * k, zIndex: sleeve ? some.length - i : undefined }}
                className="absolute list-none"
              >
                <Tag
                  {...(act as object)}
                  onClick={() => onSelect?.(item)}
                  whileHover={reduce || !isOpen ? undefined : { y: -9, scale: 1.05 }}
                  whileFocus={reduce || !isOpen ? undefined : { y: -9, scale: 1.05 }}
                  whileTap={reduce ? undefined : { scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  className={cn("relative block size-full cursor-pointer overflow-hidden rounded-xl bg-[#F7F6F3] text-left text-[#26262A] shadow-[0_6px_18px_-4px_rgb(0_0_0/0.45)]", focusRing)}
                >
                  {item.image ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element -- goes to projects without Next.js too */}
                      <img src={item.image} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
                      <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent p-2 pt-8 text-xs font-medium text-white">{item.title}</span>
                    </>
                  ) : (
                    <span className="flex h-full flex-col gap-1.5 p-3">
                      <span className="mb-1 text-xs leading-tight font-semibold">{item.title}</span>
                      {[100, 88, 94, 60].map((w) => <span key={w} style={{ width: `${w}%` }} className="h-1 shrink-0 rounded-full bg-black/12" />)}
                    </span>
                  )}
                </Tag>
              </motion.li>
            );
          })}
        </ul>

        {variant === "box" && (
          // four flaps of cardboard: one behind the papers is drawn with the back
          <span aria-hidden className="pointer-events-none absolute inset-0 z-30">
            {([-1, 1] as const).map((side) => (
              <motion.span key={side} initial={false} animate={{ scaleX: isOpen ? 1 : 0 }} transition={flap} className={cn("absolute top-0 h-[26%] w-[24%]", side < 0 ? "right-full origin-right" : "left-full origin-left")} style={{ background: shade(5), clipPath: side < 0 ? "polygon(100% 0, 100% 34%, 6% 100%, 0 62%)" : "polygon(0 0, 0 34%, 94% 100%, 100% 62%)" }} />
            ))}
            <motion.span initial={false} animate={{ scaleY: isOpen ? 1 : near && !reduce ? 0.16 : 0 }} transition={flap} className="absolute -inset-x-[3%] top-0 h-[30%] origin-top" style={{ background: `linear-gradient(${shade(20)}, ${shade(11)})`, clipPath: "polygon(3% 0, 97% 0, 100% 100%, 0 100%)" }} />
            <motion.span initial={false} animate={{ scaleY: isOpen ? 0 : 1 }} transition={{ duration: reduce ? 0 : 0.12 }} className="absolute top-0 left-1/2 h-[34%] w-[14%] -translate-x-1/2 origin-top" style={{ background: shade(26) }} />
          </span>
        )}
        <motion.button
          type="button"
          data-folder
          aria-expanded={isOpen}
          aria-controls={`${id}-items`}
          onClick={() => change(!isOpen)}
          onPointerEnter={(e) => e.pointerType === "mouse" && setNear(true)}
          onPointerLeave={() => setNear(false)}
          onFocus={() => setNear(true)}
          onBlur={() => setNear(false)}
          initial={false}
          animate={front}
          transition={flap}
          whileTap={reduce ? undefined : { scale: 0.98 }}
          style={{
            transformOrigin: "50% 100%",
            color: "var(--on)",
            background: variant === "glass" ? "color-mix(in oklab, var(--folder) 42%, transparent)" : variant === "envelope" || sleeve ? undefined : `linear-gradient(${shade(10)}, ${shade(-4)})`,
          }}
          className={cn(
            "absolute inset-x-0 bottom-0 z-20 flex cursor-pointer flex-col justify-end overflow-hidden rounded-2xl p-4 text-left",
            variant === "envelope" ? "top-0" : variant === "box" ? "top-0 rounded-t-sm" : sleeve ? "top-0" : "top-[17%]",
            variant === "glass" ? "border border-white/25 shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] backdrop-blur-md" : variant !== "envelope" && !sleeve && "shadow-[inset_0_1px_0_rgb(255_255_255/0.16)]",
            focusRing,
          )}
        >
          {/* with a notch for the thumb */}
          {sleeve && <span aria-hidden className="absolute inset-0 mask-[radial-gradient(circle_1.1rem_at_100%_50%,transparent_97%,#000)]" style={{ background: `linear-gradient(${shade(10)}, ${shade(-4)})` }} />}
          {variant === "envelope" && (
            // the pocket: two sides and the fold at the bottom
            <span aria-hidden className="absolute inset-0">
              <span className="absolute inset-0" style={{ background: shade(-6), clipPath: "polygon(0 4%, 50% 58%, 100% 4%, 100% 100%, 0 100%)" }} />
              <span className="absolute inset-0" style={{ background: `linear-gradient(${shade(9)}, ${shade(-2)})`, clipPath: "polygon(0 100%, 46% 50%, 50% 48%, 54% 50%, 100% 100%)" }} />
            </span>
          )}
          <span className="relative truncate font-semibold tracking-tight">{title}</span>
          <span className="relative text-xs opacity-65">{items.length} {items.length === 1 ? "item" : "items"}{isOpen && more > 0 ? `, ${more} more inside` : ""}</span>
        </motion.button>
      </div>
    </div>
  );
}
