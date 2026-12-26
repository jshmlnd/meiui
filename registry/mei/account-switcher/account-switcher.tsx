"use client";

import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { DropdownMenu } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, focusRing, spring, still } from "@/registry/mei/app-look/app-look";
import { Avatar } from "@/registry/mei/avatar/avatar";
import { PopPanel } from "@/registry/mei/pop-panel/pop-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { sized, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a button that opens a list.
 * gooey: a list that grows out of a drop.
 * stack: the other accounts peek out from behind the open one.
 * flip: the picture turns over to the new account.
 * glass: a see-through list.
 */
export type AccountSwitcherVariant = "default" | "gooey" | "stack" | "flip" | "glass";
export type Account = {
  id: string;
  name: string;
  /** Below the name, such as an email address or a plan. */
  detail?: string;
  src?: string;
  icon?: React.ReactNode;
  /** Accounts with the same group stand below one heading, such as Personal. */
  group?: string;
  /** A small count, such as unread messages. */
  count?: number;
};

export type AccountSwitcherProps = {
  accounts: Account[];
  value?: string;
  /** The first one if left out. */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Shows a row that adds an account. */
  onAdd?: () => void;
  addLabel?: string;
  /** More rows at the end, such as Sign out. */
  actions?: { label: string; icon?: React.ReactNode; danger?: boolean; onSelect: () => void }[];
  /** Shows only the picture, for a narrow sidebar. */
  compact?: boolean;
  /** What is switched, read by screen readers. */
  label?: string;
  /** How big the button, list and letters are. */
  size?: Size;
  variant?: AccountSwitcherVariant;
  /** Any CSS color for the row you point at. */
  color?: string;
  className?: string;
};

