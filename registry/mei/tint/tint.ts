import type { CSSProperties } from "react";

/** Black or white, whichever reads better on the color. */
export const inkOn = (color: string) => `oklch(from ${color} clamp(0, (0.68 - l) * 1000, 1) 0 0)`;

/** Repaints a component's accents: what it draws in the theme's primary color, or in --tint. */
export const tint = (color?: string) =>
  color ? ({ "--primary": color, "--primary-foreground": inkOn(color), "--tint": color, "--tint-ink": inkOn(color) } as CSSProperties) : undefined;

/** Repaints a whole surface, with the text, lines and quiet fills on it. */
export const paint = (color?: string) => {
  if (!color) return undefined;
  const ink = inkOn(color);
  const mix = (share: number, base = color) => `color-mix(in oklab, ${ink} ${share}%, ${base})`;
  return {
    "--card": color, "--popover": color, "--background": mix(7), "--muted": mix(13),
    "--foreground": ink, "--card-foreground": ink, "--popover-foreground": ink, "--muted-foreground": mix(76),
    "--border": mix(22, "transparent"), "--input": mix(30, "transparent"),
  } as CSSProperties;
};

/** The looks a card can have. "tinted" takes its color from `tint`. */
export const cards = {
  card: "border border-border bg-card shadow-xl shadow-black/40",
  flat: "border border-transparent bg-[color-mix(in_oklab,var(--foreground)_5%,var(--card))]",
  outline: "border border-[color:var(--tint,color-mix(in_oklab,var(--foreground)_30%,transparent))] bg-transparent",
  glass: "border border-foreground/15 bg-card/75 shadow-xl shadow-black/25 backdrop-blur-xl",
  tinted: "border border-[color-mix(in_oklab,var(--primary)_35%,transparent)] bg-[color-mix(in_oklab,var(--primary)_14%,var(--card))]",
};
export type CardVariant = keyof typeof cards;

/** A card's color: the see-through and tinted looks take it as an accent, the others are painted with it. */
export const dress = (variant: CardVariant, color?: string) => (variant === "outline" || variant === "tinted" ? tint(color) : paint(color));

/** The same for something you type in, whose focus ring takes the color too. */
export const field = (color?: string) => (color ? ({ ...tint(color), "--ring": color } as CSSProperties) : undefined);
