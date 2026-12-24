"use client";

import { Check, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { ContextMenu as Primitive } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { tint } from "@/registry/mei/tint/tint";

/**
 * default: a panel that springs from the pointer.
 * gooey: a liquid drop that spreads into the menu.
 * cascade: rows that tumble down one after the other.
 * radial: round buttons in a circle around the pointer. Best with three to eight items that have icons.
 * glass: a see-through panel.
 */
export type ContextMenuVariant = "default" | "gooey" | "cascade" | "radial" | "glass";

export type ContextMenuItem =
  | "separator"
  | {
      label: string;
      icon?: React.ReactNode;
      /** Shown at the end of the row. It is only a hint: listen for the keys yourself. */
      shortcut?: string;
      onSelect?: () => void;
      /** Makes it an item that is on or off. */
      checked?: boolean;
      disabled?: boolean;
      /** Red, for something that can't be undone. */
      danger?: boolean;
      /** A menu that opens beside it. `radial` leaves these items out. */
      items?: ContextMenuItem[];
    };

export type ContextMenuProps = {
  items: ContextMenuItem[];
  /** The area to right-click, or to press and hold on a touch screen. */
  children: React.ReactNode;
  variant?: ContextMenuVariant;
  /** Any CSS color for the item under the pointer. Its text turns black or white to suit. */
  color?: string;
  /** Merged onto the area. */
  className?: string;
  /** Merged onto the menu. */
  menuClassName?: string;
};
type Entry = Exclude<ContextMenuItem, "separator">;

const still = { duration: 0 };
const spring = { type: "spring" as const, stiffness: 520, damping: 32 };
const origin = "origin-(--radix-context-menu-content-transform-origin)";

function Row({ item, variant, i, lit, setLit, glow, color }: { item: Entry; variant: ContextMenuVariant; i: number; lit: boolean; setLit: (on: boolean) => void; glow: string; color?: string }) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const cascade = variant === "cascade";
  const shared = {
    disabled: item.disabled,
    textValue: item.label,
    onFocus: () => setLit(true),
    onBlur: () => setLit(false),
    className: cn(
      "relative flex h-9 cursor-default items-center gap-2.5 rounded-lg px-2.5 text-sm outline-none select-none data-disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0",
      item.danger && "text-destructive",
      (lit || open) && !item.danger && "text-(--tint-ink,inherit)",
    ),
  };
  const inside = (
    <>
      {(lit || open) && <motion.span aria-hidden layoutId={reduce ? undefined : glow} transition={spring} className={cn("absolute inset-0 rounded-lg", item.danger ? "bg-destructive/15" : "bg-(--tint,color-mix(in_oklab,var(--foreground)_10%,transparent))")} />}
      <span aria-hidden className={cn("relative flex w-4 justify-center", !(lit || open) && !item.danger && "text-muted-foreground")}>
        {item.checked === undefined ? item.icon : <motion.span initial={false} animate={{ scale: item.checked ? 1 : 0 }} className="flex"><Check /></motion.span>}
      </span>
      <span className="relative flex-1 pr-4 whitespace-nowrap">{item.label}</span>
      {item.shortcut && <span className="relative text-xs tracking-wide opacity-60">{item.shortcut}</span>}
      {item.items && <motion.span aria-hidden className="relative flex opacity-60" animate={{ x: open && !reduce ? 3 : 0 }}><ChevronRight /></motion.span>}
    </>
  );
  const row = item.items ? (
    <Primitive.Sub open={open} onOpenChange={setOpen}>
      <Primitive.SubTrigger {...shared}>{inside}</Primitive.SubTrigger>
      <AnimatePresence>
        {open && (
          <Primitive.Portal forceMount>
            <Primitive.SubContent forceMount asChild sideOffset={14} /* from the row, which is 7px inside the panel */ alignOffset={-6} collisionPadding={8}>
              <Panel items={item.items} variant={variant} color={color} />
            </Primitive.SubContent>
          </Primitive.Portal>
        )}
      </AnimatePresence>
    </Primitive.Sub>
  ) : item.checked !== undefined ? (
    <Primitive.CheckboxItem {...shared} checked={item.checked} onCheckedChange={() => item.onSelect?.()}>{inside}</Primitive.CheckboxItem>
  ) : (
    <Primitive.Item {...shared} onSelect={() => item.onSelect?.()}>{inside}</Primitive.Item>
  );
  const from = cascade ? { opacity: 0, rotateX: -80, y: -10 } : { opacity: 0, y: variant === "gooey" ? 8 : 0 };
  return (
    <motion.div
      initial={reduce ? false : from}
      animate={{ opacity: 1, rotateX: 0, y: 0 }}
      transition={{ ...spring, damping: cascade ? 20 : 32, delay: cascade ? i * 0.045 : variant === "gooey" ? 0.12 + i * 0.03 : 0 }}
      style={cascade ? { transformOrigin: "50% 0%", transformPerspective: 500 } : undefined}
    >
      {row}
    </motion.div>
  );
}

