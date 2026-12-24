"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, Pipette } from "lucide-react";
import { Select, Slider } from "radix-ui";
import { cn } from "@/lib/utils";
import { ScrubSlider } from "@/registry/mei/scrub-slider/scrub-slider";
import { formatColor, hsvToRgb, parseColor } from "./color";
import type { ColorFormat, Hsva } from "./color";
import { cards, dress, type CardVariant } from "@/registry/mei/tint/tint";

export const DEFAULT_SWATCHES = [
  "#3B82F6", "#F97316", "#9333EA", "#A855F7", "#EF4444", "#10B981", "#EAB308", "#EC4899",
  "#F59E0B", "#0EA5E9", "#14B8A6", "#84CC16", "#06B6D4", "#059669", "#E11D48", "#D946EF",
];

export type ColorPickerProps = {
  value?: string;
  defaultValue?: string;
  onChange?(value: string): void;
  format?: ColorFormat;
  defaultFormat?: ColorFormat;
  onFormatChange?(format: ColorFormat): void;
  swatches?: string[];
  /** Turn off where the color has to be solid: hides the opacity sliders. */
  alpha?: boolean;
  variant?: CardVariant;
  /** Any CSS color for the card itself. Its text turns black or white to suit. */
  color?: string;
  className?: string;
};

const FALLBACK: Hsva = { h: 209, s: 93.04, v: 90.2, a: 1 };
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const hex = (c: Hsva) => formatColor({ ...c, a: 1 }, "hex");
const checker = "repeating-conic-gradient(#d4d4d4 0% 25%, #fff 0% 50%) 0 0 / 8px 8px";
const field =
  "h-9 min-w-0 rounded-full border border-border bg-muted px-3 text-center text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";
const thumb =
  "block size-4 rounded-full border-2 border-background shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Swatch({ hexValue, onPick }: { hexValue: string; onPick(c: Hsva): void }) {
  return (
    <button
      type="button"
      aria-label={hexValue}
      onClick={() => {
        const parsed = parseColor(hexValue);
        if (parsed) onPick(parsed);
      }}
      className="size-5 justify-self-center rounded-md border border-border outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
      style={{ backgroundColor: hexValue }}
    />
  );
}

const noopSubscribe = () => () => {};
const supportsEyeDropper = () => "EyeDropper" in window;

