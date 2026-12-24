"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type CookieChoice = "essential" | "all";
/** What plays when "all" is accepted: cookies burst out of the Accept button like confetti, cookies rain down the screen, the pill's cookie is eaten bite by bite, or nothing. */
export type CookieCelebration = "confetti" | "rain" | "bite" | "none";

type Drop = { id: number; x: number; delay: number; size: number; spin: number; duration: number };

// Bites taken out of the cookie in order; each is a circle in the card colour, clipped to the icon.
type Burst = { x: number; y: number; bits: { id: number; dx: number; peak: number; spin: number; size: number; duration: number }[] };

function CookieConfetti({ burst, icon }: { burst: Burst; icon: React.ReactNode }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {burst.bits.map((b) => (
        <motion.span
          key={b.id}
          className="absolute leading-none"
          style={{ left: burst.x, top: burst.y, fontSize: b.size, marginLeft: -b.size / 2, marginTop: -b.size / 2 }}
          initial={{ x: 0, y: 0, rotate: 0, scale: 0.4, opacity: 1 }}
          // up and out, then gravity takes over
          animate={{
            x: [0, b.dx * 0.75, b.dx],
            y: [0, b.peak, b.peak + 220],
            rotate: b.spin,
            scale: [0.4, 1, 0.9],
            opacity: [1, 1, 0],
          }}
          transition={{ duration: b.duration, times: [0, 0.4, 1], ease: ["easeOut", "easeIn"] }}
        >
          {icon}
        </motion.span>
      ))}
    </div>
  );
}

const bites = [
  { pos: "-right-1 -top-1", delay: 0.25 },
  { pos: "-bottom-1 -right-0.5", delay: 0.6 },
  { pos: "-left-1 top-1/3", delay: 0.95 },
];
const BITE_DONE = 1.5;

function CookieRain({ drops, icon }: { drops: Drop[]; icon: React.ReactNode }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {drops.map((d) => (
        <motion.span
          key={d.id}
          className="absolute top-0 leading-none"
          style={{ left: `${d.x}%`, fontSize: d.size }}
          initial={{ y: -80, rotate: 0, opacity: 1 }}
          animate={{ y: "105vh", rotate: d.spin, opacity: [1, 1, 0.9] }}
          transition={{ duration: d.duration, delay: d.delay, ease: [0.4, 0, 0.9, 0.6] }}
        >
          {icon}
        </motion.span>
      ))}
    </div>
  );
}

export type CookieVariant = "card" | "flat" | "outline" | "glass" | "gradient";

// surface of the card and of the pill it collapses into
const surfaces: Record<CookieVariant, string> = {
  card: "border border-border bg-card shadow-xl shadow-black/40",
  flat: "bg-muted",
  outline: "border-2 border-border bg-transparent",
  glass: "border border-white/25 bg-gradient-to-br from-white/15 to-white/[0.03] shadow-xl shadow-black/40 backdrop-blur-md",
  gradient: "border border-amber-500/30 bg-gradient-to-br from-amber-500/25 via-card to-card shadow-xl shadow-black/40",
};

// one colour recolours the surface
function surfaceTint(variant: CookieVariant, c?: string): React.CSSProperties | undefined {
  if (!c) return undefined;
  const mix = (pct: number, base = "var(--card)") => `color-mix(in oklab, ${c} ${pct}%, ${base})`;
  switch (variant) {
    case "outline":
      return { borderColor: mix(65, "transparent") };
    case "glass":
      return { backgroundImage: `linear-gradient(to bottom right, ${mix(30, "transparent")}, ${mix(8, "transparent")})`, borderColor: mix(45, "transparent") };
    case "gradient":
      return { backgroundImage: `linear-gradient(135deg, ${mix(34)}, var(--card) 70%)`, borderColor: mix(40, "transparent") };
    case "flat":
      return { backgroundColor: mix(18, "var(--muted)") };
    default:
      return { backgroundColor: mix(14), borderColor: mix(35, "transparent") };
  }
}

export type CookieConsentProps = {
  title?: string;
  description?: string;
  declineLabel?: string;
  acceptLabel?: string;
  pillLabels?: Record<CookieChoice, string>;
  icon?: React.ReactNode;
  defaultChoice?: CookieChoice | null;
  /** Animation when "all" is accepted. */
  celebration?: CookieCelebration;
  /** Look of the card and the pill: card, flat, outline, glass or gradient. */
  variant?: CookieVariant;
  /** Recolours the surface (#rrggbb). */
  color?: string;
  onChoice?: (choice: CookieChoice) => void;
  className?: string;
};

