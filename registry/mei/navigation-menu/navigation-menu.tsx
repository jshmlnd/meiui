"use client";

import * as React from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { NavigationMenu as Primitive } from "radix-ui";
import { ChevronDown, Menu, PanelLeft, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/registry/mei/reduced-motion/use-reduced-motion";

export type NavigationItem = {
  label: string;
  /** Identifies the item; the label when left out. */
  value?: string;
  /** Renders a link. Without it the item is a button. */
  href?: string;
  icon?: React.ReactNode;
  badge?: string | number;
  /** Second line, shown in navbar and mega submenus. */
  description?: string;
  /** Turns the item into a submenu. One level deep; the dock ignores it. */
  items?: NavigationItem[];
  /** Starts this submenu unfolded in the sidebar. The one holding the current page always does. */
  defaultOpen?: boolean;
  /** Line under this item's panel in the mega menu. */
  footer?: React.ReactNode;
};

export type NavigationMenuProps = {
  items: NavigationItem[];
  variant?: "sidebar" | "navbar" | "mega" | "dock";
  /** The current page's item. */
  value?: string;
  /** Starts on the first item when left out. */
  defaultValue?: string;
  /** For client-side routing, call event.preventDefault() and navigate yourself. */
  onValueChange?: (value: string, event: React.MouseEvent) => void;
  /** Logo or name at the start of the sidebar or navbar. */
  brand?: React.ReactNode;
  /** Start the sidebar as a narrow strip of icons. */
  defaultCollapsed?: boolean;
  /** Any CSS color for the current item's marker and icon. Follows the theme when left out. */
  accent?: string;
  /** Corner radius in px. */
  radius?: number;
  /** Accessible name. */
  label?: string;
  className?: string;
};

type Part = { items: NavigationItem[]; current: string; go: (item: NavigationItem, event: React.MouseEvent) => void; radius: number };

const spring = { type: "spring" as const, stiffness: 420, damping: 34 };
const still = { duration: 0 };
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-ring";
const tint = "text-[var(--nav,var(--foreground))]";
const shell = "border border-border bg-card text-card-foreground shadow-xl";
const idOf = (item: NavigationItem) => item.value ?? item.label;
const holds = (item: NavigationItem, current: string) => idOf(item) === current || !!item.items?.some((i) => idOf(i) === current);

/** A link when the item has an href, a button otherwise. */
function Go({ item, current, go, onClick, ...props }: { item: NavigationItem; current: string; go: Part["go"] } & React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<never> }) {
  const shared = {
    ...props,
    "aria-current": idOf(item) === current ? ("page" as const) : undefined,
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      go(item, e);
      onClick?.(e); // Radix closes the navbar's submenu through this
    },
  };
  return item.href ? <a href={item.href} {...shared} /> : <button type="button" {...shared} />;
}

function Badge({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("shrink-0 rounded-full bg-[var(--nav,var(--foreground))] px-1.5 text-[11px] leading-[18px] font-semibold text-background tabular-nums", className)}>{children}</span>;
}

