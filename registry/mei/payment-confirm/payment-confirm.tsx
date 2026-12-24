"use client";

import * as React from "react";
import { animate, AnimatePresence, motion } from "motion/react";
import { Check, Coins, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { measureWave, PaymentWave, type WaveKind } from "./payment-wave";
import { tint } from "@/registry/mei/tint/tint";

export type PaymentDetail = { label: string; value: string; doneLabel?: string; doneValue?: string };

type Common = {
  amount: number;
  currency?: string;
  onConfirm?: () => void | Promise<void>;
  onDone?: () => void;
  confirmLabel?: string;
  doneLabel?: string;
  /** Button label after a failed attempt; pressing it tries again. */
  retryLabel?: string;
  /** Shown after a failure; in `card` and `wave` the recipient's name follows it. */
  failedText?: string;
  /** Any CSS color for the button. Its label turns black or white to suit. */
  color?: string;
  className?: string;
};

type TransferProps = Common & {
  /** `wave` sends a rainbow wave up from the button that turns the card into the receipt. */
  variant?: "card" | "wave";
  recipient: string;
  avatarSrc?: string;
  details: PaymentDetail[];
};

type CreditsProps = Common & {
  /** A top-up: a green burst from the icon turns it into the receipt. */
  variant: "credits";
  /** Balance before the purchase; `amount` is added to it afterwards. */
  balance: number;
  /** Lines with a check mark. */
  perks?: string[];
  title?: string;
  doneTitle?: string;
  /** Button label while `onConfirm` runs. */
  pendingLabel?: string;
  icon?: React.ReactNode;
};

export type PaymentConfirmProps = TransferProps | CreditsProps;

type Status = "idle" | "pending" | "success" | "failed";

function usePayment(onConfirm: Common["onConfirm"]) {
  const [status, setStatus] = React.useState<Status>("idle");
  const busy = React.useRef(false); // a ref, so two clicks in one tick can't both pass
  const mounted = React.useRef(true);
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refocus = React.useRef(false);
  React.useEffect(() => {
    // Disabled-while-pending drops focus; restore it after success or a failed attempt.
    if (status === "success" || (status === "failed" && refocus.current)) buttonRef.current?.focus();
    refocus.current = false;
  }, [status]);

  const confirm = async () => {
    if (busy.current) return;
    busy.current = true;
    setStatus("pending");
    try {
      await onConfirm?.();
    } catch {
      // A rejected or throwing onConfirm means the payment did not go through: show the failure, allow a retry.
      busy.current = false;
      refocus.current = true;
      if (mounted.current) setStatus("failed");
      return;
    }
    if (mounted.current) setStatus("success");
  };

  return { success: status === "success", pending: status === "pending", failed: status === "failed", confirm, buttonRef };
}

const money = (amount: number, currency: string) => new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
const pop = { type: "spring" as const, stiffness: 400, damping: 20 };
const still = { duration: 0 };

function Avatar({ recipient, src }: { recipient: string; src?: string }) {
  const initials = recipient.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return (
    <span className="flex size-full items-center justify-center overflow-hidden rounded-full bg-muted text-sm font-medium text-muted-foreground">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" className="size-full object-cover" /> : initials}
    </span>
  );
}

function FailedBadge() {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { scale: 0, opacity: 0 }}
      animate={reduce ? { scale: 1, opacity: 1 } : { scale: 1, opacity: 1, x: [0, -6, 6, -4, 4, 0] }}
      transition={reduce ? still : { scale: pop, opacity: pop, x: { duration: 0.4, delay: 0.15 } }}
      className="absolute inset-0 flex items-center justify-center rounded-full bg-[#EF4444] text-white"
    >
      <X className="size-6" strokeWidth={3} aria-hidden />
    </motion.div>
  );
}

