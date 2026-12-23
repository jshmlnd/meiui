"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export type GithubStarButtonProps = {
  /** Star count excluding this user's star. */
  count: number;
  starred?: boolean;
  defaultStarred?: boolean;
  onStarredChange?: (starred: boolean) => void;
  href?: string;
  label?: string;
  className?: string;
};

// One character slot. `roll` = same digit count as before, so only changed slots move;
// otherwise a plain crossfade. `custom` carries the live direction into the exiting child.
const roll = {
  enter: ({ dir, roll, reduce }: SlotCtx) => ({ y: reduce || !roll ? 0 : `${dir * 100}%`, opacity: 0 }),
  in: { y: 0, opacity: 1 },
  exit: ({ dir, roll, reduce }: SlotCtx) => ({ y: reduce || !roll ? 0 : `${-dir * 100}%`, opacity: 0 }),
};
type SlotCtx = { dir: 1 | -1; roll: boolean; reduce: boolean };

function Slot({ char, ready, ...ctx }: SlotCtx & { char: string; ready: boolean }) {
  const t = ctx.reduce ? { duration: 0 } : { duration: 0.25, ease: [0.22, 1, 0.36, 1] as const };
  return (
    <motion.span
      className="relative inline-block overflow-hidden"
      initial={ready ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={t}
    >
      <AnimatePresence initial={false} mode="popLayout" custom={ctx}>
        <motion.span
          key={char}
          custom={ctx}
          className="inline-block"
          variants={roll}
          initial="enter"
          animate="in"
          exit="exit"
          transition={t}
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

export function GithubStarButton({
  count,
  starred: starredProp,
  defaultStarred = false,
  onStarredChange,
  href,
  label = "Star on GitHub",
  className,
}: GithubStarButtonProps) {
  const reduce = !!useReducedMotion();
  const [inner, setInner] = React.useState(defaultStarred);
  const [burst, setBurst] = React.useState(0);
  const starred = starredProp ?? inner;
  const total = count + (starred ? 1 : 0);
  const text = total.toLocaleString("en-US");

  // Direction/length change derived from the previous total (state pair, not a ref read in render).
  const [last, setLast] = React.useState({ total, len: text.length, dir: 1 as 1 | -1, roll: true });
  if (total !== last.total) {
    setLast({ total, len: text.length, dir: total > last.total ? 1 : -1, roll: text.length === last.len });
  }
  const { dir, roll: rolling } = last;
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => setReady(true), []); // slots mounted after load fade in

  const toggle = () => {
    const next = !starred;
    if (starredProp === undefined) setInner(next);
    onStarredChange?.(next);
    // Decided from the requested state, so a controlled parent that ignores it still gets the link opened.
    if (next) {
      setBurst((b) => b + 1);
      if (href) window.open(href, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <button
      type="button"
      aria-pressed={starred}
      onClick={toggle}
      className={cn(
        "inline-flex items-center gap-3 rounded-full border border-border bg-card px-5 py-3 text-base font-semibold text-foreground outline-none transition-colors motion-reduce:transition-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <span className="relative flex size-6 items-center justify-center" aria-hidden>
        {!reduce && burst > 0 && (
          <motion.span
            key={burst}
            data-burst
            className="absolute inset-0 rounded-full border-2 border-[#FACC15]"
            initial={{ scale: 0.6, opacity: 0.8 }}
            animate={{ scale: 2, opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            onAnimationComplete={() => setBurst(0)}
          />
        )}
        <motion.span
          animate={reduce ? { scale: 1 } : { scale: starred ? [1, 1.35, 1] : 1 }}
          transition={reduce ? { duration: 0 } : { duration: 0.35 }}
          className="flex"
        >
          <Star className="size-6" style={starred ? { color: "#FACC15", fill: "#FACC15" } : undefined} />
        </motion.span>
      </span>
      <span>{label}</span>
      <span className="rounded-full bg-muted px-2.5 py-0.5 text-sm font-medium tabular-nums text-muted-foreground">
        <span className="sr-only">, {text} stars</span>
        <span aria-hidden className="relative inline-flex" data-dir={dir} data-roll={rolling}>
          <AnimatePresence initial={false} mode="popLayout">
            {text.split("").map((ch, i) => (
              <Slot key={text.length - i} char={ch} ready={ready} dir={dir} roll={rolling} reduce={reduce} />
            ))}
          </AnimatePresence>
        </span>
      </span>
    </button>
  );
}
