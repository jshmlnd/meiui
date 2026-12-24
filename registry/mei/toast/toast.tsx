"use client";

import * as React from "react";
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Bell, CloudUpload, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { tint } from "@/registry/mei/tint/tint";

export type ToastVariant = "close" | "timer" | "confirm";
export type ToastPosition = "top-left" | "top" | "top-right" | "bottom-left" | "bottom" | "bottom-right";

export type ToastOptions = {
  /** Reusing the id of a toast that is showing updates it in place. */
  id?: string;
  /** `close` stays until closed, `timer` counts down, `confirm` waits for Accept or Decline. */
  variant?: ToastVariant;
  title: string;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  /** Any CSS color for the icon, the Accept button and the timer's ring. */
  color?: string;
  /** timer: ms before it leaves. Pauses while hovered, focused or in a hidden tab. */
  duration?: number;
  /** confirm: return a promise to show progress; reject it to show an error and keep the question open. */
  onAccept?: () => unknown;
  onDecline?: () => unknown;
  acceptLabel?: string;
  declineLabel?: string;
  /** confirm: title once answered. */
  acceptedLabel?: string;
  declinedLabel?: string;
  /** Called once it is gone, however it went. */
  onClose?: () => void;
};

export type PromiseToastOptions<T> = Pick<ToastOptions, "id" | "description" | "icon" | "color" | "duration" | "onClose"> & {
  /** Title while it runs. */
  loading: string;
  /** Title once it worked. A function gets what the promise returned. */
  success: string | ((value: T) => string);
  /** Title once it failed. A function gets the error. */
  error: string | ((error: unknown) => string);
};

type Phase = "idle" | "accepting" | "declining" | "failed" | "accepted" | "declined";
/** `run` marks which promise a toast is waiting for, so an older one under the same id can't answer for it. */
type Toast = Omit<ToastOptions, "variant"> & { id: string; variant: ToastVariant | "promise"; phase: Phase; run?: symbol };

// Lives outside React so toast() works from anywhere, and so an answer survives its toast being pushed out of view.
let toasts: Toast[] = [];
let count = 0;
const none: Toast[] = [];
const listeners = new Set<() => void>();
const save = (next: Toast[]) => {
  toasts = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const setPhase = (id: string, phase: Phase) => save(toasts.map((t) => (t.id === id ? { ...t, phase } : t)));

/** Shows a toast and returns its id. Needs one <Toaster /> on the page. */
export function toast({ id = `toast-${++count}`, variant = "close", ...options }: ToastOptions) {
  const old = toasts.find((t) => t.id === id);
  const next: Toast = { ...options, id, variant, phase: old?.variant === variant ? old.phase : "idle" };
  save(old ? toasts.map((t) => (t === old ? next : t)) : [...toasts, next]);
  return id;
}

/** Shows a spinner until the promise settles, then turns into a check or an X. Returns the toast's id. */
toast.promise = <T,>(work: Promise<T> | (() => Promise<T>), { id = `toast-${++count}`, loading, success, error, ...options }: PromiseToastOptions<T>) => {
  const run = Symbol();
  const next: Toast = { ...options, id, title: loading, variant: "promise", phase: "idle", run };
  save(toasts.some((t) => t.id === id) ? toasts.map((t) => (t.id === id ? next : t)) : [...toasts, next]);
  const settle = (phase: Phase, title: string) => save(toasts.map((t) => (t.run === run ? { ...t, phase, title } : t)));
  // started inside then(), so a function that throws right away counts as failed too
  Promise.resolve()
    .then(() => (typeof work === "function" ? work() : work))
    .then(
      (value) => settle("accepted", typeof success === "function" ? success(value) : success),
      (reason) => settle("declined", typeof error === "function" ? error(reason) : error),
    );
  return id;
};

/** Closes one toast, or all of them. */
toast.dismiss = (id?: string) => {
  const gone = toasts.filter((t) => id === undefined || t.id === id);
  if (!gone.length) return;
  save(toasts.filter((t) => !gone.includes(t)));
  gone.forEach((t) => t.onClose?.());
};

const spring = { type: "spring" as const, stiffness: 420, damping: 32 };
const pop = { type: "spring" as const, stiffness: 420, damping: 18 };
const still = { duration: 0 };
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Counts down from `duration`, holding while paused. Plain timers, so it also runs with reduced motion. */
function useCountdown(duration: number, paused: boolean, onEnd: () => void) {
  const [spent, setSpent] = React.useState(0);
  const left = Math.max(0, duration - spent);
  const over = left === 0;
  React.useEffect(() => {
    if (paused || over) return;
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const step = document.hidden ? 0 : now - last; // nobody is looking
      last = now;
      setSpent((s) => s + step);
    }, 100);
    return () => clearInterval(timer);
  }, [paused, over]);
  React.useEffect(() => {
    if (over) onEnd();
  }, [over, onEnd]);
  return left;
}