/** The vertical list: the sidebar's body, and what a navbar unfolds in narrow spaces. */
function Tree({ items, current, go, radius, collapsed = false, onExpand }: Part & { collapsed?: boolean; onExpand?: () => void }) {
  const reduce = useReducedMotion();
  const glide = React.useId();
  // only what was opened or folded here; anything else goes by its defaultOpen, also when it is added later
  const [open, setOpen] = React.useState<Record<string, boolean>>(() => Object.fromEntries(items.filter((i) => i.items && holds(i, current)).map((i) => [idOf(i), true])));
  // arriving on a page from elsewhere opens the submenu that holds it
  const [seen, setSeen] = React.useState(current);
  if (seen !== current) {
    setSeen(current);
    const parent = items.find((i) => i.items && holds(i, current));
    if (parent) setOpen({ ...open, [idOf(parent)]: true });
  }
  const t = reduce ? still : spring;
  const pill = (
    <motion.span layoutId={glide} aria-hidden className="absolute inset-0 bg-muted" style={{ borderRadius: radius }} transition={t}>
      <span className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-[var(--nav,var(--foreground))]" />
    </motion.span>
  );
  const row = cn("relative flex h-10 w-full cursor-pointer items-center gap-3 overflow-hidden px-3 text-left text-sm font-medium whitespace-nowrap transition-colors hover:text-foreground motion-reduce:transition-none [&_svg]:size-5 [&_svg]:shrink-0", focus, "focus-visible:ring-inset");
  const text = cn("relative min-w-0 flex-1 truncate transition-opacity duration-200 motion-reduce:transition-none", collapsed && "opacity-0");

  return (
    <ul className="grid grid-cols-1 gap-1">
      {items.map((item) => {
        const id = idOf(item);
        const expanded = !collapsed && (open[id] ?? !!item.defaultOpen);
        // the marker sits on the current page, or on its parent while that is folded
        const marked = id === current || (holds(item, current) && !expanded);
        const inside = (
          <>
            {marked && pill}
            {item.icon && <span aria-hidden className={cn("relative flex transition-colors motion-reduce:transition-none", holds(item, current) && tint)}>{item.icon}</span>}
            <span className={text}>{item.label}</span>
            {item.badge !== undefined && !collapsed && <Badge className="relative">{item.badge}</Badge>}
          </>
        );
        const look = { style: { borderRadius: radius }, title: collapsed ? item.label : undefined, className: cn(row, holds(item, current) ? "text-foreground" : "text-muted-foreground") };
        if (!item.items) return <li key={id}><Go item={item} current={current} go={go} {...look}>{inside}</Go></li>;
        return (
          <li key={id}>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => {
                if (collapsed) onExpand?.();
                setOpen({ ...open, [id]: !expanded });
              }}
              {...look}
            >
              {inside}
              {!collapsed && <ChevronDown aria-hidden className={cn("relative !size-4 transition-transform duration-300 motion-reduce:transition-none", !expanded && "-rotate-90")} />}
            </button>
            <AnimatePresence initial={false}>
              {expanded && (
                <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={reduce ? still : { ...spring, stiffness: 340 }} className="overflow-hidden">
                  <motion.ul
                    className={cn("mt-1 grid grid-cols-1 gap-1 border-l border-border pl-2", item.icon ? "ml-[21px]" : "ml-3")}
                    initial="closed"
                    animate="open"
                    exit="closed"
                    variants={{ open: { transition: { staggerChildren: 0.04 } } }}
                  >
                    {item.items.map((sub) => (
                      <motion.li key={idOf(sub)} variants={reduce ? undefined : { closed: { opacity: 0, x: -10 }, open: { opacity: 1, x: 0, transition: spring } }}>
                        <Go item={sub} current={current} go={go} style={{ borderRadius: radius }} className={cn(row, "h-9", idOf(sub) === current ? "text-foreground" : "text-muted-foreground")}>
                          {idOf(sub) === current && pill}
                          <span className={text}>{sub.label}</span>
                          {sub.badge !== undefined && <Badge className="relative">{sub.badge}</Badge>}
                        </Go>
                      </motion.li>
                    ))}
                  </motion.ul>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}

function Sidebar({ brand, defaultCollapsed = false, label, className, style, ...part }: Part & Pick<NavigationMenuProps, "brand" | "defaultCollapsed" | "label" | "className"> & { style: React.CSSProperties }) {
  const reduce = useReducedMotion();
  const [collapsed, setCollapsed] = React.useState(defaultCollapsed);
  const canCollapse = part.items.every((i) => i.icon); // a strip without icons would be blank
  return (
    // 70 px = one icon row plus padding, so the icons stay put while the rest slides away
    <motion.nav layoutScroll aria-label={label} initial={false} animate={{ width: collapsed ? 70 : 248 }} transition={reduce ? still : spring} style={style} className={cn(shell, "flex h-full shrink-0 flex-col gap-3 overflow-x-hidden overflow-y-auto p-3", className)}>
      {(brand || canCollapse) && (
        <div className="flex h-10 shrink-0 items-center">
          <div inert={collapsed} className={cn("min-w-0 flex-1 overflow-hidden whitespace-nowrap transition-opacity duration-200 motion-reduce:transition-none", collapsed ? "opacity-0" : "pl-2")}>{brand}</div>
          {canCollapse && (
            <button type="button" aria-label="Sidebar" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)} style={{ borderRadius: part.radius }} className={cn("flex h-10 w-11 shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground motion-reduce:transition-none", focus, "focus-visible:ring-inset")}>
              <PanelLeft aria-hidden className={cn("size-5 transition-transform duration-300 motion-reduce:transition-none", collapsed && "rotate-180")} />
            </button>
          )}
        </div>
      )}
      <Tree {...part} collapsed={collapsed} onExpand={() => setCollapsed(false)} />
    </motion.nav>
  );
}

function Navbar({ items, current, go, radius, brand, label, className, style }: Part & Pick<NavigationMenuProps, "brand" | "label" | "className"> & { style: React.CSSProperties }) {
  const reduce = useReducedMotion();
  const glide = React.useId();
  const [open, setOpen] = React.useState(""); // the submenu showing
  const [hover, setHover] = React.useState<string | null>(null);
  const [unfolded, setUnfolded] = React.useState(false); // the narrow layout's list
  const t = reduce ? still : spring;
  const active = items.find((i) => holds(i, current));
  const lit = hover ?? (open || (active ? idOf(active) : "")); // the pill follows the pointer, then goes home
  const tab = cn("relative flex h-10 cursor-pointer items-center gap-2 px-3.5 text-sm font-medium whitespace-nowrap transition-colors motion-reduce:transition-none [&_svg]:size-4", focus);

  return (
    <div className={cn("@container relative z-10 w-full", className)}>
      <div style={style} className={cn(shell, "p-2")}>
        <Primitive.Root aria-label={label} value={open} onValueChange={setOpen} delayDuration={80} className="flex h-10 items-center gap-4">
          {brand && <div className="shrink-0 pl-2">{brand}</div>}
          <Primitive.List className="hidden items-center gap-1 @xl:flex" onPointerLeave={() => setHover(null)}>
            {items.map((item) => {
              const id = idOf(item);
              const look = { style: { borderRadius: radius }, className: cn(tab, lit === id || holds(item, current) ? "text-foreground" : "text-muted-foreground") };
              const inside = (
                <>
                  {lit === id && <motion.span layoutId={glide} aria-hidden className="absolute inset-0 bg-muted" style={{ borderRadius: radius }} transition={t} />}
                  {item.icon && <span aria-hidden className={cn("relative flex", holds(item, current) && tint)}>{item.icon}</span>}
                  <span className="relative">{item.label}</span>
                  {item.badge !== undefined && <Badge className="relative">{item.badge}</Badge>}
                </>
              );
              return (
                <Primitive.Item key={id} value={id} className="relative" onPointerEnter={() => setHover(id)}>
                  {!item.items ? (
                    <Primitive.Link asChild><Go item={item} current={current} go={go} {...look}>{inside}</Go></Primitive.Link>
                  ) : (
                    <>
                      <Primitive.Trigger {...look}>
                        {inside}
                        <ChevronDown aria-hidden className={cn("relative !size-3.5 transition-transform duration-300 motion-reduce:transition-none", open === id && "rotate-180")} />
                      </Primitive.Trigger>
                      <AnimatePresence>
                        {open === id && (
                          <Primitive.Content forceMount asChild>
                            <motion.div
                              className="absolute top-full left-0 z-50 pt-4"
                              style={{ transformOrigin: "top left" }}
                              initial="closed"
                              animate="open"
                              exit="closed"
                              variants={reduce ? undefined : { closed: { opacity: 0, y: -8, scale: 0.96, transition: { duration: 0.14 } }, open: { opacity: 1, y: 0, scale: 1, transition: { ...spring, staggerChildren: 0.04 } } }}
                            >
                              <ul style={{ borderRadius: radius + 6 }} className={cn(shell, "grid w-72 gap-1 p-1.5")}>
                                {item.items.map((sub) => (
                                  <motion.li key={idOf(sub)} variants={reduce ? undefined : { closed: { opacity: 0, y: -8 }, open: { opacity: 1, y: 0, transition: spring } }}>
                                    <Primitive.Link asChild>
                                      <Go item={sub} current={current} go={go} style={{ borderRadius: radius }} className={cn("group flex w-full cursor-pointer items-center gap-3 p-2 text-left text-sm transition-colors hover:bg-muted motion-reduce:transition-none", focus, idOf(sub) === current && "bg-muted")}>
                                        {sub.icon && <span aria-hidden style={{ borderRadius: Math.max(0, radius - 2) }} className={cn("flex size-10 shrink-0 items-center justify-center border border-border bg-background [&_svg]:size-4 [&_svg]:transition-transform [&_svg]:duration-300 group-hover:[&_svg]:scale-115 motion-reduce:[&_svg]:transition-none", idOf(sub) === current && tint)}>{sub.icon}</span>}
                                        <span className="min-w-0 flex-1">
                                          <span className="block font-medium">{sub.label}</span>
                                          {sub.description && <span className="block text-xs text-muted-foreground">{sub.description}</span>}
                                        </span>
                                        {sub.badge !== undefined && <Badge>{sub.badge}</Badge>}
                                      </Go>
                                    </Primitive.Link>
                                  </motion.li>
                                ))}
                              </ul>
                            </motion.div>
                          </Primitive.Content>
                        )}
                      </AnimatePresence>
                    </>
                  )}
                </Primitive.Item>
              );
            })}
          </Primitive.List>
          <button type="button" aria-label="Menu" aria-expanded={unfolded} onClick={() => setUnfolded(!unfolded)} style={{ borderRadius: radius }} className={cn("ml-auto flex size-10 shrink-0 cursor-pointer items-center justify-center transition-colors hover:bg-muted motion-reduce:transition-none @xl:hidden", focus)}>
            <motion.span key={String(unfolded)} className="flex" initial={reduce ? false : { rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} transition={t}>
              {unfolded ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
            </motion.span>
          </button>
        </Primitive.Root>
        <AnimatePresence initial={false}>
          {unfolded && (
            <motion.nav aria-label={label} className="overflow-hidden @xl:hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={t}>
              <div className="pt-2">
                <Tree items={items} current={current} radius={radius} go={(item, e) => { setUnfolded(false); go(item, e); }} />
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Tabs over one wide panel that slides and resizes as you move between them. */
function MegaMenu({ items, current, go, radius, label, className, style }: Part & Pick<NavigationMenuProps, "label" | "className"> & { style: React.CSSProperties }) {
  const reduce = useReducedMotion();
  const glide = React.useId();
  const [open, setOpen] = React.useState("");
  const [dir, setDir] = React.useState(0); // which side the next panel slides in from
  const index = (id: string) => items.findIndex((i) => idOf(i) === id);
  const t = reduce ? still : spring;
  return (
    <Primitive.Root
      aria-label={label}
      value={open}
      onValueChange={(next) => {
        setDir(open && next ? Math.sign(index(next) - index(open)) : 0);
        setOpen(next);
      }}
      delayDuration={80}
      style={{ ...style, borderRadius: undefined }}
      className={cn("@container relative z-10 w-full", className)}
    >
      <Primitive.List className="flex flex-wrap items-center gap-1">
        {items.map((item) => {
          const id = idOf(item);
          const look = { style: { borderRadius: radius }, className: cn("relative flex h-9 cursor-pointer items-center gap-1.5 px-2.5 text-sm font-semibold whitespace-nowrap transition-colors hover:text-foreground motion-reduce:transition-none @xs:px-4 [&_svg]:size-4", focus, open === id || holds(item, current) ? "text-foreground" : "text-muted-foreground") };
          const inside = (
            <>
              {open === id && <motion.span layoutId={glide} aria-hidden className="absolute inset-0 bg-muted" style={{ borderRadius: radius }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t} />}
              {item.icon && <span aria-hidden className={cn("relative flex", holds(item, current) && tint)}>{item.icon}</span>}
              <span className="relative">{item.label}</span>
              {item.badge !== undefined && <Badge className="relative">{item.badge}</Badge>}
            </>
          );
          if (!item.items) return <Primitive.Item key={id} value={id}><Primitive.Link asChild><Go item={item} current={current} go={go} {...look}>{inside}</Go></Primitive.Link></Primitive.Item>;
          return (
            <Primitive.Item key={id} value={id}>
              <Primitive.Trigger {...look}>
                {inside}
                <ChevronDown aria-hidden className={cn("relative !size-3 transition-transform duration-300 motion-reduce:transition-none", open === id && "rotate-180")} />
              </Primitive.Trigger>
              {/* sized by the menu's own width, so the panel fits narrow containers too */}
              <Primitive.Content className="w-[min(33rem,100cqw)] p-1">
                <motion.ul
                  initial="closed"
                  animate={open === id ? "open" : "closed"}
                  variants={reduce ? undefined : { closed: { x: dir * 48, opacity: dir ? 0 : 1 }, open: { x: 0, opacity: 1, transition: { ...spring, staggerChildren: 0.035 } } }}
                  style={{ borderRadius: radius + 4 }}
                  className="grid gap-1 border border-border bg-card p-2 shadow-sm @md:grid-cols-2"
                >
                  {item.items.map((sub) => (
                    <motion.li key={idOf(sub)} variants={reduce ? undefined : { closed: { opacity: 0, y: 10 }, open: { opacity: 1, y: 0, transition: spring } }}>
                      <Primitive.Link asChild>
                        <Go item={sub} current={current} go={go} style={{ borderRadius: radius }} className={cn("group flex size-full cursor-pointer items-start gap-2.5 p-2 text-left transition-colors hover:bg-muted/60 motion-reduce:transition-none", focus, idOf(sub) === current && "bg-muted")}>
                          {sub.icon && <span aria-hidden style={{ borderRadius: Math.max(0, radius - 2) }} className={cn("flex size-11 shrink-0 items-center justify-center border border-border bg-background [&_svg]:size-5 [&_svg]:transition-transform [&_svg]:duration-300 group-hover:[&_svg]:scale-115 motion-reduce:[&_svg]:transition-none", tint)}>{sub.icon}</span>}
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold">{sub.label}</span>
                            {sub.description && <span className="block text-xs text-muted-foreground">{sub.description}</span>}
                          </span>
                          {sub.badge !== undefined && <Badge>{sub.badge}</Badge>}
                        </Go>
                      </Primitive.Link>
                    </motion.li>
                  ))}
                </motion.ul>
                {item.footer && <div className="px-2 pt-2 pb-1.5 text-sm text-muted-foreground [&_a]:font-semibold [&_a]:text-foreground">{item.footer}</div>}
              </Primitive.Content>
            </Primitive.Item>
          );
        })}
      </Primitive.List>
      <div className="pointer-events-none absolute top-full left-0 z-50 pt-2">
        {/* always mounted, so it can fade out and glide between sizes with plain transitions */}
        <Primitive.Viewport
          forceMount
          style={{ borderRadius: radius + 8 }}
          className="box-content h-[var(--radix-navigation-menu-viewport-height)] w-[var(--radix-navigation-menu-viewport-width)] origin-top-left overflow-hidden border border-border bg-background text-foreground shadow-xl transition-[width,height,opacity,scale,visibility] duration-250 ease-out data-[state=closed]:invisible data-[state=closed]:scale-95 data-[state=closed]:opacity-0 data-[state=open]:pointer-events-auto motion-reduce:transition-none"
        />
      </div>
    </Primitive.Root>
  );
}

function DockItem({ item, current, go, radius, pointer }: Omit<Part, "items"> & { item: NavigationItem; pointer: MotionValue<number> }) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLLIElement>(null);
  const [named, setNamed] = React.useState(false);
  const [hops, setHops] = React.useState(0);
  // the nearer the pointer, the bigger the icon
  const near = useTransform(pointer, (x) => {
    const box = ref.current?.getBoundingClientRect();
    return box ? x - box.left - box.width / 2 : Infinity;
  });
  const size = useSpring(useTransform(near, [-130, 0, 130], [44, 68, 44]), { stiffness: 320, damping: 24, mass: 0.4 });
  const on = idOf(item) === current;
  return (
    <motion.li ref={ref} style={{ width: size, height: size }} className="relative" onPointerEnter={() => setNamed(true)} onPointerLeave={() => setNamed(false)} onFocus={() => setNamed(true)} onBlur={() => setNamed(false)}>
      <AnimatePresence>
        {named && (
          <motion.span aria-hidden className="pointer-events-none absolute bottom-full left-1/2 mb-2 rounded-lg border border-border bg-popover px-2.5 py-1 text-xs font-medium whitespace-nowrap text-popover-foreground shadow-md" initial={{ opacity: 0, y: reduce ? 0 : 6, x: "-50%" }} animate={{ opacity: 1, y: 0, x: "-50%" }} exit={{ opacity: 0, y: reduce ? 0 : 4, x: "-50%" }} transition={{ duration: 0.15 }}>
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>
      <motion.div key={hops} className="size-full" animate={hops && !reduce ? { y: [0, -16, 0, -5, 0] } : undefined} transition={{ duration: 0.55, times: [0, 0.35, 0.65, 0.82, 1], ease: "easeInOut" }}>
        <Go
          item={item}
          current={current}
          go={(i, e) => { setHops((h) => h + 1); go(i, e); }}
          aria-label={item.badge === undefined ? item.label : `${item.label}, ${item.badge}`}
          style={{ borderRadius: radius }}
          className={cn("relative flex size-full cursor-pointer items-center justify-center border border-border bg-muted transition-colors motion-reduce:transition-none [&_svg]:size-[45%]", focus, on ? tint : "text-muted-foreground hover:text-foreground")}
        >
          <span aria-hidden className="contents">{item.icon ?? item.label[0]}</span>
          {item.badge !== undefined && <Badge className="absolute -top-1.5 -right-1.5">{item.badge}</Badge>}
        </Go>
      </motion.div>
      {on && <motion.span aria-hidden initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={spring} className="absolute -bottom-2 left-1/2 -ml-0.5 size-1 rounded-full bg-[var(--nav,var(--foreground))]" />}
    </motion.li>
  );
}

function Dock({ items, label, className, style, ...part }: Part & Pick<NavigationMenuProps, "label" | "className"> & { style: React.CSSProperties }) {
  const reduce = useReducedMotion();
  const pointer = useMotionValue(Infinity);
  return (
    <nav aria-label={label} className={cn("w-fit", className)}>
      {/* fixed height: growing icons rise out of the top */}
      <ul style={style} onPointerMove={(e) => e.pointerType === "mouse" && !reduce && pointer.set(e.clientX)} onPointerLeave={() => pointer.set(Infinity)} className={cn(shell, "flex h-[70px] items-end gap-2 px-3 pb-3")}>
        {items.map((item) => <DockItem key={idOf(item)} item={item} pointer={pointer} {...part} />)}
      </ul>
    </nav>
  );
}

/** Site or app navigation as a sidebar, a navbar, a mega menu or a dock. Give items an `icon` or a submenu and every layout uses them. */
export function NavigationMenu({ items, variant = "sidebar", value, defaultValue, onValueChange, brand, defaultCollapsed, accent, radius = 18, label = "Main", className }: NavigationMenuProps) {
  const [inner, setInner] = React.useState(() => {
    const first = items.flatMap((i) => i.items ?? [i])[0];
    return defaultValue ?? (first ? idOf(first) : "");
  });
  const shared = {
    items,
    label,
    className,
    current: value ?? inner,
    go: (item: NavigationItem, event: React.MouseEvent) => {
      if (value === undefined) setInner(idOf(item));
      onValueChange?.(idOf(item), event);
    },
    radius: Math.max(0, radius - 8),
    style: { borderRadius: radius, ...(accent && { "--nav": accent }) } as React.CSSProperties,
  };
  if (variant === "navbar") return <Navbar {...shared} brand={brand} />;
  if (variant === "mega") return <MegaMenu {...shared} />;
  if (variant === "dock") return <Dock {...shared} />;
  return <Sidebar {...shared} brand={brand} defaultCollapsed={defaultCollapsed} />;
}
