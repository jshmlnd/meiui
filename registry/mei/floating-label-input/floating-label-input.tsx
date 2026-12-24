"use client";

import { Check, ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Select } from "radix-ui";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { field } from "@/registry/mei/tint/tint";

type Field = {
  label: string;
  /** Message under the field; also marks it invalid. */
  error?: string;
  /** Any CSS color for the edge and the label while the field is in use. */
  color?: string;
};

export type FloatingLabelInputProps = React.ComponentProps<"input"> & Field;

export type FloatingLabelOption = { value: string; label: string };
export type FloatingLabelDropdownProps = Omit<React.ComponentProps<typeof Select.Root>, "children"> &
  Field & {
    options: FloatingLabelOption[];
    /** Hint shown while the menu is open and nothing is picked. */
    placeholder?: string;
    id?: string;
    className?: string;
  };

const box =
  "peer h-14 w-full rounded-2xl border border-input bg-card px-4 pt-5 pb-1 text-base text-foreground outline-none transition-[border-color,box-shadow] duration-200 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive motion-reduce:transition-none";
// floated by default; each field adds when it rests in the middle instead
const floating =
  "pointer-events-none absolute inset-x-4 top-0 origin-left -translate-y-3 scale-75 truncate text-base leading-14 text-muted-foreground transition-[translate,scale,color] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] peer-disabled:opacity-50 peer-aria-invalid:text-destructive motion-reduce:transition-none";

function FieldError({ id, children }: { id: string; children?: string }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {children && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 35 }}
          className="overflow-hidden"
        >
          <p id={id} role="alert" className="px-4 pt-1.5 text-xs text-destructive">
            {children}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function FloatingLabelInput({ label, error, id, placeholder, className, "aria-describedby": describedBy, "aria-invalid": invalid, color, ...props }: FloatingLabelInputProps) {
  const ownId = useId();
  const inputId = id ?? ownId;
  const errorId = `${inputId}-error`;

  return (
    <div style={field(color)} className={cn("w-full", className)}>
      <div className="relative">
        <input
          {...props}
          id={inputId}
          // never empty: :placeholder-shown is how the label knows the field has no value
          placeholder={placeholder || " "}
          aria-invalid={error ? true : invalid}
          aria-describedby={[describedBy, error && errorId].filter(Boolean).join(" ") || undefined}
          className={cn(box, "placeholder:text-transparent placeholder:transition-colors focus:placeholder:text-muted-foreground motion-reduce:placeholder:transition-none")}
        />
        <label
          htmlFor={inputId}
          className={cn(floating, "peer-placeholder-shown:translate-y-0 peer-placeholder-shown:scale-100 peer-autofill:-translate-y-3 peer-autofill:scale-75 peer-focus:-translate-y-3 peer-focus:scale-75 peer-focus:text-(color:--tint,var(--foreground))")}
        >
          {label}
        </label>
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

export function FloatingLabelDropdown({ label, error, options, placeholder, id, className, value, defaultValue = "", onValueChange, color, ...props }: FloatingLabelDropdownProps) {
  const reduce = useReducedMotion();
  const ownId = useId();
  const fieldId = id ?? ownId;
  const errorId = `${fieldId}-error`;
  const [inner, setInner] = useState(defaultValue);
  const [active, setActive] = useState<string | null>(null); // the option under the pointer or arrow keys
  const current = value ?? inner;
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 32 };

  return (
    <div style={field(color)} className={cn("w-full", className)}>
      <div className="relative">
        <Select.Root
          {...props}
          value={current}
          onValueChange={(next) => {
            setInner(next);
            onValueChange?.(next);
          }}
        >
          <Select.Trigger
            id={fieldId}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={cn(box, "group flex cursor-pointer items-center pr-11 text-left data-[state=open]:border-ring data-[state=open]:ring-2 data-[state=open]:ring-ring")}
          >
            <Select.Value placeholder={<span className="text-muted-foreground opacity-0 transition-opacity group-data-[state=open]:opacity-100 motion-reduce:transition-none">{placeholder}</span>}>
              <span className="grid overflow-hidden *:col-start-1 *:row-start-1">
                <AnimatePresence initial={false}>
                  <motion.span key={current} className="truncate" initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0 }} transition={spring}>
                    {options.find((o) => o.value === current)?.label}
                  </motion.span>
                </AnimatePresence>
              </span>
            </Select.Value>
            <ChevronDown aria-hidden className="absolute top-5 right-4 size-4 text-muted-foreground transition-transform duration-300 group-data-[state=open]:rotate-180 motion-reduce:transition-none" />
          </Select.Trigger>
          <label
            htmlFor={fieldId}
            className={cn(floating, "right-11 peer-data-[state=open]:text-(color:--tint,var(--foreground)) peer-[[data-placeholder]:not([data-state=open])]:translate-y-0 peer-[[data-placeholder]:not([data-state=open])]:scale-100")}
          >
            {label}
          </label>
          <Select.Portal>
            {/* CSS, not motion: Radix keeps the closed menu around for form submission and only waits for CSS animations */}
            <Select.Content
              position="popper"
              sideOffset={8}
              collisionPadding={8}
              style={field(color)}
              className="z-50 max-h-(--radix-select-content-available-height) w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) overflow-hidden rounded-2xl border border-border bg-card p-1.5 text-card-foreground shadow-xl duration-200 data-[state=closed]:pointer-events-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-top-2 motion-reduce:animate-none"
            >
              <Select.Viewport>
                {options.map((o) => (
                  <Select.Item
                    key={o.value}
                    value={o.value}
                    onFocus={() => setActive(o.value)}
                    onBlur={() => setActive(null)}
                    className="relative flex cursor-pointer items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium outline-none select-none"
                  >
                    {active === o.value && <motion.span layoutId={`${fieldId}-active`} aria-hidden className="absolute inset-0 rounded-[10px] bg-muted" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 600, damping: 42 }} />}
                    <span className="relative min-w-0 truncate"><Select.ItemText>{o.label}</Select.ItemText></span>
                    <Select.ItemIndicator className="relative">
                      <Check aria-hidden className="size-4 text-(color:--tint,currentColor)" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
