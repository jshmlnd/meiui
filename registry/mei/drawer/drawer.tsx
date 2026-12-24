"use client";

import { X } from "lucide-react";
import { animate, AnimatePresence, motion, useMotionValue, usePresence, useSpring, useTransform, useVelocity, type PanInfo } from "motion/react";
import { Dialog } from "radix-ui";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { paint } from "@/registry/mei/tint/tint";

/**
 * default: a panel along the edge of the window.
 * float: a rounded card a little away from the edge.
 * elastic: its edge bends like rubber as it moves.
 * swing: it opens like a door.
 * glass: see-through, with what is behind it blurred.
 */
export type DrawerVariant = "default" | "float" | "elastic" | "swing" | "glass";
export type DrawerSide = "left" | "right" | "top" | "bottom";

export type DrawerProps = {
  title: string;
  description?: string;
  children?: React.ReactNode;
  /** The button that opens it. Leave it out when you control `open` yourself. */
  trigger?: React.ReactNode;
  /** Stays in view under the content. Wrap a button in DrawerClose to close the drawer with it. */
  footer?: React.ReactNode;
  variant?: DrawerVariant;
  side?: DrawerSide;
  /** Width in px for left and right, the most it may be high for top and bottom. It never gets larger than the window. */
  size?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Any CSS color for the panel. Its text turns black or white to suit. */
  color?: string;
  /** Merged onto the panel. */
  className?: string;
};

export const DrawerClose = Dialog.Close;

const ROOM = 80; // px the rubber edge may bend past the panel
const spring = { type: "spring" as const, stiffness: 330, damping: 36 };

const places: Record<DrawerSide, string> = {
  left: "inset-y-0 left-0 h-dvh",
  right: "inset-y-0 right-0 h-dvh",
  top: "inset-x-0 top-0 w-screen",
  bottom: "inset-x-0 bottom-0 w-screen",
};
const floating: Record<DrawerSide, string> = {
  left: "inset-y-3 left-3",
  right: "inset-y-3 right-3",
  top: "inset-x-3 top-3 mx-auto max-w-2xl",
  bottom: "inset-x-3 bottom-3 mx-auto max-w-2xl",
};
const edges: Record<DrawerSide, string> = { left: "border-r", right: "border-l", top: "border-b rounded-b-3xl", bottom: "border-t rounded-t-3xl" };

