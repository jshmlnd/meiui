"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { SquareTerminal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

export type CommandState = "running" | "success" | "error";
export type CommandStatusVariant = "pill" | "terminal" | "minimal";

/** Accent for known shells and package managers; any other `shell` string keeps the default colour. */
export const shellColors: Record<string, string> = {
  bash: "#22C55E",
  zsh: "#A78BFA",
  powershell: "#60A5FA",
  npm: "#EF4444",
  pnpm: "#F59E0B",
  yarn: "#38BDF8",
  bun: "#FBBF24",
  shadcn: "#F5F5F5",
};

const shells: Record<CommandStatusVariant, string> = {
  pill: "rounded-xl bg-card px-2 py-1.5 text-sm ring-1 ring-border shadow-xl shadow-black/40",
  terminal: "rounded-lg bg-[#0A0A0A] px-3 py-2 font-mono text-[13px] text-[#E5E5E5] ring-1 ring-white/10 shadow-xl shadow-black/40",
  minimal: "text-sm",
};

export function CommandStatus({
  shell = "bash",
  command,
  status,
  duration,
  variant = "pill",
  color,
  className,
}: {
  shell?: string;
  command: string;
  status: CommandState;
  duration?: number;
  variant?: CommandStatusVariant;
  /** Any CSS color for the shell's name, instead of its own. */
  color?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (status !== "running") return;
    const start = performance.now();
    setElapsed(0); // restart from 0 when re-entering running
    let id = requestAnimationFrame(function tick(now) {
      setElapsed(Math.max(0, Math.round(now - start))); // same value bails out, so renders are at most per whole ms
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [status]);

  const accent = color ?? shellColors[shell.toLowerCase()];
  const ms = Math.round(duration ?? elapsed);
  const announce = status === "success" ? `${command} passed in ${ms} ms` : status === "error" ? `${command} failed in ${ms} ms` : `${command} running`;

  return (
    <div
      className={cn("relative inline-flex items-center gap-2 overflow-hidden text-foreground", shells[variant], className)}
    >
      <div aria-hidden="true" className="contents">
      {status === "running" && !reduced && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-current to-transparent opacity-10"
          initial={{ x: "-100%" }}
          animate={{ x: "300%" }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
        />
      )}
      <span className={cn("relative flex items-center justify-center", variant === "pill" ? "size-6 rounded-md bg-muted" : "size-5")}>
        {status === "success" ? (
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="#22C55E" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {/* the key starts it over, already in place, once reduced motion is known: the entrance is under way by then */}
            <motion.path key={String(reduced)} d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 0.35 }} />
          </svg>
        ) : status === "error" ? (
          <X className="size-4 text-destructive" aria-hidden="true" />
        ) : (
          <SquareTerminal className="size-4 text-muted-foreground" aria-hidden="true" />
        )}
      </span>
      {variant !== "terminal" && <span className="relative font-semibold" style={{ color: accent }}>{shell}</span>}
      <span className={cn("relative", variant === "terminal" ? "text-inherit" : "text-muted-foreground")}>{variant === "terminal" && <span className="mr-2" style={{ color: accent ?? "#22C55E" }}>$</span>}{command}</span>
      <span className="relative ml-1 tabular-nums text-muted-foreground">{ms} ms</span>
      </div>
      <span role="status" aria-live="polite" className="sr-only">{announce}</span>
    </div>
  );
}
