/** An SVG filter that melts shapes together where they meet: put `filter: url(#id)` on their parent. */
export function Goo({ id, blur = 5 }: { id: string; blur?: number }) {
  return (
    <svg aria-hidden className="absolute size-0">
      <filter id={id} x="-50%" y="-100%" width="200%" height="300%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="blur" />
        <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="goo" />
        <feComposite in="SourceGraphic" in2="goo" operator="atop" />
      </filter>
    </svg>
  );
}
