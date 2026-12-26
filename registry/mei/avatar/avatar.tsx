import { cn } from "@/lib/utils";

const colors = ["#6366F1", "#0EA5E9", "#10B981", "#F59E0B", "#EF4444", "#EC4899", "#8B5CF6", "#14B8A6"];
/** The same name always gets the same color. */
export const colorOf = (name: string) => colors[[...name].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)!) % 9973, 7) % colors.length];
export const initials = (name: string) => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word) => [...word][0].toUpperCase()).join("");

/** A person's picture, or their initials on a color of their own. Give it a size and a text size with classes. */
export function Avatar({ name, src, icon, className }: { name: string; src?: string; icon?: React.ReactNode; className?: string }) {
  return (
    <span role="img" aria-label={name} style={icon ? undefined : { background: `color-mix(in oklab, ${colorOf(name)} 82%, black)` }} className={cn("grid size-8 shrink-0 place-items-center overflow-hidden rounded-full text-xs font-semibold text-white select-none [&_svg]:size-[55%]", icon != null && "bg-foreground/10 text-foreground", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- it can be any address */}
      {src ? <img src={src} alt="" draggable={false} className="size-full object-cover" /> : <span aria-hidden className="grid size-full place-items-center">{icon ?? initials(name)}</span>}
    </span>
  );
}
