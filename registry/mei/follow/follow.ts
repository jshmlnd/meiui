/** Follows a pointer from its press until it is let go. Escape, or the browser taking the pointer away, ends it with `kept` false. Works from the second it has moved 4px. */
export function follow(start: React.PointerEvent, move: (dx: number, dy: number, e: PointerEvent) => void, done?: (kept: boolean, moved: boolean) => void) {
  const { clientX, clientY, pointerId } = start;
  const listening = new AbortController();
  const { signal } = listening;
  let moved = false;
  const end = (kept: boolean) => {
    listening.abort();
    if (moved) {
      // the browser sends a click after a drag too, which is not a press
      const swallow = (e: Event) => e.stopPropagation();
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, true));
    }
    done?.(kept, moved);
  };
  window.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pointerId) return;
    const [dx, dy] = [e.clientX - clientX, e.clientY - clientY];
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true;
    move(dx, dy, e);
  }, { signal });
  window.addEventListener("pointerup", (e) => e.pointerId === pointerId && end(true), { signal });
  window.addEventListener("pointercancel", (e) => e.pointerId === pointerId && end(false), { signal });
  window.addEventListener("keydown", (e) => e.key === "Escape" && end(false), { signal });
}
