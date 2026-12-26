"use client";

import { Check, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ContextMenu } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

export type MenuPanelVariant = "default" | "gooey" | "cascade" | "glass";

export type MenuItem =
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
      /** A menu that opens beside it. */
      items?: MenuItem[];
    };
export type MenuEntry = Exclude<MenuItem, "separator">;
/** The Radix menu it is part of: ContextMenu, Menubar or DropdownMenu. */
export type MenuParts = Pick<typeof ContextMenu, "Item" | "CheckboxItem" | "Sub" | "SubTrigger" | "SubContent" | "Portal" | "Separator">;

const still = { duration: 0 };
const spring = { type: "spring" as const, stiffness: 520, damping: 32 };
const origin = "origin-[var(--radix-context-menu-content-transform-origin,var(--radix-menubar-content-transform-origin,var(--radix-dropdown-menu-content-transform-origin)))]";

function Row({ parts: Primitive, item, variant, i, lit, setLit, glow, color, size }: { parts: MenuParts; item: MenuEntry; variant: MenuPanelVariant; i: number; lit: boolean; setLit: (on: boolean) => void; glow: string; color?: string; size?: Size }) {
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
              <MenuPanel parts={Primitive} items={item.items} variant={variant} color={color} size={size} />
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

/** The rows of a menu. Radix hands its own props and ref to this, so they are passed on. */
export function MenuPanel({ parts: Primitive, items, variant = "default", from = 0, color, size, className, ...radix }: { parts: MenuParts; items: MenuItem[]; variant?: MenuPanelVariant; /** Slides in from the left (-1) or the right (1). */ from?: number; color?: string; size?: Size; className?: string } & Omit<React.ComponentProps<typeof motion.div>, "children">) {
  const id = useId();
  const reduce = useReducedMotion();
  const [lit, setLit] = useState<number | null>(null);
  const gooey = variant === "gooey" && !reduce;
  return (
    <motion.div
      {...radix}
      style={{ ...radix.style, ...tint(color), ...sized(size) }}
      initial={reduce || gooey ? { opacity: gooey ? 1 : 0 } : { opacity: 0, x: from * 28, scale: variant === "cascade" || from ? 1 : 0.7 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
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
        </Primitive.Separator> : <Row key={i} parts={Primitive} i={i} item={item} variant={variant} color={color} size={size} glow={id} lit={lit === i} setLit={(on) => setLit((now) => (on ? i : now === i ? null : now))} />))}
    </motion.div>
  );
}
