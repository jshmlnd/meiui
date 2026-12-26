"use client";

import { Bell, BellOff, CheckCheck, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Popover } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { bouncy, boxOf, focusRing, iconButton, spring, still, thinScroll } from "@/registry/mei/app-look/app-look";
import { Avatar } from "@/registry/mei/avatar/avatar";
import { Segments } from "@/registry/mei/fields/fields";
import { Goo } from "@/registry/mei/goo/goo";
import { PopPanel } from "@/registry/mei/pop-panel/pop-panel";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";
import { Roll } from "@/registry/mei/roll/roll";
import { sized, tint, type Size } from "@/registry/mei/tint/tint";

/**
 * default: a bell with a list behind it.
 * panel: the list on the page, without a bell.
 * grouped: a bell, and a list with headings.
 * gooey: a bell with a liquid badge, and a drop that spreads into the list.
 * glass: a bell with a see-through list.
 */
export type NotificationCenterVariant = "default" | "panel" | "grouped" | "gooey" | "glass";
export type AppNotification = {
  id: string;
  title: React.ReactNode;
  text?: React.ReactNode;
  /** In your own words, such as "5 min". */
  when?: string;
  read?: boolean;
  /** Who it is from, for a picture or initials. */
  person?: string;
  src?: string;
  /** Instead of a person. */
  icon?: React.ReactNode;
  /** The heading it stands under with the look grouped, such as Today. */
  group?: string;
  /** Where a press leads. */
  href?: string;
};

export type NotificationCenterProps = {
  /** The newest first. */
  notifications: AppNotification[];
  /** Some were read: one that was pressed, or all of them. */
  onRead?: (ids: string[]) => void;
  /** Lets people push one away. */
  onDismiss?: (id: string) => void;
  /** One was pressed. */
  onSelect?: (notification: AppNotification) => void;
  /** What the list is called. */
  title?: string;
  open?: boolean;
  /** Whether the list behind the bell shows. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Which side of the bell the list lines up with. */
  align?: "start" | "center" | "end";
  /** How big the bell, the list and the letters are. */
  size?: Size;
  variant?: NotificationCenterVariant;
  /** Any CSS color for the badge and what is unread. */
  color?: string;
  /** Merged onto the bell, or onto the list with the look panel. */
  className?: string;
};

