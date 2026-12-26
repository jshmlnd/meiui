"use client";

import { Check, Globe, Link2, LoaderCircle, Lock, UserPlus, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Dialog, Popover } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, blob, bouncy, button, card, focusRing, glass, iconButton, quiet, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Avatar } from "@/registry/mei/avatar/avatar";
import { fieldBox, menuLook, Pick, type Choice } from "@/registry/mei/fields/fields";
import { Goo } from "@/registry/mei/goo/goo";
import { PopPanel } from "@/registry/mei/pop-panel/pop-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a card in the middle of the screen.
 * popover: a card at its button.
 * sheet: comes up from the bottom edge.
 * gooey: a drop that spreads into the card.
 * glass: a see-through card.
 */
export type ShareDialogVariant = "default" | "popover" | "sheet" | "gooey" | "glass";
export type SharePerson = {
  id: string;
  name: string;
  email?: string;
  src?: string;
  /** One of the roles. */
  role: string;
  /** Can't be changed or removed, such as the owner. */
  fixed?: boolean;
};

export type ShareDialogProps = {
  /** What is shared, such as the name of a file. */
  name: string;
  people: SharePerson[];
  /** What people can be. The first is what new people get. */
  roles?: Choice[];
  /** Invites somebody. Return a promise to show that it is busy. An error thrown in it is shown. */
  onInvite?: (email: string, role: string) => unknown;
  /** Lets people change what somebody can do. */
  onRoleChange?: (id: string, role: string) => void;
  /** Lets people take somebody out. */
  onRemove?: (id: string) => void;
  /** The link to copy. */
  link?: string;
  /** Whether everyone with the link can open it. */
  open?: boolean;
  /** Lets people open it to everyone with the link, or close it again. */
  onOpenToAllChange?: (open: boolean) => void;
  /** The button that opens it. Leave it out when you control `shown` yourself. */
  trigger?: React.ReactNode;
  shown?: boolean;
  onShownChange?: (shown: boolean) => void;
  /** Puts the card on the page, without a button. */
  inline?: boolean;
  /** How big the card, its fields and letters are. */
  size?: Size;
  variant?: ShareDialogVariant;
  /** Any CSS color for the buttons. The text on them turns black or white to suit. */
  color?: string;
  /** Merged onto the card. */
  className?: string;
};

const anyone = [{ value: "edit", label: "Can edit" }, { value: "comment", label: "Can comment" }, { value: "view", label: "Can view" }];

