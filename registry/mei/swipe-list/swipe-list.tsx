"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Archive, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type SwipeItem = { id: string; title: string; subtitle?: string; meta?: string; icon?: React.ReactNode };

const OPEN = -160;

// true when dark text reads better on this #rgb / #rrggbb colour (WCAG relative luminance)
export function isLightColor(hex: string) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.25;
}

export type SwipeListVariant = "filled" | "outline" | "card" | "gradient" | "tinted";

// a user colour recolours each variant (all opaque: the action buttons sit behind the row)
function rowTint(variant: SwipeListVariant, c: string): React.CSSProperties {
  const ring = { "--tw-ring-color": variant === "tinted" ? `color-mix(in oklab, ${c} 40%, transparent)` : c } as React.CSSProperties;
  switch (variant) {
    case "outline": return { backgroundColor: `color-mix(in oklab, ${c} 10%, var(--background))`, ...ring };
    case "tinted": return { backgroundColor: `color-mix(in oklab, ${c} 22%, var(--background))`, ...ring };
    case "gradient": return { backgroundColor: c, backgroundImage: `linear-gradient(to bottom right, ${c}, color-mix(in oklab, ${c} 55%, black))` };
    default: return { backgroundColor: c };
  }
}

// every row background must be opaque: the action buttons sit behind the row
const rowStyles: Record<SwipeListVariant, string> = {
  filled: "bg-muted",
  outline: "bg-background ring-1 ring-border",
  card: "bg-card ring-1 ring-border shadow-lg shadow-black/30",
  gradient: "bg-gradient-to-br from-muted via-muted to-background ring-1 ring-border",
  tinted: "bg-[color-mix(in_oklab,#3B82F6_22%,var(--background))] ring-1 ring-[#3B82F6]/30",
};

function Row({
  item,
  open,
  onOpenChange,
  onArchive,
  onDelete,
  archiveLabel,
  deleteLabel,
  reduce,
  variant,
  background,
  showIcons,
  registerRow,
  onAction,
}: {
  item: SwipeItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onArchive?: (item: SwipeItem) => void;
  onDelete?: (item: SwipeItem) => void;
  archiveLabel: string;
  deleteLabel: string;
  reduce: boolean;
  variant: SwipeListVariant;
  background?: string;
  showIcons: boolean;
  registerRow: (id: string, el: HTMLDivElement | null) => void;
  onAction: (item: SwipeItem) => void;
}) {
  const hintId = useId();
  const rowEl = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 500, damping: 40 };
  // follows openId, so opening another row closes this one
  useEffect(() => {
    animate(x, open ? OPEN : 0, reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 });
  }, [open, reduce, x]);
  const settle = (next: boolean) => {
    // a short drag released while closed doesn't change `open`, so spring back here too
    animate(x, next ? OPEN : 0, spring);
    onOpenChange(next);
  };
  const act = (cb?: (item: SwipeItem) => void) => () => {
    onAction(item); // moves focus off the row before the consumer removes it
    cb?.(item);
    settle(false);
  };
  // hidden until the row moves so the buttons never peek past its rounded corners
  const actionsOpacity = useTransform(x, [0, -16], [0, 1]);
  const tab = open ? 0 : -1;

  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, height: 0, scale: 0.92 }}
      animate={{ opacity: 1, height: "auto", scale: 1, transition: reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 26 } }}
      exit={{ opacity: 0, height: 0, transition: reduce ? { duration: 0 } : { duration: 0.25 } }}
      className="overflow-hidden"
    >
      <div className="pb-3">
        <div className="relative rounded-2xl">
      <motion.div
        ref={(el) => {
          rowEl.current = el;
          return registerRow(item.id, el);
        }}
        role="group"
        tabIndex={0}
        aria-label={item.title}
        aria-describedby={hintId}
        drag="x"
        dragConstraints={{ left: OPEN, right: 0 }}
        dragElastic={0.05}
        style={background ? { x, ...rowTint(variant, background) } : { x }}
        onDragEnd={(_, info) => settle(x.get() < OPEN / 2 || info.velocity.x < -500)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") settle(true);
          else if (e.key === "ArrowRight" || e.key === "Escape") settle(false);
          else return;
          e.preventDefault();
        }}
        // outline and tinted mix the colour into the page background, so only the solid variants flip the text
        data-tone={background && (variant === "filled" || variant === "card" || variant === "gradient") ? (isLightColor(background) ? "light" : "dark") : undefined}
        className={cn("group relative z-10 flex cursor-grab ring-inset items-center gap-3 rounded-2xl p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing", rowStyles[variant])}
      >
        <span id={hintId} className="sr-only">Press Left Arrow for actions</span>
        {showIcons && <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-background/50 text-foreground group-data-[tone=light]:bg-black/10 group-data-[tone=light]:text-neutral-950 group-data-[tone=dark]:bg-white/15 group-data-[tone=dark]:text-white [&_svg]:size-5">{item.icon}</span>}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-foreground group-data-[tone=light]:text-neutral-950 group-data-[tone=dark]:text-white">{item.title}</span>
          {item.subtitle && <span className="block truncate text-xs text-muted-foreground group-data-[tone=light]:text-neutral-950/70 group-data-[tone=dark]:text-white/80">{item.subtitle}</span>}
        </span>
        {item.meta && <span className="shrink-0 text-xs text-muted-foreground group-data-[tone=light]:text-neutral-950/70 group-data-[tone=dark]:text-white/80">{item.meta}</span>}
      </motion.div>
      <motion.div
        style={{ opacity: actionsOpacity }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "Escape") return;
          e.preventDefault();
          settle(false);
          rowEl.current?.focus();
        }}
        className="absolute inset-y-0 right-0 flex w-40 gap-2 pl-2"
      >
        <button
          type="button"
          tabIndex={tab}
          onClick={act(onArchive)}
          className="flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl bg-accent text-xs font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <Archive className="size-5" aria-hidden />
          {archiveLabel}
        </button>
        <button
          type="button"
          tabIndex={tab}
          onClick={act(onDelete)}
          className="flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl bg-destructive text-xs font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <Trash2 className="size-5" aria-hidden />
          {deleteLabel}
        </button>
      </motion.div>
        </div>
      </div>
    </motion.li>
  );
}

