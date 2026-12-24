"use client";

import { ArrowUpRight, Globe } from "lucide-react";
import { AnimatePresence, motion, useSpring, type TargetAndTransition } from "motion/react";
import { HoverCard } from "radix-ui";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { paint } from "@/registry/mei/tint/tint";

/**
 * pop: a card that springs out of the link.
 * tilt: it leans and drifts with the mouse as it runs along the link.
 * flip: it swings down like a sign on a hinge.
 * reveal: the picture opens up from a slit, then the text rises.
 * compact: a small row with the picture beside the text.
 */
export type PreviewLinkCardVariant = "pop" | "tilt" | "flip" | "reveal" | "compact";

export type PreviewLinkCardProps = {
  href: string;
  /** The words of the link. */
  children: React.ReactNode;
  title: string;
  description?: string;
  /** Address of a picture of the page. */
  image?: string;
  /** Name of the site. The address's host when left out. */
  site?: string;
  /** The site's icon. */
  icon?: React.ReactNode;
  variant?: PreviewLinkCardVariant;
  /** Turns to the other side when there is no room. */
  side?: "top" | "bottom";
  /** Width of the card in px. */
  width?: number;
  /** Milliseconds of hovering before it opens. */
  delay?: number;
  /** Opens the link in a new tab. */
  newTab?: boolean;
  /** Any CSS color for the card. Its text turns black or white to suit. */
  color?: string;
  /** Merged onto the link. */
  className?: string;
};

const spring = { type: "spring" as const, stiffness: 400, damping: 26 };
const shut: Record<PreviewLinkCardVariant, TargetAndTransition> = {
  pop: { opacity: 0, scale: 0.7, y: 12 },
  tilt: { opacity: 0, scale: 0.6, y: 20 },
  flip: { opacity: 0, rotateX: -85 },
  reveal: { opacity: 0, clipPath: "inset(48% 6% 48% 6% round 24px)" },
  compact: { opacity: 0, scale: 0.85, y: 8 },
};
const open: Record<PreviewLinkCardVariant, TargetAndTransition> = {
  pop: { opacity: 1, scale: 1, y: 0 },
  tilt: { opacity: 1, scale: 1, y: 0 },
  flip: { opacity: 1, rotateX: 0 },
  reveal: { opacity: 1, clipPath: "inset(0% 0% 0% 0% round 24px)" },
  compact: { opacity: 1, scale: 1, y: 0 },
};

function hostOf(href: string) {
  try {
    return new URL(href).host.replace(/^www\./, "");
  } catch {
    return ""; // an address on the same site
  }
}

/** A link in running text that shows a card about its page while the mouse rests on it or the keyboard focuses it. */
export function PreviewLinkCard({ href, children, title, description, image, site = hostOf(href), icon, variant = "pop", side = "top", width = variant === "compact" ? 340 : 300, delay = 200, newTab, color, className }: PreviewLinkCardProps) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(false);
  const x = useSpring(0, { stiffness: 220, damping: 18 });
  const rotate = useSpring(0, { stiffness: 180, damping: 14 });
  const target = newTab ? { target: "_blank", rel: "noreferrer" } : {};
  const compact = variant === "compact";

  const track = (e: React.PointerEvent) => {
    if (variant !== "tilt" || reduce) return;
    const box = e.currentTarget.getBoundingClientRect();
    const from = (e.clientX - box.x) / box.width - 0.5; // -0.5 at its start, 0.5 at its end
    x.set(from * 70);
    rotate.set(from * 22);
  };
  const rise = (delay: number) => (variant === "reveal" && !reduce ? { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { ...spring, delay } } : {});

  return (
    <HoverCard.Root open={shown} onOpenChange={setShown} openDelay={delay} closeDelay={120}>
      <HoverCard.Trigger asChild>
        <a
          href={href}
          {...target}
          onPointerMove={track}
          onPointerLeave={() => { x.set(0); rotate.set(0); }}
          className={cn("rounded-sm bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_1px] bg-[position:0_100%] bg-no-repeat font-medium text-foreground outline-none transition-[background-size] duration-300 hover:bg-[length:100%_2px] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none", className)}
        >
          {children}
        </a>
      </HoverCard.Trigger>
      <AnimatePresence>
        {shown && (
          <HoverCard.Portal forceMount key="card">
            <HoverCard.Content forceMount side={side} sideOffset={10} collisionPadding={12} className="z-50 [perspective:900px]">
              <motion.div style={{ ...paint(color), width, x, rotate }} className="max-w-[calc(100vw-1.5rem)]">
                <motion.a
                  href={href}
                  {...target}
                  tabIndex={-1} // the link itself is already in the tab order
                  initial={reduce ? { opacity: 0 } : shut[variant]}
                  animate={reduce ? { opacity: 1 } : open[variant]}
                  exit={{ ...(reduce ? { opacity: 0 } : shut[variant]), transition: { duration: reduce ? 0 : 0.16 } }}
                  transition={reduce ? { duration: 0 } : variant === "reveal" ? { duration: 0.42, ease: [0.2, 0.8, 0.2, 1], opacity: { duration: 0.1 } } : { ...spring, damping: variant === "flip" ? 15 : 24, opacity: { duration: 0.12 } }}
                  className={cn("group block origin-(--radix-hover-card-content-transform-origin) rounded-3xl border border-border bg-card p-1.5 text-card-foreground shadow-2xl shadow-black/40 outline-none", compact && "flex items-center gap-3 rounded-2xl")}
                >
                  {image && (
                    <span className={cn("block overflow-hidden bg-muted", compact ? "size-20 shrink-0 rounded-xl" : "aspect-[16/9] rounded-[18px]")}>
                      <motion.img src={image} alt="" initial={{ scale: reduce ? 1 : 1.25 }} animate={{ scale: 1 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} className="size-full object-cover" />
                    </span>
                  )}
                  <span className={cn("grid min-w-0 gap-1", compact ? "flex-1 py-1 pr-3" : "px-3 pt-3 pb-2.5", compact && !image && "pl-3")}>
                    <motion.span {...rise(0.12)} className="flex items-start justify-between gap-2 text-sm font-semibold">
                      <span className={cn("min-w-0", compact && "truncate")}>{title}</span>
                      <ArrowUpRight aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-[translate] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" />
                    </motion.span>
                    {description && <motion.span {...rise(0.18)} className={cn("text-[13px] leading-relaxed text-muted-foreground", compact ? "line-clamp-1" : "line-clamp-2")}>{description}</motion.span>}
                    {site && (
                      <motion.span {...rise(0.24)} className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5">
                        <span aria-hidden className="flex shrink-0">{icon ?? <Globe />}</span>
                        <span className="truncate">{site}</span>
                      </motion.span>
                    )}
                  </span>
                </motion.a>
              </motion.div>
            </HoverCard.Content>
          </HoverCard.Portal>
        )}
      </AnimatePresence>
    </HoverCard.Root>
  );
}