function Body({ name, people, roles = anyone, onInvite, onRoleChange, onRemove, link, open = false, onOpenToAllChange, variant = "default", size, color, close, heading: Heading }: ShareDialogProps & { close?: () => void; heading: React.ElementType }) {
  const id = useId();
  const reduce = useReducedMotion();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(roles[0]?.value ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const move = reduce ? still : spring;
  const look = menuLook(variant);
  const invite = async () => {
    const to = email.trim();
    if (busy || !to) return;
    // the server has the last word, this only catches slips
    if (!/^\S+@\S+\.\S+$/.test(to)) return setError("This is not an email address");
    if (people.some((person) => person.email?.toLowerCase() === to.toLowerCase())) return setError("This person is already here");
    setBusy(true);
    setError("");
    try {
      await onInvite?.(to, role);
      setEmail("");
    } catch (reason) {
      setError(reason instanceof Error && reason.message ? reason.message : "The invitation could not be sent");
    }
    setBusy(false);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link!);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("The link could not be copied");
    }
  };
  return (
    <div className="p-4">
      <div className="flex items-center gap-2 pb-3"><Heading className="mr-auto min-w-0 truncate text-base font-semibold">Share {name}</Heading>{close && <button type="button" aria-label="Close" onClick={close} className={iconButton}><X /></button>}</div>
      {onInvite && (
        <form noValidate onSubmit={(e) => { e.preventDefault(); invite(); }}>
          <motion.div animate={error && !reduce ? { x: [0, -7, 6, -4, 2, 0] } : { x: 0 }} transition={{ duration: 0.35 }} className="flex flex-wrap gap-2">
            <div className={cn(fieldBox, "flex h-9 min-w-56 flex-[99_1_0%] items-center gap-1 pr-0.5 focus-within:ring-2 focus-within:ring-ring", error && "border-destructive")}>
              <input type="email" aria-label="Email address" aria-invalid={!!error} aria-describedby={error ? `${id}error` : undefined} placeholder="Email address" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} className="w-full min-w-0 bg-transparent outline-none" />
              <Pick label="They" value={role} onChange={setRole} options={roles} look={look} color={color} size={size} className="w-auto shrink-0 bg-transparent text-xs text-muted-foreground" />
            </div>
            <button type="submit" disabled={busy || !email.trim()} aria-busy={busy} className={cn(button, accent, "grow")}>{busy ? <LoaderCircle aria-hidden className="animate-spin" /> : <UserPlus aria-hidden />}Invite</button>
          </motion.div>
          <p id={`${id}error`} role="alert" className={cn("text-xs text-destructive", error && "pt-1.5")}>{error}</p>
        </form>
      )}
      <ul aria-label="People" className={cn("-mx-2 mt-2 max-h-56 overflow-x-hidden overflow-y-auto", thinScroll)}>
        <AnimatePresence initial={false} mode="popLayout">
          {people.map((person) => (
            <motion.li key={person.id} layout={reduce ? false : "position"} initial={reduce ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: reduce ? 0 : 40, transition: { duration: reduce ? 0 : 0.15 } }} transition={move} className="group/person flex h-13 items-center gap-3 rounded-xl px-2">
              <Avatar name={person.name} src={person.src} className="size-8.5" />
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{person.name}</span>{person.email && <span className="block truncate text-xs text-muted-foreground">{person.email}</span>}</span>
              {onRemove && !person.fixed && <button type="button" aria-label={`Remove ${person.name}`} title="Remove" onClick={() => onRemove(person.id)} className={cn(iconButton, "opacity-0 group-focus-within/person:opacity-100 group-hover/person:opacity-100 pointer-coarse:opacity-100")}><X /></button>}
              {person.fixed || !onRoleChange ? <span className="px-2 text-xs text-muted-foreground">{roles.find((one) => one.value === person.role)?.label ?? person.role}</span> : <Pick label={person.name} value={person.role} onChange={(next) => onRoleChange(person.id, next)} options={roles} look={look} color={color} size={size} className="w-auto shrink-0 bg-transparent text-xs" />}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {(link || onOpenToAllChange) && (
        <div className="mt-2 flex items-center gap-3 border-t border-border pt-3.5">
          <button type="button" role={onOpenToAllChange ? "switch" : undefined} aria-checked={onOpenToAllChange ? open : undefined} aria-label="Everyone with the link can open it" disabled={!onOpenToAllChange} onClick={() => onOpenToAllChange?.(!open)} className={cn("group/open flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl text-left disabled:cursor-default", focusRing)}>
            <span aria-hidden className={cn("grid size-8.5 shrink-0 place-items-center overflow-hidden rounded-full transition-colors duration-300 [&_svg]:size-4", open ? "bg-emerald-600 text-white" : "bg-foreground/10 text-muted-foreground group-hover/open:bg-foreground/16")}>
              <AnimatePresence initial={false} mode="popLayout"><motion.span key={String(open)} initial={reduce ? false : { y: 20, rotate: -40 }} animate={{ y: 0, rotate: 0 }} exit={reduce ? { opacity: 0 } : { y: -20, rotate: 40 }} transition={move} className="flex">{open ? <Globe /> : <Lock />}</motion.span></AnimatePresence>
            </span>
            <span className="min-w-0"><span className="block truncate font-medium">{open ? "Everyone with the link" : "Only invited people"}</span>{onOpenToAllChange && <span className="block truncate text-xs text-muted-foreground">Press to {open ? "close it again" : "open it to all"}</span>}</span>
          </button>
          {link && (
            <button type="button" onClick={copy} className={cn(button, quiet, "overflow-hidden")}>
              <AnimatePresence initial={false} mode="popLayout"><motion.span key={String(copied)} initial={reduce ? false : { y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reduce ? 0 : -14, opacity: 0 }} transition={reduce ? still : copied ? bouncy : spring} className="flex items-center gap-2">{copied ? <Check aria-hidden /> : <Link2 aria-hidden />}{copied ? "Copied" : "Copy link"}</motion.span></AnimatePresence>
            </button>
          )}
          <span role="status" className="sr-only">{copied ? "The link is copied" : ""}</span>
        </div>
      )}
    </div>
  );
}