function Panel({ title, description, children, footer, variant = "default", side = "right", size = 400, color, className, close }: DrawerProps & { close: () => void }) {
  const reduce = useReducedMotion();
  const [present, gone] = usePresence();
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const upright = side === "left" || side === "right"; // moves sideways
  const away = side === "left" || side === "top" ? -1 : 1;

  const at = useMotionValue(0); // px it is still from being open
  const full = useMotionValue(1); // px it has to go
  const shift = useTransform(at, (v) => v * away);
  const veil = useTransform(() => Math.max(0, 1 - at.get() / full.get()));
  const turn = useTransform(() => (at.get() / full.get()) * 85 * (side === "right" || side === "top" ? 1 : -1));
  // the middle of the edge lags behind, then swings back
  const bend = useSpring(useTransform(useVelocity(at), [-3500, 3500], [-62, 62]), { stiffness: 210, damping: 9 });

  useLayoutEffect(() => {
    const el = ref.current!;
    const margin = variant === "float" ? 32 : 0;
    full.jump((upright ? el.offsetWidth : el.offsetHeight) + margin);
    at.jump(full.get());
  }, [at, full, upright, variant]);
  useEffect(() => {
    const el = ref.current!;
    const observer = new ResizeObserver(() => setBox({ width: el.offsetWidth, height: el.offsetHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const run = animate(at, present ? 0 : full.get(), reduce ? { duration: 0 } : present ? spring : { type: "spring", stiffness: 420, damping: 46 });
    if (!present) run.then(gone);
    return () => run.stop();
  }, [present, gone, at, full, reduce]);

  const along = (point: PanInfo["offset"]) => (upright ? point.x : point.y) * away;
  const drag = {
    onPan: (_: PointerEvent, info: PanInfo) => at.set(Math.max(0, along(info.offset))),
    onPanEnd: (_: PointerEvent, info: PanInfo) => {
      if (along(info.velocity) > 500 || at.get() > full.get() * 0.35) close();
      else animate(at, 0, reduce ? { duration: 0 } : spring);
    },
  };

  const { width: w, height: h } = box;
  const outline = useTransform(bend, (b) =>
    ({
      right: `M${ROOM} 0Q${ROOM - b} ${h / 2} ${ROOM} ${h}H${w + ROOM}V0Z`,
      left: `M${w} 0Q${w + b} ${h / 2} ${w} ${h}H0V0Z`,
      bottom: `M0 ${ROOM}Q${w / 2} ${ROOM - b} ${w} ${ROOM}V${h + ROOM}H0Z`,
      top: `M0 ${h}Q${w / 2} ${h + b} ${w} ${h}V0H0Z`,
    })[side],
  );

  const ride = useTransform(bend, (b) => (b / -2) * away); // keeps the handle on the bent edge

  const elastic = variant === "elastic" && !reduce;
  const swing = variant === "swing" && !reduce;
  const float = variant === "float";
  const grip = <span aria-hidden className={cn("block rounded-full bg-[color-mix(in_oklab,var(--foreground)_25%,transparent)]", upright ? "h-10 w-1" : "h-1 w-10")} />;
  // on the side it is pulled away from
  const handle = <motion.div {...drag} data-drawer-handle style={elastic ? { [upright ? "x" : "y"]: ride } : undefined} className={cn("flex shrink-0 cursor-grab select-none touch-none items-center justify-center active:cursor-grabbing", upright ? "w-5" : "h-6")}>{grip}</motion.div>;

  return (
    <>
      <Dialog.Overlay forceMount asChild>
        <motion.div style={{ opacity: veil }} className="fixed inset-0 z-50 bg-black/55" />
      </Dialog.Overlay>
      <Dialog.Content forceMount asChild {...(!description && { "aria-describedby": undefined })}>
        <motion.div
          ref={ref}
          style={{
            ...paint(color),
            ...(upright ? { width: size, x: swing ? 0 : shift } : { maxHeight: `min(${size}px, 90dvh)`, y: swing ? 0 : shift }),
            ...(swing && { [upright ? "rotateY" : "rotateX"]: turn, transformPerspective: 1100, transformOrigin: { left: "0% 50%", right: "100% 50%", top: "50% 0%", bottom: "50% 100%" }[side] }),
          }}
          className={cn(
            "fixed z-50 flex text-card-foreground outline-none",
            { left: "flex-row", right: "flex-row-reverse", top: "flex-col", bottom: "flex-col-reverse" }[side],
            upright && "max-w-[calc(100vw-2.5rem)]",
            float ? cn(floating[side], "rounded-3xl border border-border bg-card shadow-2xl") : places[side],
            !float && !elastic && cn("border-border bg-card shadow-2xl", edges[side]),
            variant === "glass" && "bg-[color-mix(in_oklab,var(--card)_62%,transparent)] backdrop-blur-2xl",
            className,
          )}
        >
          {elastic && (
            <svg aria-hidden className="pointer-events-none absolute overflow-visible" style={{ width: w + (upright ? ROOM : 0), height: h + (upright ? 0 : ROOM), left: side === "right" ? -ROOM : 0, top: side === "bottom" ? -ROOM : 0 }}>
              <motion.path d={outline} className="fill-card stroke-border" />
            </svg>
          )}
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
            <div className={cn("flex items-start gap-4 pt-6 pb-4", upright ? (side === "right" ? "pr-5 pl-1" : "pr-1 pl-6") : "px-6")}>
              <div className="grid min-w-0 flex-1 gap-1">
                <Dialog.Title className="text-lg font-semibold tracking-tight">{title}</Dialog.Title>
                {description && <Dialog.Description className="text-sm text-pretty text-muted-foreground">{description}</Dialog.Description>}
              </div>
              <Dialog.Close aria-label="Close" className="relative flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none transition-colors before:absolute before:-inset-1.5 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
                <X aria-hidden className="size-4" />
              </Dialog.Close>
            </div>
            <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6", upright ? (side === "right" ? "pr-5 pl-1" : "pr-1 pl-6") : "px-6")}>{children}</div>
            {footer && <div className={cn("flex shrink-0 justify-end gap-2 border-t border-border py-4", upright ? (side === "right" ? "pr-5 pl-1" : "pr-1 pl-6") : "px-6")}>{footer}</div>}
          </div>
          {handle}
        </motion.div>
      </Dialog.Content>
    </>
  );
}

/** A panel that comes in from an edge of the window. Pull it by its handle to close it. */
export function Drawer({ trigger, open, defaultOpen = false, onOpenChange, ...panel }: DrawerProps) {
  const [inner, setInner] = useState(defaultOpen);
  const shown = open ?? inner;
  const change = (next: boolean) => {
    setInner(next);
    onOpenChange?.(next);
  };
  return (
    <Dialog.Root open={shown} onOpenChange={change}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <AnimatePresence>
        {shown && (
          <Dialog.Portal forceMount key="drawer">
            <Panel {...panel} close={() => change(false)} />
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