/** Radix hands its own props and ref to this, so they are passed on. */
function Panel({ items, variant, color, className, ...radix }: Pick<ContextMenuProps, "items" | "color" | "className"> & { variant: ContextMenuVariant } & Omit<React.ComponentProps<typeof motion.div>, "children">) {
  const id = useId();
  const reduce = useReducedMotion();
  const [lit, setLit] = useState<number | null>(null);
  const gooey = variant === "gooey" && !reduce;
  return (
    <motion.div
      {...radix}
      style={{ ...radix.style, ...tint(color) }}
      initial={reduce || gooey ? { opacity: gooey ? 1 : 0 } : { opacity: 0, scale: variant === "cascade" ? 1 : 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: reduce ? 1 : 0.92, transition: { duration: reduce ? 0 : 0.12 } }}
      transition={reduce ? still : { ...spring, damping: 26, opacity: { duration: 0.1 } }}
      className={cn(
        "z-50 min-w-52 rounded-2xl p-1.5 text-popover-foreground outline-none",
        origin,
        !gooey && "border border-border bg-popover shadow-2xl shadow-black/40",
        variant === "glass" && "border-foreground/15 bg-[color-mix(in_oklab,var(--popover)_60%,transparent)] backdrop-blur-xl",
        className,
      )}
    >
      {gooey && (
        <>
          <Goo id={id} blur={8} />
          {/* one runs ahead sideways, the other downwards, and they melt into one panel */}
          <span aria-hidden className="absolute inset-0 drop-shadow-2xl">
            <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
              {[[0.12, 0], [0, 0.1]].map(([x, y], i) => (
                <motion.span key={i} className={cn("absolute inset-0 rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_8%,var(--popover))]", origin)} initial={{ scaleX: 0.08, scaleY: 0.08 }} animate={{ scaleX: 1, scaleY: 1 }} transition={{ scaleX: { type: "spring", stiffness: 260, damping: 17, delay: x }, scaleY: { type: "spring", stiffness: 260, damping: 17, delay: y } }} />
              ))}
            </span>
          </span>
        </>
      )}
      {items.map((item, i) => (item === "separator" ? <Primitive.Separator key={i} asChild>
          <motion.div className="relative mx-2 my-1.5 h-px bg-border" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: variant === "gooey" || variant === "cascade" ? i * 0.045 : 0 }} />
        </Primitive.Separator> : <Row key={i} i={i} item={item} variant={variant} color={color} glow={id} lit={lit === i} setLit={(on) => setLit((now) => (on ? i : now === i ? null : now))} />))}
    </motion.div>
  );
}