export function CookieConsent({
  title = "We use cookies",
  description = "They keep you signed in and show us what gets used.",
  declineLabel = "No thanks",
  acceptLabel = "Accept",
  pillLabels = { essential: "Essentials only", all: "All cookies" },
  icon = "🍪",
  defaultChoice = null,
  celebration = "confetti",
  variant = "card",
  color,
  onChoice,
  className,
}: CookieConsentProps) {
  const [choice, setChoice] = React.useState<CookieChoice | null>(defaultChoice);
  const layoutId = `cookie-consent-${React.useId()}`;
  const reduce = useReducedMotion();
  const transition = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 400, damping: 34 };
  const pillRef = React.useRef<HTMLButtonElement>(null);
  const declineRef = React.useRef<HTMLButtonElement>(null);
  const interacted = React.useRef(false);
  const [drops, setDrops] = React.useState<Drop[]>([]);
  const [burst, setBurst] = React.useState<Burst | null>(null);
  // bumped on every accept so the bite animation restarts
  const [biteRun, setBiteRun] = React.useState(0);
  const play = celebration !== "none" && !reduce;

  React.useEffect(() => {
    if (!drops.length && !burst) return;
    const t = setTimeout(() => {
      setDrops([]);
      setBurst(null);
    }, 3200);
    return () => clearTimeout(t);
  }, [drops, burst]);

  // Move focus with the swap so keyboard users aren't stranded; skipped on first render.
  React.useEffect(() => {
    if (!interacted.current) return;
    (choice ? pillRef : declineRef).current?.focus();
  }, [choice]);

  const set = (c: CookieChoice | null, from?: DOMRect) => {
    interacted.current = true;
    setChoice(c);
    if (c) onChoice?.(c);
    if (c === "all" && play) {
      if (celebration === "confetti" && from)
        setBurst({
          x: from.left + from.width / 2,
          y: from.top + from.height / 2,
          bits: Array.from({ length: 24 }, (_, id) => {
            // fan upward: -160deg to -20deg
            const angle = ((-160 + Math.random() * 140) * Math.PI) / 180;
            const speed = 140 + Math.random() * 180;
            return {
              id,
              dx: Math.cos(angle) * speed,
              peak: Math.sin(angle) * speed,
              spin: (Math.random() - 0.5) * 720,
              size: 16 + Math.random() * 16,
              duration: 1.3 + Math.random() * 0.7,
            };
          }),
        });
      else if (celebration === "rain")
        setDrops(
          Array.from({ length: 22 }, (_, id) => ({
            id,
            x: Math.random() * 96,
            delay: Math.random() * 0.7,
            size: 20 + Math.random() * 22,
            spin: (Math.random() - 0.5) * 540,
            duration: 1.3 + Math.random() * 0.9,
          })),
        );
      else setBiteRun((n) => n + 1);
    }
  };

  if (choice) {
    const eating = play && celebration === "bite" && choice === "all" && biteRun > 0;
    return (
      <>
      {drops.length > 0 && <CookieRain drops={drops} icon={icon} />}
      {burst && <CookieConfetti burst={burst} icon={icon} />}
      <motion.div
        layoutId={layoutId}
        transition={transition}
        style={{ borderRadius: 9999, ...surfaceTint(variant, color) }}
        className={cn("inline-flex text-card-foreground", surfaces[variant], className)}
      >
        <button
          ref={pillRef}
          type="button"
          onClick={() => set(null)}
          className="flex items-center gap-2.5 rounded-full px-4 py-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {eating ? (
            // the cookie takes three bites, then shrinks away
            <motion.span
              key={biteRun}
              aria-hidden
              className="relative inline-block overflow-hidden"
              initial={{ scale: 1, width: "1.25em", marginRight: 0 }}
              animate={{ scale: [1, 1, 0], width: ["1.25em", "1.25em", 0], marginRight: [0, 0, -10] }}
              transition={{ duration: 0.35, delay: BITE_DONE, times: [0, 0.01, 1] }}
            >
              {icon}
              {bites.map((b) => (
                <motion.span
                  key={b.pos}
                  className={cn("absolute size-3 rounded-full bg-card", b.pos)}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 22, delay: b.delay }}
                />
              ))}
            </motion.span>
          ) : (
            <span aria-hidden>{icon}</span>
          )}
          {pillLabels[choice]}
        </button>
      </motion.div>
      </>
    );
  }

  return (
    <motion.div
      layoutId={layoutId}
      transition={transition}
      style={{ borderRadius: 28, ...surfaceTint(variant, color) }}
      role="region"
      aria-label="Cookie consent"
      className={cn("w-full max-w-sm p-4 text-card-foreground", surfaces[variant], className)}
    >
      <div className="flex gap-3">
        <span aria-hidden className="text-5xl leading-none">{icon}</span>
        <div>
          <h3 className="text-base font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          ref={declineRef}
          type="button"
          onClick={() => set("essential")}
          className="rounded-full bg-muted px-4 py-3 text-sm font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {declineLabel}
        </button>
        <button
          type="button"
          onClick={(e) => set("all", e.currentTarget.getBoundingClientRect())}
          className="rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {acceptLabel}
        </button>
      </div>
    </motion.div>
  );
}