function List({ notifications, onRead, onDismiss, onSelect, title, variant }: Required<Pick<NotificationCenterProps, "notifications" | "title" | "variant">> & Pick<NotificationCenterProps, "onRead" | "onDismiss" | "onSelect">) {
  const reduce = useReducedMotion();
  const [show, setShow] = useState("all");
  const [gone, setGone] = useState<Record<string, number>>({});
  const move = reduce ? still : spring;
  const unread = notifications.filter(({ read }) => !read);
  const shown = show === "all" ? notifications : unread;
  const push = (id: string, to: number) => {
    setGone({ ...gone, [id]: to });
    onDismiss?.(id);
  };
  return (
    <div className="flex max-h-[inherit] min-w-0 flex-col">
      <header className="flex shrink-0 items-center gap-2 border-b border-border py-2.5 pr-2.5 pl-4">
        <h3 className="mr-auto truncate font-medium">{title}</h3>
        <Segments label="Show" value={show} onChange={setShow} gooey={variant === "gooey"} options={[{ value: "all", label: "All" }, { value: "unread", label: "Unread" }]} />
        {onRead && <button type="button" aria-label="Mark all as read" title="Mark all as read" disabled={!unread.length} onClick={() => onRead(unread.map(({ id }) => id))} className={iconButton}><CheckCheck /></button>}
      </header>
      <ul className={cn("min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-1.5", thinScroll)}>
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((one, i) => {
            const words = <><span className="block text-pretty">{one.title}</span>{one.text && <span className="mt-0.5 line-clamp-2 text-muted-foreground">{one.text}</span>}{one.when && <span className="mt-0.5 block text-xs text-muted-foreground">{one.when}</span>}</>;
            const press = () => {
              if (!one.read) onRead?.([one.id]);
              onSelect?.(one);
            };
            const look = cn("block min-w-0 flex-1 cursor-pointer text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset");
            return (
              <motion.li
                key={one.id}
                layout={reduce ? false : "position"}
                custom={gone[one.id] ?? 1}
                variants={{ away: (to: number) => (reduce ? { opacity: 0, transition: still } : { opacity: 0, x: to * 160, transition: { duration: 0.2 } }) }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: -14 }}
                animate={{ opacity: 1, y: 0 }}
                exit="away"
                transition={{ ...move, delay: reduce ? 0 : Math.min(i, 8) * 0.03 }}
              >
                {variant === "grouped" && one.group && one.group !== shown[i - 1]?.group && <p className="px-2.5 pt-2.5 pb-1 text-xs font-medium text-muted-foreground">{one.group}</p>}
                <motion.div
                  drag={onDismiss && !reduce ? "x" : false}
                  dragSnapToOrigin
                  dragDirectionLock
                  dragElastic={0.7}
                  dragConstraints={{ left: 0, right: 0 }}
                  onDragEnd={(_, { offset, velocity }) => { if (Math.abs(offset.x) > 90 || Math.abs(velocity.x) > 600) push(one.id, offset.x < 0 ? -1 : 1); }}
                  className="group/one relative flex touch-pan-y items-start gap-3 rounded-xl p-2.5 transition-colors hover:bg-foreground/5"
                >
                  <span className="relative shrink-0">
                    <Avatar name={one.person ?? "Notification"} src={one.src} icon={one.icon} className="size-9" />
                    <motion.span initial={false} animate={{ scale: one.read ? 0 : 1 }} transition={reduce ? still : bouncy} className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-popover bg-(--tint,#2563EB)" />
                  </span>
                  {one.href ? <a href={one.href} onClick={press} draggable={false} className={look}>{words}{!one.read && <span className="sr-only">, unread</span>}</a> : <button type="button" onClick={press} className={look}>{words}{!one.read && <span className="sr-only">, unread</span>}</button>}
                  {onDismiss && <button type="button" aria-label="Remove this notification" title="Remove" onClick={() => push(one.id, 1)} className={cn(iconButton, "relative z-10 -mt-1 -mr-1 opacity-0 group-focus-within/one:opacity-100 group-hover/one:opacity-100 pointer-coarse:opacity-100")}><X /></button>}
                </motion.div>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {!shown.length && <motion.li initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={move} className="flex flex-col items-center gap-2.5 py-12 text-muted-foreground"><BellOff aria-hidden className="size-6" strokeWidth={1.5} />{show === "unread" && notifications.length ? "You have read everything" : "Nothing new"}</motion.li>}
      </ul>
    </div>
  );
}

/** What happened while you were away, behind a bell or on the page. */
export function NotificationCenter({ title = "Notifications", open, defaultOpen = false, onOpenChange, align = "end", variant = "default", size, color, className, ...list }: NotificationCenterProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [own, setOwn] = useState(defaultOpen);
  const shown = open ?? own;
  const unread = list.notifications.filter(({ read }) => !read).length;
  const gooey = variant === "gooey" && !reduce;
  if (variant === "panel") return <section aria-label={title} style={{ ...tint(color), ...sized(size) }} className={cn("max-h-112 w-full max-w-sm min-w-0 overflow-hidden text-sm", boxOf(variant), className)}><List {...list} title={title} variant={variant} /></section>;
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  const badge = unread > 0;
  return (
    <Popover.Root open={shown} onOpenChange={change}>
      <Popover.Trigger aria-label={`${title}${unread ? `, ${unread} unread` : ""}`} style={{ ...tint(color), ...sized(size) }} className={cn("relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-sm text-foreground", focusRing, className)}>
        <span aria-hidden className="absolute -inset-2" style={gooey ? { filter: `url(#${id})` } : undefined}>
          {gooey && <Goo id={id} blur={3} />}
          <span className={cn("absolute inset-2 rounded-full transition-colors", gooey ? "bg-[color-mix(in_oklab,var(--foreground)_10%,var(--background))]" : variant === "glass" ? "border border-foreground/15 bg-card/60 backdrop-blur-md" : "bg-foreground/8 in-hover:bg-foreground/14", shown && !gooey && "bg-foreground/14")} />
          <motion.span initial={false} animate={{ scale: badge ? 1 : 0, x: badge ? 0 : -8, y: badge ? 0 : 8 }} transition={reduce ? still : bouncy} className="absolute top-1 right-1 h-4.5 min-w-4.5 rounded-full bg-(--tint,#DC2626) px-1" ><span className="invisible text-[0.6875rem] font-semibold">{unread > 99 ? "99+" : unread}</span></motion.span>
        </span>
        {/* it rings when one more comes in */}
        <motion.span key={unread} aria-hidden initial={false} animate={badge && !reduce ? { rotate: [0, 16, -14, 9, -5, 0] } : undefined} transition={{ duration: 0.7 }} className="relative flex origin-top"><Bell className="size-4.5" /></motion.span>
        <AnimatePresence>{badge && <motion.span key="count" aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.15 }} className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center px-1 text-[0.6875rem] font-semibold text-(--tint-ink,#fff)"><Roll value={unread > 99 ? "99+" : unread} /></motion.span>}</AnimatePresence>
      </Popover.Trigger>
      <AnimatePresence>
        {shown && (
          <Popover.Portal forceMount>
            <Popover.Content forceMount asChild aria-label={title} align={align} sideOffset={10} collisionPadding={8}>
              <PopPanel variant={variant === "gooey" || variant === "glass" ? variant : "default"} color={color} size={size} className="w-96"><div className="max-h-[min(28rem,var(--radix-popover-content-available-height))]"><List {...list} title={title} variant={variant} /></div></PopPanel>
            </Popover.Content>
          </Popover.Portal>
        )}
      </AnimatePresence>
    </Popover.Root>
  );
}