/** Invites people to a thing, says what they can do, and gives out its link. */
export function ShareDialog(props: ShareDialogProps) {
  const { name, trigger, shown, onShownChange, inline, variant = "default", size, color, className } = props;
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(false);
  const visible = shown ?? own;
  const change = (next: boolean) => {
    setOwn(next);
    onShownChange?.(next);
  };
  const style = { ...tint(color), ...sized(size) };
  const gooey = variant === "gooey" && !reduce;
  const sheet = variant === "sheet";
  const surface = variant === "glass" ? cn(glass, "bg-popover/70") : card;
  if (inline) return <section aria-label={`Share ${name}`} style={style} className={cn("w-full max-w-md min-w-0 rounded-2xl text-sm", surface, className)}><Body {...props} heading="h3" /></section>;
  if (variant === "popover")
    return (
      <Popover.Root open={visible} onOpenChange={change}>
        {trigger && <Popover.Trigger asChild>{trigger}</Popover.Trigger>}
        <AnimatePresence>{visible && <Popover.Portal forceMount><Popover.Content forceMount asChild aria-label={`Share ${name}`} align="end" sideOffset={8} collisionPadding={8}><PopPanel color={color} size={size} className={cn("w-104", className)}><Body {...props} heading="h2" /></PopPanel></Popover.Content></Popover.Portal>}</AnimatePresence>
      </Popover.Root>
    );
  return (
    <Dialog.Root open={visible} onOpenChange={change}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <AnimatePresence>
        {visible && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay forceMount asChild><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.2 }} className="fixed inset-0 z-50 bg-black/50" /></Dialog.Overlay>
            <div className={cn("pointer-events-none fixed inset-0 z-50 flex justify-center", sheet ? "items-end" : "items-center p-4")}>
              <Dialog.Content forceMount asChild aria-describedby={undefined}>
                <motion.div
                  style={style}
                  initial={reduce ? { opacity: 0 } : sheet ? { y: "100%" } : gooey ? { opacity: 1 } : { opacity: 0, y: 30, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0, transition: still } : sheet ? { y: "100%", transition: { duration: 0.22, ease: "easeIn" } } : { opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
                  transition={reduce ? still : spring}
                  className={cn("pointer-events-auto relative max-h-full w-full max-w-md text-sm outline-none", sheet ? "rounded-t-3xl pb-[env(safe-area-inset-bottom)]" : "rounded-2xl", !gooey && [surface, "shadow-2xl shadow-black/40"], className)}
                >
                  {gooey && (
                    <span aria-hidden className="absolute -inset-10 drop-shadow-2xl">
                      <Goo id={id} blur={12} />
                      <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>{[0, 1, 2].map((i) => <motion.span key={i} initial={{ scaleX: 0.12, scaleY: 0.16, x: `${(i - 1) * 34}%` }} animate={{ scaleX: 1, scaleY: 1, x: 0 }} transition={{ type: "spring", stiffness: 190 - i * 30, damping: 16, delay: i * 0.05 }} className={cn("absolute inset-10 rounded-2xl", blob)} />)}</span>
                    </span>
                  )}
                  <motion.div initial={gooey ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: gooey ? 0.18 : 0 }} className="relative"><Body {...props} heading={Dialog.Title} close={() => change(false)} /></motion.div>
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
