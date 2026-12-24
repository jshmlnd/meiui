"use client";

import { Command } from "cmdk";
import { CornerDownLeft, FileText, Folder, Image as ImageIcon, Search } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Dialog, VisuallyHidden } from "radix-ui";
import { isValidElement, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { tint } from "@/registry/mei/tint/tint";

export type SearchItemType = "folder" | "doc" | "image";
/**
 * Any icon from any library: a component that accepts className/style (lucide-react, react-icons,
 * @heroicons/react, Phosphor, Tabler...) or a ready element such as <FaFolder /> or <img src="..." />.
 */
export type SearchIcon = React.ComponentType<{ className?: string; style?: React.CSSProperties }> | React.ReactElement;

const renderIcon = (icon: SearchIcon, className: string, style?: React.CSSProperties) =>
  isValidElement(icon) ? (
    <span className={cn("inline-flex items-center justify-center [&>svg]:size-full", className)} style={style}>{icon}</span>
  ) : (
    (() => { const Icon = icon as React.ComponentType<{ className?: string; style?: React.CSSProperties }>; return <Icon className={className} style={style} />; })()
  );
export type SearchIcons = Partial<Record<SearchItemType, SearchIcon>>;
/** `icon` overrides the icon for this one row. */
export type SearchItem = { id: string; title: string; type: SearchItemType; href?: string; icon?: SearchIcon };

const kinds = {
  folder: { Icon: Folder, color: "#F5B544", tile: "bg-amber-500/15" },
  doc: { Icon: FileText, color: "#7AA2F7", tile: "bg-blue-500/15" },
  image: { Icon: ImageIcon, color: "#B392F0", tile: "bg-violet-500/15" },
};

const Kbd = ({ children }: { children: React.ReactNode }) => (
  <kbd className="rounded-md bg-muted px-1.5 py-0.5 font-sans text-xs font-medium text-muted-foreground">{children}</kbd>
);

export type SearchDockVariant = "pill" | "rounded" | "filled" | "outline" | "glass";

const modalStyles: Record<SearchDockVariant, { overlay: string; panel: string; field: string; heading?: string; row: string; active: string; activeText?: string }> = {
  pill: {
    overlay: "bg-background/60 backdrop-blur-sm",
    panel: "rounded-2xl border border-border bg-card",
    field: "border-b border-border px-4 py-3",
    row: "rounded-lg px-2",
    active: "bg-muted",
  },
  rounded: {
    overlay: "bg-background/60 backdrop-blur-sm",
    panel: "rounded-[1.75rem] border border-border bg-card",
    field: "mx-3 mt-3 rounded-full border border-border bg-background/50 px-4 py-2.5",
    heading: "[&_[cmdk-group-heading]]:px-3",
    row: "rounded-full px-3",
    active: "bg-muted",
  },
  filled: {
    overlay: "bg-background/60 backdrop-blur-sm",
    panel: "rounded-2xl bg-muted",
    field: "mx-2 mt-2 rounded-xl bg-background/60 px-3 py-2.5",
    row: "rounded-xl px-2",
    active: "bg-primary",
    activeText: "text-primary-foreground",
  },
  outline: {
    overlay: "bg-background/60 backdrop-blur-sm",
    panel: "rounded-2xl border-2 border-foreground/25 bg-background",
    field: "border-b-2 border-foreground/25 px-4 py-3",
    row: "rounded-lg px-2",
    active: "border-2 border-foreground/60",
  },
  glass: {
    overlay: "bg-background/20", // light and unblurred, so the glass has something to blur
    panel: "rounded-2xl border border-white/50 bg-card/70 bg-linear-to-br from-white/20 to-transparent backdrop-blur-2xl backdrop-saturate-150 dark:border-white/20 dark:from-white/10",
    field: "border-b border-foreground/10 px-4 py-3",
    row: "rounded-lg px-2",
    active: "bg-foreground/10",
  },
};

export function SearchModal({
  open, onOpenChange, items, onSelect, placeholder = "Search files...", groupLabel = "Recent files", emptyLabel = "No results", showIcons = true, icons, searchIcon = Search, variant = "pill", color, className,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  items: SearchItem[];
  onSelect(item: SearchItem): void;
  placeholder?: string;
  groupLabel?: string;
  emptyLabel?: string;
  /** Show the folder / doc / image icon on each result row. */
  showIcons?: boolean;
  /** Swap the icon per item type; an item's own `icon` still wins. */
  icons?: SearchIcons;
  /** Replace the magnifier in the input. */
  searchIcon?: SearchIcon;
  /** Look of the modal: pill (the default card), rounded, filled, outline or glass. */
  variant?: SearchDockVariant;
  /** Any CSS color for the magnifier and the picked result. Its text turns black or white to suit. */
  color?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const look = modalStyles[variant];
  const [active, setActive] = useState("");
  const fade = { duration: reduce ? 0 : 0.15 };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className={cn("fixed inset-0 z-50", look.overlay)}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade} />
            </Dialog.Overlay>
            <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[20vh] pointer-events-none">
              <Dialog.Content asChild forceMount aria-describedby={undefined}>
                <motion.div
                  style={tint(color)}
                  className={cn("pointer-events-auto w-full max-w-[456px] overflow-hidden text-card-foreground shadow-2xl outline-none", look.panel, className)}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }} animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: reduce ? 1 : 0.96 }} transition={fade}>
                  <VisuallyHidden.Root asChild><Dialog.Title>Search</Dialog.Title></VisuallyHidden.Root>
                  <Command
                    value={active}
                    onValueChange={setActive}
                    // match on the title only, so ids never affect results
                    filter={(_, search, keywords) => (keywords?.join(" ").toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0)}
                  >
                    <div className={cn("flex items-center gap-3", look.field)}>
                      {renderIcon(searchIcon, "size-4 shrink-0 text-(color:--tint,var(--muted-foreground))")}
                      <Command.Input autoFocus placeholder={placeholder}
                        className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
                      <Kbd>Esc</Kbd>
                    </div>
                    <Command.List className="max-h-[min(24rem,50vh)] scroll-py-2 overflow-y-auto overscroll-contain p-2 [scrollbar-width:thin]">
                      <Command.Empty className="py-6 text-center text-sm text-muted-foreground">{emptyLabel}</Command.Empty>
                      <Command.Group heading={groupLabel}
                        className={cn("[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground", look.heading)}>
                        {items.map((item) => {
                          const { color, tile } = kinds[item.type];
                          const icon: SearchIcon = item.icon ?? icons?.[item.type] ?? kinds[item.type].Icon;
                          const isActive = active === item.id;
                          return (
                            <Command.Item key={item.id} value={item.id} keywords={[item.title]}
                              onSelect={() => { onSelect(item); onOpenChange(false); }}
                              className={cn("relative flex cursor-pointer items-center gap-3 py-2 text-sm font-medium transition-colors motion-reduce:transition-none", look.row, isActive && (color ? "text-primary-foreground" : look.activeText))}>
                              {isActive && (
                                <motion.div layoutId="search-highlight" className={cn("absolute inset-0 rounded-[inherit]", color ? "bg-primary" : look.active)}
                                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 }} />
                              )}
                              {showIcons && (
                                <span className={cn("relative z-10 flex size-7 items-center justify-center rounded-md", tile)}>
                                  {renderIcon(icon, "size-4", { color })}
                                </span>
                              )}
                              <span className="relative z-10 flex-1">{item.title}</span>
                              {isActive && <CornerDownLeft className="relative z-10 size-4 opacity-60" aria-hidden />}
                            </Command.Item>
                          );
                        })}
                      </Command.Group>
                    </Command.List>
                  </Command>
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