function PlainCard({ recipient, avatarSrc, amount, currency = "USD", details, onConfirm, onDone, confirmLabel = "Confirm", doneLabel = "Done", retryLabel = "Try again", failedText = "Couldn't send to", color, className }: TransferProps) {
  const reduce = useReducedMotion();
  const { success, pending, failed, confirm, buttonRef } = usePayment(onConfirm);

  return (
    <div
      style={tint(color)}
      className={cn(
        "w-full max-w-xs rounded-3xl border border-border bg-card bg-linear-to-br from-primary/10 via-transparent to-transparent p-4 text-card-foreground",
        className,
      )}
    >
      <div className="flex flex-col items-center gap-2 pt-1">
        <div className="relative size-12">
          <AnimatePresence initial={false}>
            {success ? (
              <motion.div
                key="check"
                initial={reduce ? false : { scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={reduce ? still : pop}
                className="absolute inset-0 flex items-center justify-center rounded-full bg-[#22C55E] text-white"
              >
                <Check className="size-6" strokeWidth={3} aria-hidden />
              </motion.div>
            ) : failed ? (
              <FailedBadge key="x" />
            ) : (
              <motion.div
                key="avatar"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={reduce ? still : { duration: 0.2 }}
                className="absolute inset-0"
              >
                <Avatar recipient={recipient} src={avatarSrc} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <p role={failed ? "alert" : undefined} className={cn("text-sm", failed ? "text-[#EF4444]" : "text-muted-foreground")}>
          {success ? "Sent to" : failed ? failedText : "Sending to"} {recipient}
        </p>
        <p className="text-3xl font-semibold tracking-tight">{money(amount, currency)}</p>
      </div>

      <dl className="mt-4 divide-y divide-border rounded-2xl border border-border bg-muted/40 px-4 text-sm">
        {details.map((d) => (
          <div key={d.label} className="flex items-center justify-between py-2.5">
            <dt className="text-muted-foreground">{success && d.doneLabel ? d.doneLabel : d.label}</dt>
            <dd className="font-medium">{success && d.doneValue ? d.doneValue : d.value}</dd>
          </div>
        ))}
      </dl>

      <button
        ref={buttonRef}
        type="button"
        disabled={pending}
        aria-busy={pending}
        onClick={success ? onDone : confirm}
        className="mt-4 flex h-11 w-full items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground outline-none transition-opacity motion-reduce:transition-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-80"
      >
        {pending ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-label="Sending" /> : success ? doneLabel : failed ? retryLabel : confirmLabel}
      </button>
    </div>
  );
}

const Sweep = React.createContext<{ success: boolean; reduce: boolean; fringe: [string, string]; card: React.RefObject<HTMLDivElement | null> } | null>(null);

/** Content the wave passes over: it blurs and is pushed along, and comes back as `done`. */
function Swept({ children, done = children, plain = false, className }: { children?: React.ReactNode; done?: React.ReactNode; /** No color fringes: on a see-through fill they show through as a tint. */ plain?: boolean; className?: string }) {
  const { success, reduce, fringe, card } = React.useContext(Sweep)!;
  const ref = React.useRef<HTMLSpanElement>(null);
  const [passed, setPassed] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!success || reduce || !el || !card.current) return;
    const { at, x, y } = measureWave(card.current).hit(el);
    const swap = setTimeout(() => setPassed(true), at * 1000);
    // the split shadows are the color fringes of light bent by the wave
    const look = (blur: number, split: number) => plain ? `blur(${blur}px)` : `blur(${blur}px) drop-shadow(${-split}px 0px 0px ${fringe[0]}) drop-shadow(${split}px 0px 0px ${fringe[1]})`;
    const run = animate(el, { filter: [look(0, 0), look(1, 2), look(9, 3), look(5, 2), look(0, 0)], opacity: [1, 1, 0.1, 0.6, 1], x: [0, x * 3, x * 12, x * 6, 0], y: [0, y * 3, y * 12, y * 6, 0] }, { duration: 1, times: [0, 0.14, 0.26, 0.5, 1], delay: Math.max(0, at - 0.26), ease: "easeInOut" });
    run.then(() => requestAnimationFrame(() => { el.style.filter = ""; })); // even a blur of 0 leaves text soft; a frame later, as Motion writes its last value after this
    return () => {
      clearTimeout(swap);
      run.stop();
    };
  }, [success, reduce, fringe, card, plain]);
  return <span ref={ref} className={cn("block", className)}>{(reduce ? success : passed) ? done : children}</span>;
}

function CheckBadge() {
  const reduce = useReducedMotion();
  return (
    <span className="flex size-full items-center justify-center rounded-full bg-[#3FD407] text-white">
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <motion.path d="m7 12.5 3.4 3.4L17 9" initial={reduce ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={reduce ? still : { duration: 0.28, delay: 0.22, ease: "easeOut" }} />
      </svg>
    </span>
  );
}

const waves: Record<WaveKind, { fringe: [string, string]; /** Seconds until the button says it is done. */ settle: number; lean: number }> = {
  rainbow: { fringe: ["rgb(255 70 90 / 0.75)", "rgb(60 190 255 / 0.75)"], settle: 0.78, lean: 6 },
  green: { fringe: ["rgb(140 220 60 / 0.4)", "rgb(40 200 120 / 0.4)"], settle: 0.42, lean: -4 },
};

/** The card that `wave` and `credits` share: a header, a panel and a button, swept by one wave on success. */
function WaveCard({ kind, icon, header, panel, announce, failedText, onDone, payment, labels, color, className }: {
  kind: WaveKind;
  icon: React.ReactNode;
  header: React.ReactNode;
  panel: React.ReactNode;
  /** Read out on success. */
  announce: string;
  failedText: string;
  onDone?: () => void;
  payment: ReturnType<typeof usePayment>;
  labels: Record<"idle" | "pending" | "done" | "retry", string>;
  color?: string;
  className?: string;
}) {
  const { success, pending, failed, confirm, buttonRef } = payment;
  const reduce = !!useReducedMotion();
  const card = React.useRef<HTMLDivElement>(null);
  const [settled, setSettled] = React.useState(false);
  const { fringe, settle, lean } = waves[kind];
  const done = success && (settled || reduce);
  React.useEffect(() => {
    if (!success || reduce) return;
    const timer = setTimeout(() => setSettled(true), settle * 1000);
    return () => clearTimeout(timer);
  }, [success, reduce, settle]);
  const sweep = React.useMemo(() => ({ success, reduce, fringe, card }), [success, reduce, fringe]);
  const label = done ? labels.done : pending ? labels.pending : failed ? labels.retry : labels.idle;
  return (
    <Sweep value={sweep}>
      <div ref={card} style={tint(color)} className={cn("relative w-full max-w-xs overflow-hidden rounded-[2rem] border border-border bg-card p-4 text-card-foreground shadow-sm", className)}>
        {/* the content leans toward the wave as it gathers, then lets go */}
        <motion.div animate={success && !reduce ? { y: [0, lean, 0], scaleX: [1, 0.97, 1] } : {}} transition={{ duration: 0.7, times: [0, 0.35, 1], ease: "easeInOut" }}>
          <div className="flex flex-col items-center pt-2 text-center">
            <div data-wave-origin={kind === "green" ? "" : undefined} className="relative mb-3 size-12">
              {failed ? <FailedBadge /> : <Swept className="size-full" done={<CheckBadge />}>{icon}</Swept>}
            </div>
            {header}
            {failed && <p role="alert" className="text-sm text-[#EF4444]">{failedText}</p>}
          </div>
          <div className="relative mt-4">
            <Swept plain className="absolute inset-0 rounded-2xl border border-border bg-muted/40" />
            <div className="relative px-4 text-sm">{panel}</div>
          </div>
        </motion.div>
        {success && !reduce && <PaymentWave kind={kind} />}
        <motion.button
          ref={buttonRef}
          type="button"
          data-wave-origin={kind === "rainbow" ? "" : undefined}
          disabled={pending}
          aria-busy={pending}
          // until it says Done, the second half of a double click must not close the receipt
          aria-disabled={(success && !done) || undefined}
          onClick={success ? () => done && onDone?.() : confirm}
          whileTap={reduce ? undefined : { scale: 0.98 }}
          className="relative z-20 mt-4 flex h-11 w-full cursor-pointer items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-medium text-primary-foreground outline-none transition-[filter] hover:brightness-90 focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-default disabled:brightness-80 motion-reduce:transition-none"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={label} className="flex items-center gap-2" initial={reduce ? false : { opacity: 0, filter: "blur(4px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, filter: "blur(4px)" }} transition={reduce ? still : { duration: 0.2 }}>
              {pending && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
              {label}
            </motion.span>
          </AnimatePresence>
        </motion.button>
        <span role="status" className="sr-only">{success ? announce : ""}</span>
      </div>
    </Sweep>
  );
}

function TransferCard({ recipient, avatarSrc, amount, currency = "USD", details, onConfirm, onDone, confirmLabel = "Confirm", doneLabel = "Done", retryLabel = "Try again", failedText = "Couldn't send to", color, className }: TransferProps) {
  const payment = usePayment(onConfirm);
  const name = <span className="font-medium text-foreground">{recipient}</span>;
  return (
    <WaveCard
      color={color}
      kind="rainbow"
      payment={payment}
      icon={<Avatar recipient={recipient} src={avatarSrc} />}
      header={
        <>
          {!payment.failed && <Swept className="text-sm text-muted-foreground" done={<>Sent to {name}</>}>Sending to {name}</Swept>}
          <Swept className="order-last mt-1 text-3xl font-semibold tracking-tight tabular-nums">{money(amount, currency)}</Swept>
        </>
      }
      panel={
        <dl className="divide-y divide-border">
          {details.map((d) => (
            <div key={d.label} className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-muted-foreground"><Swept done={d.doneLabel ?? d.label}>{d.label}</Swept></dt>
              <dd className="font-medium"><Swept done={d.doneValue ?? d.value}>{d.value}</Swept></dd>
            </div>
          ))}
        </dl>
      }
      announce={`Sent ${money(amount, currency)} to ${recipient}`}
      failedText={`${failedText} ${recipient}`}
      onDone={onDone}
      labels={{ idle: confirmLabel, pending: "Sending...", done: doneLabel, retry: retryLabel }}
      className={className}
    />
  );
}

function CreditsCard({ balance, amount, currency = "USD", perks = [], title = "Add credits", doneTitle = "Credits added", icon = <Coins />, onConfirm, onDone, confirmLabel, pendingLabel = "Processing...", doneLabel = "Done", retryLabel = "Try again", failedText = "Payment didn't go through", color, className }: CreditsProps) {
  const reduce = useReducedMotion();
  const payment = usePayment(onConfirm);
  const total = money(balance + amount, currency);
  return (
    <WaveCard
      color={color}
      kind="green"
      payment={payment}
      icon={<span className="flex size-full items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-5" aria-hidden>{icon}</span>}
      header={
        <>
          <Swept className="text-2xl font-semibold tracking-tight" done={doneTitle}>{title}</Swept>
          {!payment.failed && <Swept className="mt-0.5 text-sm text-muted-foreground" done={<>Current balance: {total}</>}>Current balance: {money(balance, currency)}</Swept>}
        </>
      }
      panel={
        <ul className="divide-y divide-border">
          {perks.map((perk, i) => (
            <li key={perk} className="py-2.5">
              <Swept className="flex items-center gap-2.5 text-[13px] font-medium">
                <motion.span aria-hidden className="flex size-5 shrink-0 items-center justify-center rounded-full bg-foreground/10" initial={reduce ? false : { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={reduce ? still : { ...pop, delay: 0.35 + i * 0.08 }}>
                  <Check className="size-3" strokeWidth={3} />
                </motion.span>
                {perk}
              </Swept>
            </li>
          ))}
        </ul>
      }
      announce={`${doneTitle}. Current balance: ${total}`}
      failedText={failedText}
      onDone={onDone}
      labels={{ idle: confirmLabel ?? `Buy ${money(amount, currency)} credits`, pending: pendingLabel, done: doneLabel, retry: retryLabel }}
      className={className}
    />
  );
}

/** A payment card that moves from review to a receipt and ignores double clicks. `variant` picks the card and how it gets there. */
export function PaymentConfirm(props: PaymentConfirmProps) {
  if (props.variant === "credits") return <CreditsCard {...props} />;
  if (props.variant === "wave") return <TransferCard {...props} />;
  return <PlainCard {...props} />;
}