export function ColorPicker({
  value,
  defaultValue = "#1080E6",
  onChange,
  format: controlledFormat,
  defaultFormat = "hex",
  onFormatChange,
  swatches = DEFAULT_SWATCHES,
  alpha = true,
  variant = "card",
  color: cardColor,
  className,
}: ColorPickerProps) {
  const reduce = useReducedMotion();
  // HSV is the source of truth so hue survives s = 0 or v = 0.
  const [internal, setInternal] = useState<Hsva>(() => parseColor(defaultValue) ?? FALLBACK);
  const [internalFormat, setInternalFormat] = useState(defaultFormat);
  const [draft, setDraft] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [showRecent, setShowRecent] = useState(false);
  const dragging = useRef(false);
  const area = useRef<HTMLDivElement>(null);
  const eyedropper = useSyncExternalStore(noopSubscribe, supportsEyeDropper, () => false);

  const fromProp = value === undefined ? null : parseColor(value);
  // external value only replaces internal state when it really differs (keeps hue)
  const color = fromProp && formatColor(fromProp, "hex") !== formatColor(internal, "hex") ? fromProp : internal;
  const format = controlledFormat ?? internalFormat;
  const text = formatColor(color, format);
  const [r, g, b] = hsvToRgb(color).map(Math.round);
  const rgb = `${r}, ${g}, ${b}`;

  const emit = (next: Hsva, f = format) => {
    setInternal(next);
    onChange?.(formatColor(next, f));
  };
  const remember = (c: Hsva) => setRecent((list) => [hex(c), ...list.filter((h) => h !== hex(c))].slice(0, 8));
  const commit = (next: Hsva) => {
    emit(next);
    remember(next);
  };

  const commitText = () => {
    if (draft === null) return;
    const parsed = parseColor(draft);
    setDraft(null);
    if (parsed && formatColor(parsed, "hex") !== formatColor(color, "hex")) commit(parsed);
  };
  const enter = (e: KeyboardEvent<HTMLInputElement>, fn: () => void) => e.key === "Enter" && fn();

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    emit({
      ...color,
      s: clamp(((e.clientX - box.left) / box.width) * 100, 0, 100),
      v: 100 - clamp(((e.clientY - box.top) / box.height) * 100, 0, 100),
    });
  };
  const areaKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 1;
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (!d[e.key]) return;
    e.preventDefault();
    emit({ ...color, s: clamp(color.s + d[e.key][0], 0, 100), v: clamp(color.v + d[e.key][1], 0, 100) });
  };

  const openEyeDropper = async () => {
    try {
      const { sRGBHex } = await new (window as unknown as { EyeDropper: new () => { open(): Promise<{ sRGBHex: string }> } }).EyeDropper().open();
      const parsed = parseColor(sRGBHex);
      if (parsed) commit({ ...parsed, a: color.a });
    } catch {
      // user cancelled
    }
  };

  return (
    <div style={dress(variant, cardColor)} className={cn("w-72 rounded-3xl p-4 text-card-foreground", cards[variant], className)}>
      <div
        ref={area}
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(color.s)}
        aria-valuetext={`Saturation ${Math.round(color.s)}%, brightness ${Math.round(color.v)}%`}
        onKeyDown={areaKey}
        onKeyUp={(e) => e.key.startsWith("Arrow") && remember(color)}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          pick(e);
        }}
        onPointerMove={(e) => dragging.current && pick(e)}
        onPointerUp={() => {
          if (dragging.current) remember(color);
          dragging.current = false;
        }}
        onPointerCancel={() => (dragging.current = false)}
        className="relative h-36 w-full cursor-crosshair touch-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{
          backgroundColor: `hsl(${color.h}, 100%, 50%)`,
          backgroundImage: "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)",
        }}
      >
        <div
          className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background shadow-md"
          style={{ backgroundColor: hex(color), left: `${color.s}%`, top: `${100 - color.v}%` }}
        />
      </div>

      <div className="mt-4 flex items-center gap-3">
        {eyedropper && (
          <button
            type="button"
            aria-label="Pick color from screen"
            onClick={openEyeDropper}
            className="rounded-md p-1.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Pipette className="size-5" />
          </button>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <Slider.Root
            min={0}
            max={360}
            step={1}
            value={[color.h]}
            onValueChange={([h]) => emit({ ...color, h })}
            onValueCommit={([h]) => remember({ ...color, h })}
            className="relative flex h-3 touch-none items-center"
          >
            <Slider.Track
              className="relative h-2 grow rounded-full"
              style={{ background: "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" }}
            />
            <Slider.Thumb aria-label="Hue" className={thumb} style={{ backgroundColor: `hsl(${color.h}, 100%, 50%)` }} />
          </Slider.Root>
          {alpha && (
            <Slider.Root
              min={0}
              max={100}
              step={1}
              value={[Math.round(color.a * 100)]}
              onValueChange={([a]) => emit({ ...color, a: a / 100 })}
              onValueCommit={([a]) => remember({ ...color, a: a / 100 })}
              className="relative flex h-3 touch-none items-center"
            >
              <Slider.Track
                className="relative h-2 grow rounded-full"
                style={{ background: `linear-gradient(to right, transparent, rgb(${rgb})), ${checker}` }}
              />
              <Slider.Thumb aria-label="Opacity" className={thumb} style={{ backgroundColor: `rgb(${rgb})` }} />
            </Slider.Root>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
        <Select.Root
          value={format}
          onValueChange={(v) => {
            const f = v as ColorFormat;
            if (controlledFormat === undefined) setInternalFormat(f);
            onFormatChange?.(f);
            onChange?.(formatColor(color, f));
            setDraft(null);
          }}
        >
          <Select.Trigger aria-label="Color format" className={cn(field, "group flex w-24 cursor-pointer items-center justify-between gap-1 text-left")}>
            <Select.Value />
            <Select.Icon asChild>
              <ChevronDown className="size-3.5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content
              position="popper"
              sideOffset={6}
              align="start"
              style={dress(variant, cardColor)}
              className="z-50 min-w-28 overflow-hidden rounded-2xl border border-border bg-card p-1.5 text-card-foreground shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 motion-reduce:animate-none"
            >
              <Select.Viewport>
                {(["hex", "rgb", "hsl"] as const).map((f) => (
                  <Select.Item key={f} value={f} className="flex cursor-pointer select-none items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium outline-none data-[highlighted]:bg-muted">
                    <Select.ItemText>{f === "hex" ? "Hex" : f.toUpperCase()}</Select.ItemText>
                    <Select.ItemIndicator>
                      <Check className="size-4" aria-hidden />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
        <input
          aria-label="Color value"
          value={draft ?? text}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitText}
          onKeyDown={(e) => enter(e, commitText)}
          spellCheck={false}
          className={field}
        />
        {alpha && (
          <ScrubSlider
            label="Opacity percent"
            unit="%"
            value={Math.round(color.a * 100)}
            onChange={(a) => commit({ ...color, a: a / 100 })}
            className="col-span-2 w-full [&_[role=slider]]:h-9 [&_[role=slider]]:rounded-full [&_[role=slider]]:text-sm"
          />
        )}
      </div>

      <button
        type="button"
        aria-expanded={showRecent}
        onClick={() => setShowRecent((s) => !s)}
        className="mt-2 flex h-9 w-full items-center justify-between rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Last colors
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform motion-reduce:transition-none", showRecent && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {showRecent && (
          <motion.div
            role="group"
            aria-label="Recent colors"
            className="mt-3 flex min-h-5 flex-wrap gap-2"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: reduce ? 0 : 0.15 }}
          >
            {recent.length === 0 && <span className="text-xs text-muted-foreground">No colors yet</span>}
            {recent.map((h) => (
              <Swatch key={h} hexValue={h} onPick={commit} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-4 grid grid-cols-8 gap-y-3 px-1">
        {swatches.map((s) => (
          <Swatch key={s} hexValue={s} onPick={commit} />
        ))}
      </div>
    </div>
  );
}