const barStyles: Record<SearchDockVariant, string> = {
  pill: "rounded-full border border-border bg-card shadow-xl shadow-black/40 hover:bg-muted/50",
  rounded: "rounded-xl border border-border bg-card shadow-xl shadow-black/40 hover:bg-muted/50",
  filled: "rounded-full bg-muted hover:bg-muted/70",
  outline: "rounded-full border-2 border-border bg-transparent hover:bg-muted/40",
  glass: "rounded-full border border-white/25 bg-gradient-to-br from-white/15 to-white/[0.03] shadow-xl shadow-black/40 backdrop-blur-md hover:from-white/20",
};

export function SearchDock({
  items, onSelect, placeholder = "Search files...", groupLabel, showIcons = true, icons, searchIcon = Search, variant = "pill", color, className,
}: {
  items: SearchItem[];
  onSelect(item: SearchItem): void;
  placeholder?: string;
  groupLabel?: string;
  /** Show the folder / doc / image icon on each result row. */
  showIcons?: boolean;
  /** Swap the icon per item type; an item's own `icon` still wins. */
  icons?: SearchIcons;
  /** Replace the magnifier in the bar and the modal input. */
  searchIcon?: SearchIcon;
  /** Look of the bar and the modal it opens: pill, rounded, filled, outline or glass. */
  variant?: SearchDockVariant;
  /** Any CSS color for the magnifier and the picked result. Its text turns black or white to suit. */
  color?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return; // another search on the page took it
      if (e.key === "k" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if ((e.target as Element | null)?.closest?.("input, textarea, select, [contenteditable]:not([contenteditable=false])")) return;
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} style={tint(color)}
        className={cn("flex w-full max-w-[368px] items-center gap-3 px-4 py-3 text-left text-sm text-muted-foreground transition-colors motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", barStyles[variant], className)}>
        {renderIcon(searchIcon, "size-5 shrink-0 text-(color:--tint,color-mix(in_oklab,var(--foreground)_80%,transparent))")}
        <span className="flex-1">{placeholder}</span>
        <Kbd>/</Kbd>
      </button>
      <SearchModal open={open} onOpenChange={setOpen} items={items} onSelect={onSelect} placeholder={placeholder} groupLabel={groupLabel} showIcons={showIcons} icons={icons} searchIcon={searchIcon} variant={variant} color={color} />
    </>
  );
}
