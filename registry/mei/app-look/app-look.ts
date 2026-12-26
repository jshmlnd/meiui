// What the parts of an app share: how they move, and what their buttons and surfaces look like.
export const spring = { type: "spring" as const, stiffness: 380, damping: 30 };
export const bouncy = { type: "spring" as const, stiffness: 420, damping: 18 };
export const still = { duration: 0 };

export const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-ring";
/** Filled with the component's `color`, or the text color without one. */
export const accent = "bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))";
export const quiet = "bg-foreground/8 text-foreground hover:bg-foreground/14";
export const button = `inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-medium whitespace-nowrap transition select-none active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none [&_svg]:size-4 ${focusRing}`;
export const iconButton = `grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 ${focusRing}`;
export const thinScroll = "overscroll-contain [scrollbar-color:color-mix(in_oklab,var(--foreground)_25%,transparent)_transparent] [scrollbar-width:thin]";
export const card = "border border-border bg-card text-card-foreground";
export const glass = "border border-foreground/15 bg-card/60 text-card-foreground shadow-xl shadow-black/15 backdrop-blur-xl";
/** Solid, which the gooey filter needs. */
export const blob = "bg-[color-mix(in_oklab,var(--foreground)_9%,var(--card))]";
/** What a component sits on: see-through with glass, and solid otherwise. */
export const boxOf = (variant: string) => `rounded-2xl ${variant === "glass" ? glass : card}`;
