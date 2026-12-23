export type ConfettiShape = "rect" | "circle" | "triangle";
export type ConfettiPiece = {
  id: number;
  angle: number;
  distance: number;
  rotate: number;
  shape: ConfettiShape;
  color: string;
  size: number;
  delay: number;
};

export const CONFETTI_COLORS = ["#F97316", "#FACC15", "#A855F7", "#EF4444", "#8B5CF6", "#F59E0B"];

const SHAPES: ConfettiShape[] = ["rect", "circle", "triangle"];

// All randomness goes through `rand`, so call this from an event handler, never during render.
export function makeConfetti(count: number, colors: string[] = CONFETTI_COLORS, rand: () => number = Math.random): ConfettiPiece[] {
  const palette = colors.length ? colors : CONFETTI_COLORS;
  return Array.from({ length: count }, (_, id) => ({
    id,
    angle: rand() * Math.PI * 2,
    distance: 80 + rand() * 140,
    rotate: (rand() - 0.5) * 720,
    shape: SHAPES[Math.floor(rand() * SHAPES.length)],
    color: palette[Math.floor(rand() * palette.length)],
    size: 4 + rand() * 6,
    delay: rand() * 0.15,
  }));
}