/** Shows who is signed in, and switches to another account or workspace. */
export function AccountSwitcher({ accounts, value, defaultValue, onValueChange, onAdd, addLabel = "Add account", actions = [], compact = false, label = "Account", variant = "default", size, color, className }: AccountSwitcherProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [near, setNear] = useState("");
  const [own, setOwn] = useState(defaultValue ?? accounts[0]?.id);
  const current = accounts.find((account) => account.id === (value ?? own)) ?? accounts[0];
  const stack = variant === "stack";
  const flip = variant === "flip";
  const move = reduce ? still : spring;
  const groups = [...new Set(accounts.map((account) => account.group))];
  const waiting = accounts.reduce((sum, account) => sum + (account === current ? 0 : (account.count ?? 0)), 0);
  const row = "relative flex cursor-pointer items-center gap-2.5 rounded-xl px-2 outline-none select-none";
  const lit = (key: string) => near === key && <motion.span aria-hidden layoutId={reduce ? undefined : `${id}-near`} transition={{ type: "spring", stiffness: 520, damping: 36 }} className="absolute inset-0 rounded-xl bg-(--tint,color-mix(in_oklab,var(--foreground)_9%,transparent))" />;
  const at = (key: string) => ({ onFocus: () => setNear(key), onBlur: () => setNear("") });
  if (!current) return null;

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger aria-label={`${label}: ${current.name}${waiting ? `, ${waiting} new elsewhere` : ""}`} style={sized(size)} className={cn("flex w-60 max-w-full cursor-pointer items-center gap-2.5 rounded-2xl p-2 text-left text-sm text-foreground transition-colors hover:bg-foreground/7 data-[state=open]:bg-foreground/7", compact && "w-fit", focusRing, className)}>
        <span className="relative isolate size-9 shrink-0 perspective-[300px]">
          {stack && accounts.filter((account) => account !== current).slice(0, 2).map((account, i) => (
            <motion.span key={account.id} layoutId={reduce ? undefined : `${id}-face-${account.id}`} initial={false} animate={{ x: (i + 1) * (open && !reduce ? 12 : 8), scale: 1 - (i + 1) * 0.13, opacity: 1 - (i + 1) * 0.25 }} transition={reduce ? still : bouncy} style={{ zIndex: -i }} className="absolute inset-0"><Avatar name={account.name} src={account.src} icon={account.icon} className="size-9 rounded-xl text-sm" /></motion.span>
          ))}
          <AnimatePresence initial={false}>
            <motion.span
              key={current.id}
              layoutId={stack && !reduce ? `${id}-face-${current.id}` : undefined}
              initial={reduce || stack ? false : flip ? { rotateY: -180 } : { opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0 }}
              exit={stack ? { opacity: 0, transition: still } : reduce ? { opacity: 0, transition: still } : flip ? { rotateY: 180 } : { opacity: 0, scale: 0.4 }}
              transition={reduce ? still : flip ? { ...spring, stiffness: 160, damping: 18 } : bouncy}
              className="absolute inset-0 z-10 backface-hidden"
            >
              <Avatar name={current.name} src={current.src} icon={current.icon} className="size-9 rounded-xl text-sm" />
            </motion.span>
          </AnimatePresence>
          <AnimatePresence initial={false}>{waiting > 0 && <motion.span key="dot" aria-hidden initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={reduce ? still : bouncy} className="absolute -top-0.5 -right-0.5 z-20 size-3 rounded-full border-2 border-background bg-red-600" />}</AnimatePresence>
        </span>
        {!compact && (
          <>
            <span className={cn("grid min-w-0 flex-1 overflow-hidden", stack && accounts.length > 1 && "ml-3")}>
              <AnimatePresence initial={false}>
                <motion.span key={current.id} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -14, transition: { duration: reduce ? 0 : 0.12 } }} transition={move} className="col-start-1 row-start-1 min-w-0">
                  <span className="block truncate leading-5 font-medium">{current.name}</span>
                  {current.detail && <span className="block truncate text-xs text-muted-foreground">{current.detail}</span>}
                </motion.span>
              </AnimatePresence>
            </span>
            <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          </>
        )}
      </DropdownMenu.Trigger>
      <AnimatePresence>
        {open && (
          <DropdownMenu.Portal forceMount>
            <DropdownMenu.Content forceMount asChild align="start" sideOffset={6} collisionPadding={8} loop>
              <PopPanel variant={variant === "stack" ? "default" : variant} color={color} size={size} className="w-68 origin-(--radix-dropdown-menu-content-transform-origin) p-1.5">
                <DropdownMenu.RadioGroup
                  value={current.id}
                  onValueChange={(next) => {
                    setOwn(next);
                    if (next !== current.id) onValueChange?.(next);
                  }}
                >
                  {groups.map((group) => (
                    <DropdownMenu.Group key={group ?? ""}>
                      {group && <DropdownMenu.Label className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground">{group}</DropdownMenu.Label>}
                      {accounts.filter((account) => account.group === group).map((account) => (
                        <DropdownMenu.RadioItem key={account.id} value={account.id} textValue={account.name} {...at(account.id)} className={cn(row, "min-h-12 py-1.5", near === account.id && "text-(--tint-ink,inherit)")}>
                          {lit(account.id)}
                          <Avatar name={account.name} src={account.src} icon={account.icon} className="relative rounded-[10px]" />
                          <span className="relative min-w-0 flex-1">
                            <span className="block truncate leading-5 font-medium">{account.name}</span>
                            {account.detail && <span className="block truncate text-xs opacity-65">{account.detail}</span>}
                          </span>
                          {!!account.count && account !== current && <span className="relative rounded-full bg-red-600 px-1.5 text-xs leading-5 font-medium text-white tabular-nums">{account.count}</span>}
                          {account === current && <Check aria-hidden className="relative size-4 shrink-0" />}
                        </DropdownMenu.RadioItem>
                      ))}
                    </DropdownMenu.Group>
                  ))}
                </DropdownMenu.RadioGroup>
                {(onAdd || actions.length > 0) && <DropdownMenu.Separator className="mx-2 my-1.5 h-px bg-border" />}
                {[...(onAdd ? [{ label: addLabel, icon: <Plus />, danger: false, onSelect: onAdd }] : []), ...actions].map((action) => (
                  <DropdownMenu.Item key={action.label} onSelect={action.onSelect} {...at(`action-${action.label}`)} className={cn(row, "h-9", action.danger ? "text-destructive" : near === `action-${action.label}` && "text-(--tint-ink,inherit)")}>
                    {action.danger ? near === `action-${action.label}` && <span aria-hidden className="absolute inset-0 rounded-xl bg-destructive/12" /> : lit(`action-${action.label}`)}
                    <span aria-hidden className="relative flex w-8 justify-center [&_svg]:size-4">{action.icon}</span>
                    <span className="relative">{action.label}</span>
                  </DropdownMenu.Item>
                ))}
              </PopPanel>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        )}
      </AnimatePresence>
    </DropdownMenu.Root>
  );
}