/** The ring that empties around the seconds left; hovering or focusing it turns the number into an X. */
function TimerButton({ duration, paused, onClose }: { duration: number; paused: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  const left = useCountdown(duration, paused, onClose);
  const seconds = Math.ceil(left / 1000);
  const round = 2 * Math.PI * 14;
  return (
    <button type="button" aria-label="Close" onClick={onClose} className={cn("group relative flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full", focusRing)}>
      <svg viewBox="0 0 32 32" fill="none" strokeWidth={2.5} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={16} cy={16} r={14} className="stroke-foreground/10" />
        <circle
          cx={16} cy={16} r={14} strokeLinecap="round" strokeDasharray={round} strokeDashoffset={round * (1 - left / duration)}
          className={cn("transition-[stroke-dashoffset,stroke] duration-100 ease-linear", left <= 3000 ? "stroke-[#EF4444]" : "stroke-[color:var(--tint,var(--foreground))]")}
        />
      </svg>
      <span aria-hidden className="relative flex h-4 items-center justify-center overflow-hidden text-xs font-semibold tabular-nums transition-[opacity,scale] group-hover:scale-50 group-hover:opacity-0 group-focus-visible:scale-50 group-focus-visible:opacity-0">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={seconds} initial={reduce ? false : { y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reduce ? 0 : 14, opacity: 0 }} transition={reduce ? still : { duration: 0.25 }}>
            {seconds}
          </motion.span>
        </AnimatePresence>
      </span>
      <X aria-hidden className="absolute size-3.5 scale-50 opacity-0 transition-[opacity,scale] group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100" />
    </button>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" aria-label="Close" onClick={onClose} className={cn("group flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", focusRing)}>
      <X aria-hidden className="size-4 transition-transform duration-300 group-hover:rotate-90 group-active:scale-75 motion-reduce:transition-none" />
    </button>
  );
}

/** The icon tile; an answer turns it into a check that draws itself, or an X that shakes its head. `loading` sends an arc around it, which closes and bursts once settled. */
function Badge({ phase, icon, loading = false }: { phase: Phase; icon: React.ReactNode; loading?: boolean }) {
  const reduce = useReducedMotion();
  const accepted = phase === "accepted";
  const answered = accepted || phase === "declined";
  const stroke = (d: string, delay: number) => (
    <motion.path key={d} d={d} initial={reduce ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={reduce ? still : { duration: 0.22, delay, ease: "easeOut" }} />
  );
  return (
    <span aria-hidden className="relative size-10 shrink-0">
      {loading && answered && !reduce && (
        <motion.span initial={{ scale: 1, opacity: 0.55 }} animate={{ scale: 2.1, opacity: 0 }} transition={{ duration: 0.6, ease: "easeOut" }} className={cn("absolute inset-0 rounded-full", accepted ? "bg-[#22C55E]" : "bg-[#EF4444]")} />
      )}
      <AnimatePresence initial={false}>
        {loading && !answered && (
          <motion.svg key="arc" viewBox="0 0 40 40" fill="none" strokeWidth={2.5} strokeLinecap="round" exit={{ opacity: 0, scale: reduce ? 1 : 0.6 }} transition={reduce ? still : { duration: 0.18 }} className="absolute inset-0 z-10">
            <circle cx={20} cy={20} r={18.75} className="stroke-foreground/10" />
            {/* turns with reduced motion too, only slower: it is what says "still working" */}
            <motion.circle
              cx={20} cy={20} r={18.75} pathLength={1} className="stroke-foreground"
              style={{ transformOrigin: "20px 20px", transformBox: "view-box" }}
              initial={{ strokeDasharray: "0.25 0.75" }}
              animate={{ rotate: 360, ...(!reduce && { strokeDasharray: ["0.12 0.88", "0.6 0.4", "0.12 0.88"] }) }}
              transition={{ rotate: { duration: reduce ? 4 : 0.9, repeat: Infinity, ease: "linear" }, strokeDasharray: { duration: 1.8, repeat: Infinity, ease: "easeInOut" } }}
            />
          </motion.svg>
        )}
        {answered ? (
          <motion.span
            key={phase}
            initial={reduce ? false : { scale: 0.4, opacity: 0 }}
            animate={reduce || accepted ? { scale: 1, opacity: 1 } : { scale: 1, opacity: 1, x: [0, -5, 5, -3, 3, 0] }}
            transition={reduce ? still : { ...pop, x: { duration: 0.4, delay: 0.15 } }}
            className={cn("absolute inset-0 flex items-center justify-center rounded-full text-white", accepted ? "bg-[#22C55E]" : "bg-[#EF4444]")}
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              {accepted ? stroke("m6 12.5 4 4L18 8", 0.12) : [stroke("M7 7l10 10", 0.1), stroke("M17 7 7 17", 0.22)]}
            </svg>
          </motion.span>
        ) : (
          <motion.span
            key="icon"
            exit={{ scale: reduce ? 1 : 0.4, opacity: 0 }}
            transition={reduce ? still : { duration: 0.15 }}
            className="absolute inset-0 flex items-center justify-center rounded-full bg-(--tint,var(--muted)) text-(color:--tint-ink,var(--foreground)) [&_svg]:size-[18px]"
          >
            {icon}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

function ToastCard({ toast: t, position, ref }: { toast: Toast; position: ToastPosition; ref?: React.Ref<HTMLLIElement> }) {
  const { id, variant, phase, title, description, icon = variant === "promise" ? <CloudUpload /> : <Bell />, duration = 5000, acceptLabel = "Accept", declineLabel = "Decline", acceptedLabel = "Accepted", declinedLabel = "Declined" } = t;
  const reduce = useReducedMotion();
  const card = React.useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const x = useMotionValue(0);
  const opacity = useTransform(x, [-260, -40, 40, 260], [0, 1, 1, 0]);
  const answered = phase === "accepted" || phase === "declined";
  const busy = phase === "accepting" || phase === "declining";
  const promise = variant === "promise";
  const swipes = variant !== "confirm" && (!promise || answered);

  const close = () => {
    // closing with the keyboard moves on to the next toast instead of dropping focus
    const row = card.current?.closest("li");
    if (row?.contains(document.activeElement)) (row.nextElementSibling ?? row.previousElementSibling)?.querySelector("button")?.focus();
    toast.dismiss(id);
  };

  const answer = async (accept: boolean) => {
    const now = toasts.find((other) => other.id === id)?.phase; // from the store: a second click can land before the re-render
    if (now !== "idle" && now !== "failed") return;
    setPhase(id, accept ? "accepting" : "declining");
    try {
      await (accept ? t.onAccept : t.onDecline)?.();
      setPhase(id, accept ? "accepted" : "declined");
    } catch {
      setPhase(id, "failed");
      if (!reduce) animate(x, [0, -8, 8, -5, 5, 0], { duration: 0.4 });
    }
  };

  React.useEffect(() => {
    if (!answered || promise) return;
    const timer = setTimeout(() => toast.dismiss(id), 1600); // long enough to read the answer
    return () => clearTimeout(timer);
  }, [answered, promise, id]);

  const side = position.endsWith("left") ? -1 : position.endsWith("right") ? 1 : 0;
  const edge = position.startsWith("top") ? -1 : 1;
  const heading = promise ? title : phase === "accepted" ? acceptedLabel : phase === "declined" ? declinedLabel : title;
  const action = cn("flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium transition-[background-color,filter,scale] active:scale-[0.97] disabled:cursor-default motion-reduce:transition-none", focusRing);

  return (
    <motion.li
      ref={ref}
      layout={reduce ? false : "position"}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: edge * 48, scale: 0.92, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      // a fixed length: a spring's long tail would leave an invisible card in the way of clicks
      exit={reduce ? { opacity: 0 } : { opacity: 0, x: side * 80, y: side ? 0 : edge * 32, scale: 0.94, filter: "blur(6px)", transition: { duration: 0.22, ease: "easeIn" } }}
      transition={reduce ? still : { ...spring, filter: { duration: 0.2 }, opacity: { duration: 0.2 } }}
      className="w-full"
    >
      <motion.div
        ref={card}
        style={{ ...tint(t.color), x, opacity }}
        // a question is only answered by its buttons, and a promise has to settle first
        drag={swipes ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.9}
        onDragEnd={(_, { offset, velocity }) => {
          if (Math.abs(offset.x) < 100 && Math.abs(velocity.x) < 500) return;
          const to = Math.abs(offset.x) < 100 ? Math.sign(velocity.x) : Math.sign(offset.x);
          animate(x, to * 420, reduce ? still : { duration: 0.2, ease: "easeOut" }).then(close);
        }}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={cn("pointer-events-auto rounded-2xl border border-border bg-card p-3.5 text-card-foreground shadow-xl shadow-black/20", swipes && "cursor-grab active:cursor-grabbing")}
      >
        <div className="flex items-center gap-3">
          <Badge phase={phase} icon={icon} loading={promise} />
          <div className="min-w-0 flex-1">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p key={heading} className="text-sm font-semibold" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -10 }} transition={reduce ? still : { duration: 0.2 }}>
                {heading}
              </motion.p>
            </AnimatePresence>
            {phase === "failed" ? <p className="text-[13px] text-[#EF4444]">That didn&apos;t work. Try again.</p> : description && <div className="text-[13px] leading-snug text-muted-foreground">{description}</div>}
          </div>
          {variant === "timer" && <TimerButton duration={duration} paused={hovered || focused} onClose={close} />}
          {variant === "close" && <CloseButton onClose={close} />}
          {promise && answered && (
            // success leaves by itself; an error waits until it has been read
            <motion.div initial={{ opacity: 0, scale: reduce ? 1 : 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={reduce ? still : { ...pop, delay: 0.15 }}>
              {phase === "accepted" ? <TimerButton duration={duration} paused={hovered || focused} onClose={close} /> : <CloseButton onClose={close} />}
            </motion.div>
          )}
        </div>
        {/* the buttons fold away once answered, so the card shrinks to its result */}
        <AnimatePresence initial={false}>
          {variant === "confirm" && !answered && (
            <motion.div key="actions" exit={{ height: 0, opacity: 0 }} transition={reduce ? still : { duration: 0.25, ease: "easeInOut" }} className="-mx-1 -mb-1 overflow-hidden">
              <div className="flex gap-2 px-1 pb-1 pt-3">
                <button type="button" disabled={busy} aria-busy={phase === "declining"} onClick={() => answer(false)} className={cn(action, "bg-muted hover:bg-foreground/15")}>
                  {phase === "declining" && <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />}
                  {declineLabel}
                </button>
                <button type="button" disabled={busy} aria-busy={phase === "accepting"} onClick={() => answer(true)} className={cn(action, "bg-primary text-primary-foreground hover:brightness-90")}>
                  {phase === "accepting" && <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />}
                  {acceptLabel}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.li>
  );
}

const places: Record<ToastPosition, string> = {
  "top-left": "left-0 top-0",
  top: "inset-x-0 top-0 mx-auto",
  "top-right": "right-0 top-0",
  "bottom-left": "bottom-0 left-0",
  bottom: "inset-x-0 bottom-0 mx-auto",
  "bottom-right": "bottom-0 right-0",
};

/** Shows the toasts. Put one in your root layout. */
export function Toaster({ position = "bottom-right", max = 3, className }: {
  position?: ToastPosition;
  /** How many show at once; older ones step aside and come back when there is room. */
  max?: number;
  className?: string;
}) {
  const all = React.useSyncExternalStore(subscribe, () => toasts, () => none);
  const shown = all.slice(-Math.max(1, max));
  if (position.startsWith("top")) shown.reverse(); // the newest is always nearest its edge
  return (
    <section aria-label="Notifications" className={cn("pointer-events-none fixed z-50 w-full max-w-[388px] p-4", places[position], className)}>
      <ol aria-live="polite" className="relative flex flex-col gap-2.5">
        <AnimatePresence mode="popLayout">
          {shown.map((t) => (
            <ToastCard key={`${t.id}-${t.variant}`} toast={t} position={position} />
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}
