// Shared by all backgrounds that react to the pointer.

/** x and y are 0 to 1 from the left and from the top; power is how present the pointer is, 0 to 1. */
export type Hand = {
  x: number;
  y: number;
  power: number;
  /** Where the pointer is in the window, so it stays right while the page scrolls. Kept here so that a resting pointer is not forgotten when a prop changes. */
  at?: { x: number; y: number } | null;
};

/**
 * Keeps `hand` near the pointer while that is over `el`. Listens on the window, since a background often lies behind its content and gets no events itself.
 * Returns a function to call on every frame with the seconds since the last one; it answers whether there is anything new to draw.
 */
export function followPointer(el: Element, hand: Hand, signal: AbortSignal, { pace = 1, press }: { pace?: number; press?: (x: number, y: number) => void } = {}) {
  const find = () => {
    const { at } = hand;
    if (!at) return null;
    const rect = el.getBoundingClientRect(), x = (at.x - rect.left) / rect.width, y = (at.y - rect.top) / rect.height;
    return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : null;
  };
  const track = (e: PointerEvent) => void (hand.at = { x: e.clientX, y: e.clientY });
  window.addEventListener("pointermove", track, { signal });
  window.addEventListener("pointerdown", (e) => {
    track(e);
    const place = find();
    if (place) press?.(place.x, place.y);
  }, { signal });
  // also when a finger is lifted or starts to scroll
  document.documentElement.addEventListener("pointerleave", () => void (hand.at = null), { signal });

  return (step: number) => {
    const place = find(), was = hand.power;
    if (place && was < 0.05) [hand.x, hand.y] = [place.x, place.y]; // appears where the pointer is, not where it left
    else if (place) {
      hand.x += (place.x - hand.x) * (1 - Math.exp(-step * 7 * pace));
      hand.y += (place.y - hand.y) * (1 - Math.exp(-step * 7 * pace));
    }
    hand.power += ((place ? 1 : 0) - was) * (1 - Math.exp(-step * 3 * pace));
    if (!place && hand.power < 0.002) hand.power = 0;
    return was > 0 || hand.power > 0;
  };
}
