"use client";

import { AnimatePresence, motion } from "motion/react";
import { ContextMenu as Primitive } from "radix-ui";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { MenuPanel, type MenuEntry, type MenuItem } from "@/registry/mei/menu-panel/menu-panel";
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

export type ContextMenuItem = MenuItem;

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

const still = { duration: 0 };
const spring = { type: "spring" as const, stiffness: 520, damping: 32 };

function Radial({ items, at, color, className }: { items: MenuEntry[]; at: { x: number; y: number }; color?: string; className?: string }) {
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
                <Radial items={items.filter((item): item is MenuEntry => item !== "separator" && !item.items)} at={at} color={color} className={menuClassName} />
              </Primitive.Content>
            ) : (
              <Primitive.Content forceMount asChild collisionPadding={8}>
                <MenuPanel parts={Primitive} items={items} variant={variant} color={color} className={menuClassName} />
              </Primitive.Content>
            )}
          </Primitive.Portal>
        )}
      </AnimatePresence>
    </Primitive.Root>
  );
}
