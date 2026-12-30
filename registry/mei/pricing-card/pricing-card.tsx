"use client";

import * as React from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { MaterialLayer, materialStyles, type CardMaterial } from "@/registry/mei/pricing-card/card-material";
import { GlowLayer, glowPalettes, glowStyle, type GlowTone } from "@/registry/mei/stat-card/card-glow";

export type BillingPeriod = "monthly" | "yearly";

export type PricingCtaVariant = "solid" | "outline" | "ghost";

export type PricingTheme = "default" | "light" | "gradient" | "glass" | GlowTone | CardMaterial;

// light and dark palettes the themed cards pin, so they look the same on any page theme
const lightTokens = {
  "--card": "#ffffff", "--card-foreground": "#0a0a0a", "--foreground": "#0a0a0a", "--muted": "#f1f1f1",
  "--muted-foreground": "#6b6b6b", "--border": "#e4e4e4", "--primary": "#0a0a0a", "--primary-foreground": "#fafafa",
};
const darkTokens = {
  "--card-foreground": "#fafafa", "--foreground": "#fafafa", "--muted": "rgb(255 255 255 / 0.1)",
  "--muted-foreground": "#a3a3a3", "--border": "rgb(255 255 255 / 0.14)", "--primary": "#fafafa", "--primary-foreground": "#0a0a0a",
};
const isGlow = (theme: PricingTheme): theme is GlowTone => theme in glowPalettes;
const isMaterial = (theme: PricingTheme): theme is CardMaterial => theme in materialStyles;
const themeStyle = (theme: PricingTheme, accent: string): React.CSSProperties | undefined =>
  ({
    default: undefined,
    light: lightTokens,
    glass: {
      ...darkTokens,
      "--card": "rgb(255 255 255 / 0.05)",
      "--border": "rgb(255 255 255 / 0.28)",
      backgroundImage: "linear-gradient(135deg, rgb(255 255 255 / 0.16), rgb(255 255 255 / 0.02) 55%)",
      backdropFilter: "blur(16px)",
    },
    gradient: {
      ...darkTokens,
      "--card": "#0a0a0a",
      backgroundImage: `linear-gradient(160deg, color-mix(in oklab, ${accent} 30%, #0a0a0a), #0a0a0a 65%)`,
    },
    ember: glowStyle,
    lime: glowStyle,
    iris: glowStyle,
    ...materialStyles,
  })[theme] as React.CSSProperties | undefined;

const ctaStyles: Record<PricingCtaVariant, string> = {
  solid: "bg-primary text-primary-foreground hover:opacity-90",
  outline: "border border-border bg-transparent text-foreground hover:bg-muted",
  ghost: "bg-muted text-foreground hover:bg-muted/70",
};

