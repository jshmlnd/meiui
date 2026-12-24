// Shared by Dithering and Vortex: the dot pattern and the block of text.
import { cn } from "@/lib/utils";

/** GLSL for ShaderCanvas: turns a tone into on/off dots. */
export const dither = `
uniform float pixelSize; // in CSS px
// 8x8 ordered (Bayer) threshold, built up from the 2x2 one
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(a * 0.5) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(a * 0.5) * 0.25 + bayer2(a); }

// whole canvas pixels, so every dot is the same size
float unit() { return max(1.0, floor(pixelSize * ratio + 0.5)); }
// middle of the dot a pixel is in, -0.5 to 0.5 across the canvas
vec2 dotAt(vec2 px) { return (floor(px / unit()) + 0.5) * unit() / size - 0.5; }
// rounds down to a whole step, or up where the pattern says so: more often the closer the tone is to the next step
float dithered(vec2 px, float tone) { return floor(tone + bayer8(floor(px / unit()))); }`;

/** Slides its content up on first paint, in plain CSS so the text never waits for JavaScript. */
function Rise({ order, className, children }: { order: number; className?: string; children: React.ReactNode }) {
  return (
    <div style={{ transitionDelay: `${order * 90}ms` }} className={cn("transition duration-700 ease-out motion-reduce:transition-none starting:translate-y-5 starting:opacity-0", className)}>
      {children}
    </div>
  );
}

export type HeroTextProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Small pill above the title. */
  badge?: React.ReactNode;
  /** Buttons or links under the text. */
  children?: React.ReactNode;
};

export function HeroText({ title, description, badge, children, centered }: Partial<HeroTextProps> & { centered?: boolean }) {
  return (
    <div className={cn("grid gap-6", centered ? "justify-items-center" : "justify-items-start")}>
      {badge && (
        <Rise order={0} className="rounded-full border border-white/20 bg-black/40 px-3 py-1 text-xs font-medium backdrop-blur-sm">
          {badge}
        </Rise>
      )}
      {title && (
        <Rise order={1}>
          <h1 className={cn("text-4xl font-semibold tracking-tight text-balance", centered ? "sm:text-6xl" : "@4xl:text-5xl")}>{title}</h1>
        </Rise>
      )}
      {description && (
        <Rise order={2}>
          <p className={cn("max-w-lg text-base text-pretty text-white/80", centered ? "sm:text-lg" : "@4xl:text-lg")}>{description}</p>
        </Rise>
      )}
      {children && (
        <Rise order={3} className={cn("flex flex-wrap gap-3", centered && "justify-center")}>
          {children}
        </Rise>
      )}
    </div>
  );
}
