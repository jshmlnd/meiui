"use client";

import { Check, Code2, Copy, Eye, FileText, Maximize2, Minimize2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { createContext, use, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { blob, bouncy, boxOf, card, focusRing, glass, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { colorize, InkLine } from "@/registry/mei/code-ink/code-ink";
import { Segments } from "@/registry/mei/fields/fields";
import { Goo } from "@/registry/mei/goo/goo";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: opens beside the conversation.
 * overlay: floats above the conversation.
 * full: takes the whole place.
 * gooey: a drop that swells up beside the conversation.
 * glass: a see-through panel above the conversation.
 */
export type ArtifactCanvasVariant = "default" | "overlay" | "full" | "gooey" | "glass";
export type Artifact = {
  id: string;
  title: string;
  /** Such as Page, Document or Chart. */
  kind?: string;
  icon?: React.ReactNode;
  /** The thing itself. */
  content: React.ReactNode;
  /** Its source, shown on a second tab with a copy button. */
  code?: string;
  /** The language of the code, such as tsx. */
  language?: string;
};

export type ArtifactCanvasProps = {
  /** Everything that can be opened. */
  artifacts: Artifact[];
  value?: string | null;
  /** The id of the open one. */
  defaultValue?: string | null;
  /** Another one was opened, or null when it was closed. */
  onValueChange?: (id: string | null) => void;
  /** The conversation, with <ArtifactCard id="..." /> where something can be opened. */
  children: React.ReactNode;
  /** How big the panel's buttons and letters are. */
  size?: Size;
  variant?: ArtifactCanvasVariant;
  /** Any CSS color for the card of the open one. */
  color?: string;
  className?: string;
};

const Canvas = createContext<{ id: string; artifacts: Artifact[]; open: string | null; setOpen: (id: string | null) => void; variant: ArtifactCanvasVariant } | null>(null);
const useSurface = () => {
  const reduce = useReducedMotion();
  return reduce ? still : { ...spring, stiffness: 260, damping: 28 };
};

/** Stands in the conversation and opens its artifact, which grows out of it. */
export function ArtifactCard({ id, className }: { /** The id of the artifact. */ id: string; className?: string }) {
  const canvas = use(Canvas);
  const reduce = useReducedMotion();
  const move = useSurface();
  const artifact = canvas?.artifacts.find((one) => one.id === id);
  if (!canvas || !artifact) return null;
  const on = canvas.open === id;
  return (
    <motion.button type="button" aria-expanded={on} onClick={() => canvas.setOpen(on ? null : id)} whileTap={reduce ? undefined : { scale: 0.98 }} className={cn("relative flex w-full max-w-80 cursor-pointer items-center gap-3 rounded-2xl p-3 text-left text-sm text-card-foreground", focusRing, className)}>
      <span aria-hidden className={cn("absolute inset-0 rounded-2xl border transition-colors duration-300", on ? "border-dashed border-(--tint,color-mix(in_oklab,var(--foreground)_40%,transparent)) bg-[color-mix(in_oklab,var(--tint,var(--foreground))_7%,transparent)]" : "border-transparent")} />
      {!on && <motion.span aria-hidden layoutId={reduce ? undefined : `${canvas.id}${id}`} transition={move} style={{ borderRadius: 16 }} className={cn("absolute inset-0", canvas.variant === "glass" ? "border border-foreground/15 bg-card/60" : card)} />}
      <span aria-hidden className="relative grid size-9 shrink-0 place-items-center rounded-lg bg-foreground/8 text-muted-foreground [&_svg]:size-4.5">{artifact.icon ?? <FileText />}</span>
      <span className="relative min-w-0 flex-1"><span className="block truncate font-medium">{artifact.title}</span><span className="block truncate text-xs text-muted-foreground">{on ? "Open now" : `${artifact.kind ?? "Artifact"} · press to open`}</span></span>
    </motion.button>
  );
}

function Panel({ artifact, close, layoutId, variant, className }: { artifact: Artifact; close: () => void; layoutId: string; variant: ArtifactCanvasVariant; className?: string }) {
  const id = useId();
  const reduce = useReducedMotion();
  const move = useSurface();
  const [tab, setTab] = useState("view");
  const [big, setBig] = useState(variant === "full");
  const [copied, setCopied] = useState(false);
  const gooey = variant === "gooey" && !reduce;
  const over = variant === "overlay" || variant === "glass";
  const showCode = tab === "code" && artifact.code !== undefined;
  return (
    <motion.section
      layout={!reduce}
      transition={move}
      exit={{ opacity: 0, x: reduce ? 0 : 40, transition: { duration: reduce ? 0 : 0.16 } }}
      aria-label={artifact.title}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        close();
      }}
      className={cn("z-20 min-w-0", big ? "absolute inset-0" : over ? "absolute inset-y-3 right-3 w-[min(calc(100%-1.5rem),34rem)] @3xl:w-3/5" : "absolute inset-0 @2xl:relative @2xl:inset-auto @2xl:w-[56%] @2xl:shrink-0 @2xl:p-2 @2xl:pl-0", className)}
    >
      <div className="relative flex h-full flex-col">
        {gooey ? (
          <span aria-hidden className="absolute inset-0">
            <Goo id={id} blur={10} />
            <span className="absolute inset-0" style={{ filter: `url(#${id})` }}>
              {[0, 1, 2].map((i) => <motion.span key={i} initial={{ scaleX: 0.08, scaleY: 0.12, x: "-46%", y: `${(i - 1) * 24}%` }} animate={{ scaleX: 1, scaleY: 1, x: 0, y: 0 }} transition={{ ...bouncy, stiffness: 130 - i * 22, damping: 15, delay: i * 0.05 }} className={cn("absolute inset-0 rounded-2xl", blob)} />)}
            </span>
          </span>
        ) : (
          <motion.span aria-hidden layoutId={layoutId} transition={move} style={{ borderRadius: big ? 0 : 16 }} className={cn("absolute inset-0", variant === "glass" ? glass : [card, over && "shadow-2xl shadow-black/25"])} />
        )}
        <motion.div layout={reduce ? false : "position"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...move, opacity: { duration: reduce ? 0 : 0.2, delay: reduce ? 0 : 0.14 } }} className={cn("relative flex min-h-0 flex-1 flex-col overflow-hidden", !big && "rounded-2xl")}>
          <header className="flex shrink-0 items-center gap-1 border-b border-border py-2 pr-2 pl-4">
            <h3 className="mr-auto min-w-0 truncate font-medium">{artifact.title}</h3>
            {artifact.code !== undefined && <Segments label="Show" value={tab} onChange={setTab} gooey={gooey} options={[{ value: "view", label: "Preview", icon: <Eye /> }, { value: "code", label: "Code", icon: <Code2 /> }]} />}
            {showCode && <button type="button" aria-label="Copy the code" onClick={() => { navigator.clipboard?.writeText(artifact.code!).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1200); }} className={iconButton}><motion.span key={String(copied)} initial={reduce ? false : { scale: 0.4 }} animate={{ scale: 1 }} className="flex">{copied ? <Check /> : <Copy />}</motion.span></button>}
            {variant !== "full" && <button type="button" aria-label={big ? "Make it smaller" : "Fill the whole place"} aria-pressed={big} onClick={() => setBig(!big)} className={iconButton}>{big ? <Minimize2 /> : <Maximize2 />}</button>}
            <button type="button" autoFocus aria-label="Close" onClick={close} className={iconButton}><X /></button>
          </header>
          <AnimatePresence initial={false} mode="wait">
            <motion.div key={showCode ? "code" : "view"} tabIndex={0} role="region" aria-label={showCode ? "Code" : "Preview"} initial={reduce ? false : { opacity: 0, x: showCode ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.08 } }} transition={move} className={cn("min-h-0 flex-1 overflow-auto outline-none", showCode && "p-4", thinScroll)}>
              {showCode ? <pre className="font-mono text-xs leading-5">{colorize(artifact.code!, artifact.language ?? "tsx").map((line, i) => <div key={i} className="min-h-5"><InkLine line={line} /></div>)}</pre> : artifact.content}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </motion.section>
  );
}

/** A conversation whose results open next to it, out of the message they came in. */
export function ArtifactCanvas({ artifacts, value, defaultValue = null, onValueChange, children, variant = "default", size, color, className }: ArtifactCanvasProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const move = useSurface();
  const [own, setOwn] = useState(defaultValue);
  const open = value === undefined ? own : value;
  const artifact = artifacts.find((one) => one.id === open);
  const setOpen = (next: string | null) => {
    setOwn(next);
    onValueChange?.(next);
  };
  return (
    <Canvas value={{ id, artifacts, open: artifact ? open : null, setOpen, variant }}>
      <div style={{ ...tint(color), ...sized(size) }} className={cn("@container relative w-full min-w-0 overflow-hidden text-sm", boxOf(variant), className)}>
        <div className="flex h-full min-h-0">
          <motion.div layout={reduce ? false : "position"} transition={move} className={cn("min-w-0 flex-1 overflow-y-auto", thinScroll)}>{children}</motion.div>
          <AnimatePresence mode="popLayout">
            {artifact && <Panel key={artifact.id} artifact={artifact} close={() => setOpen(null)} layoutId={`${id}${artifact.id}`} variant={variant} />}
          </AnimatePresence>
        </div>
      </div>
    </Canvas>
  );
}