export function PricingCard({
  plan,
  price,
  currency = "$",
  features,
  yearlyExtras = [],
  savingsLabel,
  billingNote,
  period,
  defaultPeriod = "monthly",
  onPeriodChange,
  ctaLabel,
  ctaVariant = "solid",
  ctaIcon,
  onUpgrade,
  periodLabels = { monthly: "Monthly", yearly: "Yearly" },
  priceSuffix = "/mo",
  accent = "#22C55E",
  theme = "default",
  featureIcon,
  showToggle = true,
  className,
}: {
  plan: string;
  price: { monthly: number; yearly: number };
  currency?: string;
  features: string[];
  yearlyExtras?: string[];
  savingsLabel?: string;
  billingNote: { monthly: React.ReactNode; yearly: React.ReactNode };
  period?: BillingPeriod;
  defaultPeriod?: BillingPeriod;
  onPeriodChange?: (period: BillingPeriod) => void;
  /** Button text. Defaults to "Upgrade to {plan}". */
  ctaLabel?: string;
  ctaVariant?: PricingCtaVariant;
  /** Shown before the button text. */
  ctaIcon?: React.ReactNode;
  onUpgrade?: (period: BillingPeriod) => void;
  /** Text of the two toggle options. */
  periodLabels?: { monthly: string; yearly: string };
  /** Small text after the price, e.g. "/mo", "/seat" or "". */
  priceSuffix?: string;
  /** Any CSS color: the savings badge and the yearly-extra check marks. */
  accent?: string;
  /** Card palette: the page theme, always light, an accent-tinted dark gradient, frosted glass, a grainy ember, lime or iris glow, or a material lit by the pointer: brushed silver, polished gold or cut diamond. */
  theme?: PricingTheme;
  /** Replaces the check mark in front of the regular features. */
  featureIcon?: React.ReactNode;
  /** Hide the monthly/yearly toggle (the period stays whatever you set). */
  showToggle?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const id = React.useId();
  const [inner, setInner] = React.useState<BillingPeriod>(defaultPeriod);
  const current = period ?? inner;
  const target = price[current];
  const [shown, setShown] = React.useState(target);

  // Count from whatever is on screen to the new price; reduced motion jumps straight there.
  React.useEffect(() => {
    if (reduce) return;
    const controls = animate(shown, target, { duration: 0.5, ease: "easeOut", onUpdate: setShown });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when the target changes
  }, [reduce, target]);

  const select = (next: BillingPeriod) => {
    if (period === undefined) setInner(next);
    if (next !== current) onPeriodChange?.(next);
  };

  const fade = reduce ? { duration: 0 } : { duration: 0.2 };

  return (
    <div style={themeStyle(theme, accent)} className={cn("relative isolate flex w-72 flex-col rounded-3xl bg-card p-2 text-card-foreground shadow-xl shadow-black/40 ring-1 ring-border", className)}>
      {isGlow(theme) && <GlowLayer tone={theme} />}
      {isMaterial(theme) && <MaterialLayer material={theme} />}
      {showToggle && (
      <div role="radiogroup" aria-label="Billing period" className="grid grid-cols-2 rounded-2xl bg-muted p-1">
        {(["monthly", "yearly"] as const).map((v) => {
          const p = { value: v, label: periodLabels[v] };
          const selected = p.value === current;
          return (
            <button
              key={p.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => select(p.value)}
              className={cn(
                "relative rounded-xl py-2.5 text-sm font-semibold outline-none transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring",
                selected ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {selected && (
                <motion.div
                  layoutId={`${id}-pill`}
                  className={cn("absolute inset-0 rounded-xl shadow-sm", isMaterial(theme) ? "bg-white/60" : "bg-foreground/15")}
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative">{p.label}</span>
            </button>
          );
        })}
      </div>
      )}

      {/* grows, so in a row of equally tall cards the buttons line up */}
      <div className={cn("flex-1 px-3 pt-4", isMaterial(theme) && "[text-shadow:0_1px_0_rgb(255_255_255/0.35)]")}>
        <div className="flex items-center justify-between">
          <span className="text-base font-semibold">{plan}</span>
          <AnimatePresence>
            {current === "yearly" && savingsLabel && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={fade}
                className="rounded-full px-3 py-1 text-xs font-medium"
                style={{ color: accent, backgroundColor: `color-mix(in oklab, ${accent} 15%, ${isMaterial(theme) ? "#0b0b0d" : isGlow(theme) ? "rgb(11 11 13 / 0.5)" : "transparent"})` }}
              >
                {savingsLabel}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-2 flex items-baseline gap-1">
          <span aria-hidden className="self-start text-xl font-semibold leading-none">
            {currency}
          </span>
          <span className="sr-only">{currency}</span>
          <span className="text-5xl font-semibold tracking-tight tabular-nums">{Math.round(reduce ? target : shown)}</span>
          {priceSuffix && <span className="text-sm text-muted-foreground">{priceSuffix}</span>}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{billingNote[current]}</p>

        <ul className="mt-4 space-y-2.5">
          {features.map((f) => (
            <li key={f} className="flex items-center gap-3 text-sm">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted-foreground/20">
                {featureIcon ?? <Check className="size-3" />}
              </span>
              {f}
            </li>
          ))}
          <AnimatePresence initial={false}>
            {current === "yearly" &&
              yearlyExtras.map((f) => (
                <motion.li
                  key={f}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={fade}
                  className="overflow-hidden"
                >
                  <div className="flex items-center gap-3 text-sm">
                    <span
                      // black check on light accents, white on dark ones; browsers without relative colors keep text-white
                      style={{ backgroundColor: accent, color: `oklch(from ${accent} calc((0.68 - l) * 1000) 0 0)` }}
                      className="flex size-5 shrink-0 items-center justify-center rounded-full text-white"
                    >
                      <Check className="size-3" />
                    </span>
                    {f}
                  </div>
                </motion.li>
              ))}
          </AnimatePresence>
        </ul>
      </div>

      <button
        type="button"
        onClick={() => onUpgrade?.(current)}
        className={cn("mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-medium outline-none transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring", ctaStyles[ctaVariant])}
      >
        {ctaIcon}
        {ctaLabel ?? `Upgrade to ${plan}`}
      </button>
    </div>
  );
}
