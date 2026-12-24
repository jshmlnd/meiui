"use client";

import { ArrowRight, Check, ChevronDown, Info, Mail, UserPlus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DropdownMenu, Tooltip } from "radix-ui";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { cards, tint, type CardVariant } from "@/registry/mei/tint/tint";

export type InviteRole = { value: string; label: string };

const defaultRoles: InviteRole[] = [
  { value: "viewer", label: "Viewer" },
  { value: "editor", label: "Editor" },
  { value: "admin", label: "Admin" },
];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InviteForm({
  title = "Invite a teammate",
  roles = defaultRoles,
  defaultRole = "viewer",
  accessHint = "Viewers can comment, editors can change files, admins manage the team.",
  submitLabel = "Create invite",
  onInvite,
  variant = "card",
  color,
  className,
}: {
  title?: string;
  roles?: InviteRole[];
  defaultRole?: string;
  accessHint?: string;
  submitLabel?: string;
  onInvite?(v: { email: string; role: string }): void | Promise<void>;
  variant?: CardVariant;
  /** Any CSS color for the button and the icon. The label turns black or white to suit. */
  color?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const errorId = useId();
  const busy = useRef(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(defaultRole);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<"invalid" | "failed" | null>(null);
  const roleLabel = roles.find((r) => r.value === role)?.label ?? role;
  const hide = { opacity: 0, scale: reduce ? 1 : 0.95 };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    const value = email.trim();
    if (!emailPattern.test(value)) return setError("invalid");
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      await onInvite?.({ email: value, role });
      setEmail("");
    } catch {
      setError("failed");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      style={tint(color)}
      className={cn("w-full max-w-[330px] space-y-3 rounded-3xl p-4 text-card-foreground", cards[variant], className)}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-(--tint,var(--muted)) text-(color:--tint-ink,var(--muted-foreground))">
          <UserPlus className="size-4" aria-hidden />
        </span>
        <h3 className="text-base font-semibold">{title}</h3>
      </div>

      <label className="flex h-12 items-center gap-3 rounded-2xl bg-muted px-4 text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
        <Mail className="size-4 shrink-0" aria-hidden />
        <input
          type="email"
          value={email}
          placeholder="Email address"
          aria-label="Email address"
          aria-invalid={error === "invalid" || undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>
      {error && (
        <p id={errorId} role="alert" className="px-1 text-xs text-destructive">
          {error === "invalid" ? "Enter a valid email" : "Couldn't send invite. Try again."}
        </p>
      )}

      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2 text-sm font-medium">
          Access
          <Tooltip.Provider delayDuration={100}>
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button type="button" aria-label="About access levels" className="rounded-full text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Info className="size-4" aria-hidden />
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content sideOffset={6} className="z-50 max-w-60 rounded-lg border border-border bg-card px-3 py-2 text-xs text-card-foreground shadow-md">
                  {accessHint}
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </Tooltip.Provider>
        </div>

        <DropdownMenu.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenu.Trigger className="flex h-10 items-center gap-2 rounded-xl bg-muted px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {roleLabel}
            <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
          </DropdownMenu.Trigger>
          <AnimatePresence>
            {menuOpen && (
              <DropdownMenu.Portal forceMount>
                <DropdownMenu.Content asChild forceMount align="end" sideOffset={8}>
                  <motion.div
                    className="z-50 min-w-40 rounded-2xl border border-border bg-card p-1.5 text-card-foreground shadow-xl outline-none"
                    style={{ transformOrigin: "top right" }}
                    initial={hide}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={hide}
                    transition={{ duration: reduce ? 0 : 0.15 }}
                  >
                    <DropdownMenu.RadioGroup value={role} onValueChange={setRole}>
                      {roles.map((r) => (
                        <DropdownMenu.RadioItem
                          key={r.value}
                          value={r.value}
                          className="flex cursor-default items-center justify-between rounded-xl px-3 py-2 text-sm font-medium outline-none data-[highlighted]:bg-muted"
                        >
                          {r.label}
                          <DropdownMenu.ItemIndicator>
                            <Check className="size-4" aria-hidden />
                          </DropdownMenu.ItemIndicator>
                        </DropdownMenu.RadioItem>
                      ))}
                    </DropdownMenu.RadioGroup>
                  </motion.div>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            )}
          </AnimatePresence>
        </DropdownMenu.Root>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground outline-none transition-opacity motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
      >
        {submitLabel}
        <ArrowRight className="size-4" aria-hidden />
      </button>
    </form>
  );
}
