"use client";

import { Check, Copy, KeyRound, LoaderCircle, Plus, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { accent, blob, bouncy, boxOf, button, card, focusRing, iconButton, quiet, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { ConfirmDialog } from "@/registry/mei/confirm-dialog/confirm-dialog";
import { fieldBox, menuLook, Pick, type Choice } from "@/registry/mei/fields/fields";
import { Fold } from "@/registry/mei/fold/fold";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a table.
 * cards: every key is a card.
 * compact: one short line for each key.
 * gooey: the new key swells out of the button.
 * glass: a see-through card.
 */
export type ApiKeyManagerVariant = "default" | "cards" | "compact" | "gooey" | "glass";
export type ApiKey = {
  id: string;
  name: string;
  /** The few letters that may be shown, such as "sk_live_…4f2a". Never send the whole key to the page. */
  hint: string;
  /** In your own words, such as "3 May". */
  created?: string;
  /** When it was last used, in your own words. */
  used?: string;
  /** One of the scopes. */
  scope?: string;
};

export type ApiKeyManagerProps = {
  keys: ApiKey[];
  /** Makes a key and returns all of it, to be shown once. An error thrown in it is shown. */
  onCreate?: (name: string, scope?: string) => Promise<string> | string;
  /** Deletes a key. It asks first. Return a promise to keep the question open until that is done. */
  onRevoke?: (id: string) => unknown;
  /** What a key can do, to pick from. */
  scopes?: Choice[];
  title?: string;
  /** How big the rows, buttons and letters are. */
  size?: Size;
  variant?: ApiKeyManagerVariant;
  /** Any CSS color for the button and the new key. */
  color?: string;
  className?: string;
};

/** Makes keys for an API, shows each one once, and takes them back. */
export function ApiKeyManager({ keys, onCreate, onRevoke, scopes, title = "API keys", variant = "default", size, color, className }: ApiKeyManagerProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [making, setMaking] = useState(false);
  const [name, setName] = useState("");
  const [scope, setScope] = useState(scopes?.[0]?.value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fresh, setFresh] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [doomed, setDoomed] = useState<ApiKey | null>(null);
  const [asking, setAsking] = useState(false);
  const move = reduce ? still : spring;
  const gooey = variant === "gooey" && !reduce;
  const cards = variant === "cards";
  const compact = variant === "compact";
  const make = async () => {
    if (busy || !name.trim()) return;
    setBusy(true);
    setError("");
    try {
      setFresh((await onCreate?.(name.trim(), scope)) ?? null);
      setMaking(false);
      setName("");
    } catch (reason) {
      setError(reason instanceof Error && reason.message ? reason.message : "The key could not be made");
    }
    setBusy(false);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fresh!);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("It could not be copied. Select it and copy it yourself.");
    }
  };
  const scopeOf = (key: ApiKey) => key.scope && <span className="rounded-md bg-foreground/8 px-1.5 text-xs leading-5 whitespace-nowrap">{scopes?.find((one) => one.value === key.scope)?.label ?? key.scope}</span>;
  const bin = (key: ApiKey) => onRevoke && <button type="button" aria-label={`Delete ${key.name}`} title="Delete" onClick={() => { setDoomed(key); setAsking(true); }} className={cn(iconButton, "hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400")}><Trash2 /></button>;
  const enter = { layout: reduce ? (false as const) : ("position" as const), initial: reduce ? { opacity: 0 } : { opacity: 0, y: -14 }, animate: { opacity: 1, y: 0, filter: "blur(0px)" }, exit: reduce ? { opacity: 0, transition: still } : { opacity: 0, x: 40, filter: "blur(6px)", transition: { duration: 0.25 } }, transition: move };

  return (
    <section aria-label={title} style={{ ...tint(color), ...sized(size) }} className={cn("@container w-full min-w-0 text-sm", cards ? "space-y-3" : [boxOf(variant), "overflow-hidden"], className)}>
      <header className={cn("flex items-center gap-3", !cards && "px-4 py-3")}>
        <h3 className="mr-auto font-medium">{title}</h3>
        {onCreate && <button type="button" aria-expanded={making} onClick={() => { setMaking(!making); setError(""); }} className={cn(button, making ? quiet : accent, "h-8 px-3")}><motion.span aria-hidden initial={false} animate={{ rotate: making ? 135 : 0 }} transition={reduce ? still : bouncy} className="flex"><Plus /></motion.span>{making ? "Close" : "New key"}</button>}
      </header>
      <Fold open={making}>
        <form onSubmit={(e) => { e.preventDefault(); make(); }} className={cn("flex flex-wrap items-center gap-2 p-1", !cards && "px-4 pt-1 pb-3.5")}>
          <input aria-label="Name of the key" placeholder="What is it for?" value={name} onChange={(e) => { setName(e.target.value); setError(""); }} className={cn(fieldBox, "h-9 min-w-40 flex-1", focusRing)} />
          {scopes && scopes.length > 0 && <Pick label="It can" value={scope} onChange={setScope} options={scopes} look={menuLook(variant)} color={color} size={size} className="h-9 w-36" />}
          <button type="submit" disabled={busy || !name.trim()} aria-busy={busy} className={cn(button, accent)}>{busy ? <LoaderCircle aria-hidden className="animate-spin" /> : <KeyRound aria-hidden />}Make it</button>
        </form>
      </Fold>
      {error && <p role="alert" className={cn("text-destructive", !cards && "px-4 pb-3")}>{error}</p>}
      <AnimatePresence initial={false}>
        {fresh && (
          <motion.div key="fresh" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={move} className="overflow-hidden">
            <div className={cn("relative", cards ? "p-px" : "mx-4 mb-4")}>
              {gooey ? (
                <span aria-hidden className="absolute -inset-3" style={{ filter: `url(#${id})` }}>
                  <Goo id={id} blur={6} />
                  {[0, 1].map((i) => <motion.span key={i} initial={{ scaleX: 0.08, scaleY: 0.4, x: `${46 - i * 16}%` }} animate={{ scaleX: 1, scaleY: 1, x: 0 }} transition={{ type: "spring", stiffness: 150 - i * 50, damping: 15 }} className={cn("absolute inset-3 rounded-xl", blob)} />)}
                </span>
              ) : <span aria-hidden className="absolute inset-0 rounded-xl border border-(--tint,var(--foreground))/50 bg-[color-mix(in_oklab,var(--tint,var(--foreground))_8%,transparent)]" />}
              <div className="relative p-3.5">
                <div className="flex items-center gap-1"><p role="status" className="mr-auto font-medium">Copy it now. You will not see it again.</p><button type="button" aria-label="I have it, close" onClick={() => { setFresh(null); setCopied(false); }} className={iconButton}><X /></button></div>
                <div className="mt-2 flex items-center gap-2">
                  {/* letter by letter for the eye, in one piece for everyone else */}
                  <code tabIndex={0} aria-label="The new key" className={cn("min-w-0 flex-1 rounded-lg bg-foreground/8 px-2.5 py-2 font-mono text-xs break-all select-all", focusRing)}>{[...fresh].map((letter, i) => <motion.span key={i} initial={reduce ? false : { opacity: 0, filter: "blur(5px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: reduce ? 0 : 0.25, delay: reduce ? 0 : 0.12 + Math.min(i * 0.022, 1.4) }}>{letter}</motion.span>)}</code>
                  <button type="button" onClick={copy} className={cn(button, accent, "w-24 overflow-hidden px-0")}><AnimatePresence initial={false} mode="popLayout"><motion.span key={String(copied)} initial={reduce ? false : { y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reduce ? 0 : -16, opacity: 0 }} transition={reduce ? still : copied ? bouncy : spring} className="flex items-center gap-2">{copied ? <Check aria-hidden /> : <Copy aria-hidden />}{copied ? "Copied" : "Copy"}</motion.span></AnimatePresence></button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {!keys.length ? <p className={cn("py-10 text-center text-muted-foreground", cards ? "rounded-2xl border border-dashed border-border" : "border-t border-border")}>No keys yet</p> : cards || compact ? (
        <ul className={cn(cards ? "grid gap-3 @xl:grid-cols-2" : "divide-y divide-border border-t border-border")}>
          <AnimatePresence initial={false} mode="popLayout">
            {keys.map((key) => (
              <motion.li key={key.id} {...enter} className={cn("min-w-0", cards ? cn(card, "space-y-3 rounded-2xl p-4") : "flex h-11 items-center gap-3 pr-2 pl-4")}>
                {cards ? <>
                  <div className="flex items-center gap-2.5"><span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-foreground/8 text-muted-foreground"><KeyRound className="size-4" /></span><span className="mr-auto min-w-0 truncate font-medium">{key.name}</span>{bin(key)}</div>
                  <div className="flex items-center gap-2"><code className="mr-auto truncate font-mono text-xs text-muted-foreground">{key.hint}</code>{scopeOf(key)}</div>
                  <p className="text-xs text-muted-foreground">{key.used ? `Used ${key.used}` : "Never used"}{key.created && ` · made ${key.created}`}</p>
                </> : <><span className="min-w-0 truncate font-medium">{key.name}</span><code className="mr-auto truncate font-mono text-xs text-muted-foreground">{key.hint}</code><span className="text-xs whitespace-nowrap text-muted-foreground @max-md:hidden">{key.used ?? "Never"}</span>{bin(key)}</>}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <div className={cn("relative overflow-x-auto border-t border-border", thinScroll)}>
          <table className="w-full text-left">
            <thead className="text-xs text-muted-foreground"><tr>{["Name", "Key", ...(scopes ? ["It can"] : []), "Made", "Last used"].map((head) => <th key={head} scope="col" className="px-4 py-2.5 font-medium whitespace-nowrap">{head}</th>)}<th className="w-10"><span className="sr-only">Delete</span></th></tr></thead>
            <tbody>
              <AnimatePresence initial={false}>
                {keys.map((key) => <motion.tr key={key.id} {...enter} className="border-t border-border whitespace-nowrap hover:bg-foreground/3"><td className="px-4 py-2.5 font-medium">{key.name}</td><td className="px-4 font-mono text-xs text-muted-foreground">{key.hint}</td>{scopes && <td className="px-4">{scopeOf(key)}</td>}<td className="px-4 text-muted-foreground">{key.created}</td><td className="px-4 text-muted-foreground">{key.used ?? "Never"}</td><td className="pr-2">{bin(key)}</td></motion.tr>)}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
      {onRevoke && <ConfirmDialog open={asking} onOpenChange={setAsking} danger title={`Delete ${doomed?.name ?? "this key"}?`} description="Everything that uses this key stops working at once. It can't be brought back." confirmLabel="Delete the key" cancelLabel="Keep it" onConfirm={() => doomed && onRevoke(doomed.id)} variant={variant === "gooey" || variant === "glass" ? variant : "default"} size={size} />}
    </section>
  );
}