function Radial({ items, at, color, className }: { items: Entry[]; at: { x: number; y: number }; color?: string; className?: string }) {
  const reduce = useReducedMotion();
  const [lit, setLit] = useState<number | null>(null);
  const reach = Math.max(76, items.length * 13);
  // pushed in from the edges of the window, so every button can be reached
  const push = (value: number, room: number) => Math.max(0, reach + 36 - value) - Math.max(0, value - (room - reach - 36));
  return (
    <div style={tint(color)} className="absolute top-0 left-0 size-0 text-popover-foreground">
      <div className="absolute" style={{ left: push(at.x, window.innerWidth), top: push(at.y, window.innerHeight) }}>
        <motion.span
          aria-hidden
          initial={{ scale: reduce ? 1 : 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: reduce ? 1 : 0.4, opacity: 0, transition: { duration: 0.12 } }}
          transition={reduce ? still : spring}
          style={{ width: reach * 1.12, height: reach * 1.12, marginLeft: reach * -0.56, marginTop: reach * -0.56 }}
          className={cn("absolute grid place-items-center rounded-full border border-border bg-popover/80 p-2 text-center text-xs font-medium shadow-2xl shadow-black/40 backdrop-blur-xl", className)}
        >
          {lit === null ? <span className="size-1.5 rounded-full bg-muted-foreground" /> : items[lit].label}
        </motion.span>
        {items.map((item, i) => {
          const angle = (i / items.length) * Math.PI * 2 - Math.PI / 2;
          const x = Math.cos(angle) * reach;
          const y = Math.sin(angle) * reach;
          const on = lit === i;
          return (
            <motion.div
              key={i}
              className="absolute"
              initial={reduce ? { x, y, opacity: 0 } : { x: 0, y: 0, scale: 0.2, opacity: 0 }}
              animate={{ x, y, scale: 1, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { x: x * 0.4, y: y * 0.4, scale: 0.3, opacity: 0, transition: { duration: 0.14 } }}
              transition={reduce ? still : { type: "spring", stiffness: 420, damping: 22, delay: i * 0.025 }}
            >
              <Primitive.Item
                disabled={item.disabled}
                textValue={item.label}
                aria-label={item.label}
                onFocus={() => setLit(i)}
                onBlur={() => setLit((now) => (now === i ? null : now))}
                onSelect={() => item.onSelect?.()}
                className={cn(
                  "-mt-6 -ml-6 flex size-12 cursor-default items-center justify-center rounded-full border border-border bg-popover text-base font-semibold shadow-lg shadow-black/30 outline-none transition-[scale,background-color,color] duration-200 data-disabled:opacity-40 motion-reduce:transition-none [&_svg]:size-5",
                  item.danger && "text-destructive",
                  on && "scale-120",
                  on && (item.danger ? "bg-[color-mix(in_oklab,var(--destructive)_25%,var(--popover))]" : "bg-(--tint,var(--foreground)) text-(--tint-ink,var(--background))"),
                )}
              >
                {item.icon ?? item.label[0]}
              </Primitive.Item>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/** A menu on right-click, on press and hold, and on the keyboard's menu key. */
export function ContextMenu({ items, children, variant = "default", color, className, menuClassName }: ContextMenuProps) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState({ x: 0, y: 0 });
  const note = (e: React.MouseEvent) => setAt({ x: e.clientX, y: e.clientY });
  return (
    <Primitive.Root onOpenChange={setOpen}>
      <Primitive.Trigger asChild>
        <div onPointerDown={note} onContextMenu={note} className={cn("[-webkit-touch-callout:none]", className)}>{children}</div>
      </Primitive.Trigger>
      <AnimatePresence>
        {open && (
          <Primitive.Portal forceMount key="menu">
            {variant === "radial" ? (
              <Primitive.Content forceMount avoidCollisions={false} className="z-50 outline-none">
                <Radial items={items.filter((item): item is Entry => item !== "separator" && !item.items)} at={at} color={color} className={menuClassName} />
              </Primitive.Content>
            ) : (
              <Primitive.Content forceMount asChild collisionPadding={8}>
                <Panel items={items} variant={variant} color={color} className={menuClassName} />
              </Primitive.Content>
            )}
          </Primitive.Portal>
        )}
      </AnimatePresence>
    </Primitive.Root>
  );
}
