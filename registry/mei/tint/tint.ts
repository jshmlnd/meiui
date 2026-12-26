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

export type Size = "sm" | "md" | "lg";
/** How much bigger or smaller a size is, for numbers that are not Tailwind classes. */
export const scaleOf: Record<Size, number> = { sm: 0.875, md: 1, lg: 1.2 };
const letters = { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, "2xl": 24, "4xl": 36 };

/** Resizes a component and what is in it, through the values Tailwind works out its spacing and text sizes from. */
// shortcut: counts from Tailwind's own values, so read them from the theme once a project changes --spacing
export const sized = (size: Size = "md") => {
  if (size === "md") return undefined;
  const style: Record<string, string> = { "--spacing": `${0.25 * scaleOf[size]}rem` };
  // letters change less than the room around them, and fields on phones stay at 16px: iOS zooms in on smaller ones
  for (const [name, px] of Object.entries(letters)) style[`--text-${name}`] = `${Math.max(name === "base" ? 16 : 0, Math.round(px * (size === "sm" ? 0.925 : 1.125))) / 16}rem`;
  return style as CSSProperties;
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