export function SwipeList({
  items,
  onArchive,
  onDelete,
  archiveLabel = "Archive",
  deleteLabel = "Delete",
  variant = "filled",
  background,
  showIcons = true,
  className,
}: {
  items: SwipeItem[];
  onArchive?: (item: SwipeItem) => void;
  onDelete?: (item: SwipeItem) => void;
  archiveLabel?: string;
  deleteLabel?: string;
  /** Row background: filled, outline, card (with shadow), gradient or tinted (blue). All opaque. */
  variant?: SwipeListVariant;
  /** Recolours the chosen variant (#rrggbb, opaque). Text flips to dark on light colours. Omit for the theme colours. */
  background?: string;
  /** Show each item's icon tile. */
  showIcons?: boolean;
  className?: string;
}) {
  const reduce = !!useReducedMotion();
  const list = useRef<HTMLUListElement>(null);
  const rows = useRef(new Map<string, HTMLDivElement>());
  const registerRow = (id: string, el: HTMLDivElement | null) => {
    if (el) rows.current.set(id, el);
    else rows.current.delete(id);
  };
  const moveFocusFrom = (item: SwipeItem) => {
    const i = items.findIndex((it) => it.id === item.id);
    const next = items[i + 1] ?? items[i - 1];
    (next ? rows.current.get(next.id) : list.current)?.focus();
  };
  const [openId, setOpenId] = useState<string | null>(null);
  // a removed open row can't leave another row (or its own return) stuck open
  const [prevItems, setPrevItems] = useState(items);
  if (prevItems !== items) {
    setPrevItems(items);
    if (openId !== null && !items.some((i) => i.id === openId)) setOpenId(null);
  }
  return (
    <ul ref={list}
      tabIndex={-1}
      className={cn("relative flex w-full flex-col outline-none", className)}>
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <Row
            key={item.id}
            item={item}
            open={openId === item.id}
            onOpenChange={(o) => setOpenId((cur) => (o ? item.id : cur === item.id ? null : cur))}
            onArchive={onArchive}
            onDelete={onDelete}
            archiveLabel={archiveLabel}
            deleteLabel={deleteLabel}
            reduce={reduce}
            variant={variant}
            background={background}
            showIcons={showIcons}
            registerRow={registerRow}
            onAction={moveFocusFrom}
          />
        ))}
      </AnimatePresence>
    </ul>
  );
}
