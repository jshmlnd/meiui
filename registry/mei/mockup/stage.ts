// The photo studio that the 3D mockups share: simple shapes, lamps, a shadow. Sizes are in cm.
import {
  BackSide, BoxGeometry, CanvasTexture, Color, ExtrudeGeometry, Mesh, MeshBasicMaterial, Path, PlaneGeometry, PMREMGenerator, Scene, Shape, ShapeGeometry, Texture, type Material, type Object3D, type WebGLRenderer,
} from "three";

export const rad = Math.PI / 180;

/** A rectangle with round corners, centered. */
export function rounded(w: number, h: number, r: number) {
  const x = w / 2, y = h / 2, s = new Shape();
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
/** A hole for `slab` and `face`: a smaller rectangle with round corners. */
export type Hole = { w: number; h: number; r: number; y: number };
const punched = (shape: Shape, holes: Hole[], grow = 0) => {
  for (const { w, h, r, y } of holes) shape.holes.push(new Path(rounded(w + grow * 2, h + grow * 2, r + grow).getPoints(12).map((p) => p.setY(p.y + y))));
  return shape;
};
/** A flat box with round corners and soft edges, centered. */
export function slab(w: number, h: number, d: number, r: number, edge: number, ...holes: Hole[]) {
  const g = new ExtrudeGeometry(punched(rounded(w - edge * 2, h - edge * 2, r - edge), holes, edge), { depth: d - edge * 2, bevelThickness: edge, bevelSize: edge, bevelSegments: 6, curveSegments: 20 });
  return g.translate(0, 0, edge - d / 2);
}
/** A flat face with round corners, that a picture fills from edge to edge. */
export function face(w: number, h: number, r: number, ...holes: Hole[]) {
  const g = new ShapeGeometry(punched(rounded(w, h, r), holes), 20), at = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / w + 0.5, at.getY(i) / h + 0.5);
  return g;
}

export function put<T extends Object3D>(parent: Object3D, child: T, x = 0, y = 0, z = 0) {
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}

/** three.js needs plain rgb, so the browser turns any CSS color, var() included, into it. */
export function toRgb(canvas: HTMLCanvasElement, color: string) {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!pen) return "#ccc";
  canvas.style.color = color;
  pen.fillStyle = getComputedStyle(canvas).color;
  pen.fillRect(0, 0, 1, 1);
  return `rgb(${[...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)].join(",")})`;
}

/** A dark photo studio with a few big lamps; it is what the metal and the glass reflect. */
export function studio(renderer: WebGLRenderer) {
  const room = new Scene(), box = new BoxGeometry(1, 1, 1);
  const lamp = (power: number, size: [number, number, number], at: [number, number, number]) => {
    const mesh = put(room, new Mesh(box, new MeshBasicMaterial({ color: new Color(power, power, power) })), ...at);
    mesh.scale.set(...size);
  };
  const walls = put(room, new Mesh(box, new MeshBasicMaterial({ color: new Color(0.42, 0.42, 0.44), side: BackSide })));
  walls.scale.set(40, 30, 40);
  lamp(6, [16, 0.2, 9], [0, 14, 2]); // above
  lamp(4.5, [0.2, 18, 5], [-18, 3, 3]); // left
  lamp(4, [0.2, 16, 5], [18, 2, 3]); // right
  lamp(2.2, [7, 14, 0.2], [8, 4, -19]); // behind
  lamp(1.3, [18, 6, 0.2], [-6, 10, 19]); // in front, high up
  const maker = new PMREMGenerator(renderer), map = maker.fromScene(room, 0.03);
  maker.dispose();
  room.traverse((o) => { if (o instanceof Mesh) (o.material as Material).dispose(); });
  box.dispose();
  return map;
}

/** The soft shadow on the ground. */
export function shadow() {
  const c = document.createElement("canvas"), pen = c.getContext("2d");
  c.width = c.height = 128;
  if (pen) {
    const g = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, dark] of [[0, 0.5], [0.35, 0.3], [0.7, 0.07], [1, 0]]) g.addColorStop(at, `rgba(0,0,0,${dark})`);
    pen.fillStyle = g;
    pen.fillRect(0, 0, 128, 128);
  }
  const mesh = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function free(root: Object3D) {
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat() as Material[]) {
      for (const [name, value] of Object.entries(m)) if (value instanceof Texture && name !== "envMap") value.dispose(); // the lamps are shared
      m.dispose();
    }
  });
}
