import { useEffect, useRef, useState, type RefObject } from "react";

/** Makes a 3D scene in a canvas once its code has loaded: a new one for each `key`, and after the browser took the drawing context away. */
export function useScene<S extends { dispose(): void }>(canvas: RefObject<HTMLCanvasElement | null>, load: () => Promise<(el: HTMLCanvasElement) => S> | undefined, key: string) {
  const [scene, setScene] = useState<S | null>(null);
  const [failed, setFailed] = useState(false);
  const [restored, setRestored] = useState(0);
  const latest = useRef(load);
  useEffect(() => { latest.current = load; });
  useEffect(() => {
    const el = canvas.current!;
    let made: S | undefined, gone = false;
    latest.current()
      ?.then((make) => { if (!gone) setScene((made = make(el))); })
      .catch(() => { if (!gone) setFailed(true); }); // no WebGL
    const lost = (e: Event) => e.preventDefault(); // asks the browser to give it back
    const back = () => setRestored((n) => n + 1);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", back);
    return () => {
      gone = true;
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", back);
      setScene(null);
      made?.dispose();
    };
  }, [canvas, key, restored]);
  return { scene, failed };
}
