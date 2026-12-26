"use client";

import { AnimatePresence } from "motion/react";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import { MenuPanel, type MenuItem, type MenuPanelVariant } from "@/registry/mei/menu-panel/menu-panel";
import type { Size } from "@/registry/mei/tint/tint";

/** A button with a menu. What is not named here goes to the button. */
export function AppMenu({ items, look = "default", align = "end", color, size, children, ...button }: { items: MenuItem[]; look?: MenuPanelVariant; align?: "start" | "center" | "end"; color?: string; size?: Size } & Omit<React.ComponentProps<"button">, "color">) {
  const [open, setOpen] = useState(false);
  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenu.Trigger {...button}>{children}</DropdownMenu.Trigger>
      <AnimatePresence>
        {open && (
          <DropdownMenu.Portal forceMount>
            <DropdownMenu.Content forceMount asChild align={align} sideOffset={6} collisionPadding={8} loop>
              <MenuPanel parts={DropdownMenu} items={items} variant={look} color={color} size={size} className="max-h-(--radix-dropdown-menu-content-available-height) min-w-40 overflow-y-auto" />
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        )}
      </AnimatePresence>
    </DropdownMenu.Root>
  );
}
