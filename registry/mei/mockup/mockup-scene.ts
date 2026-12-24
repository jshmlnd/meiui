// The 3D side of Phone, Tablet and Laptop: models a phone, a tablet and a laptop in code, lights them and draws them. Sizes are in cm.
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, Texture, VideoTexture, WebGLRenderer, type Material, type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { face, free, put, rad, shadow, slab, studio, toRgb } from "./stage";

export type MockupDevice = "phone" | "tablet" | "laptop";
export type MockupVariant = keyof typeof finishes;
/** Turn and tilt in degrees, how far the laptop is open in degrees, and how high it floats in cm. */
export type MockupPose = { turn: number; tilt: number; open: number; lift: number };

// how the body is made: its edges and buttons, then its back
const finishes = {
  metal: [{ metalness: 1, roughness: 0.32, clearcoat: 0 }, { metalness: 0.55, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35 }],
  glossy: [{ metalness: 0.3, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.03 }, { metalness: 0, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03 }],
  clay: [{ metalness: 0, roughness: 0.95, clearcoat: 0 }, { metalness: 0, roughness: 0.95, clearcoat: 0 }],
};
/** The parts that keep their own color, and how dark they are when the whole device is clay. */
const details = { glass: ["#050506", 0.93], dark: ["#0b0b0d", 0.7], keys: ["#131316", 0.93], lens: ["#0b1330", 0.6], flash: ["#f4efe2", 0.9] } as const;

function paints() {
  return {
    metal: new MeshPhysicalMaterial(),
    back: new MeshPhysicalMaterial(),
    glass: new MeshPhysicalMaterial({ roughness: 0.2, envMapIntensity: 0.35 }),
    dark: new MeshStandardMaterial({ roughness: 0.65 }),
    keys: new MeshStandardMaterial({ roughness: 0.55 }),
    lens: new MeshPhysicalMaterial({ metalness: 0.6, roughness: 0.12, envMapIntensity: 0.6 }),
    flash: new MeshStandardMaterial({ roughness: 0.35 }),
    screen: new MeshBasicMaterial({ toneMapped: false }), // shows the picture in its own colors, whatever the light
    letters: new MeshBasicMaterial({ transparent: true, depthWrite: false }), // on the keys
    // only adds reflections on top of the picture
    shine: new MeshPhysicalMaterial({ color: "#000", roughness: 0.08, transparent: true, blending: AdditiveBlending, depthWrite: false, envMapIntensity: 0.22 }),
  };
}
type Paints = ReturnType<typeof paints>;

/** Front of any device: black glass, the lit screen and a camera. */
function front(parent: Object3D, p: Paints, w: number, h: number, r: number, bezel: number, z: number, camera: [x: number, y: number, size: number]) {
  put(parent, new Mesh(slab(w, h, 0.06, r, 0.025), p.glass), 0, 0, z);
  put(parent, new Mesh(face(w - bezel * 2, h - bezel * 2, Math.max(0.12, r - bezel)), p.screen), 0, 0, z + 0.034);
  put(parent, new Mesh(face(w - 0.05, h - 0.05, r - 0.025), p.shine), 0, 0, z + 0.042);
  put(parent, new Mesh(new CircleGeometry(camera[2], 32), p.dark), camera[0], camera[1], z + 0.038);
  put(parent, new Mesh(new CircleGeometry(camera[2] * 0.45, 24), p.lens), camera[0], camera[1], z + 0.04);
}

/** A camera on the back: a metal ring around dark glass. */
function eye(parent: Object3D, p: Paints, x: number, y: number, z: number, r: number) {
  const group = put(parent, new Group(), x, y, z);
  group.rotation.x = -Math.PI / 2; // cylinders stand up, this one looks backwards
  put(group, new Mesh(new CylinderGeometry(r, r, 0.14, 48), p.metal));
  put(group, new Mesh(new CylinderGeometry(r * 0.86, r * 0.86, 0.15, 48), p.glass));
  put(group, new Mesh(new CylinderGeometry(r * 0.5, r * 0.5, 0.156, 40), p.lens));
}

function phone(p: Paints) {
  const g = new Group(), w = 7.2, h = 15.2, d = 0.82;
  put(g, new Mesh(slab(w, h, d, 1.12, 0.2), p.metal));
  put(g, new Mesh(slab(w - 0.26, h - 0.26, 0.08, 1, 0.035), p.back), 0, 0, -d / 2);
  front(g, p, w - 0.2, h - 0.2, 1.02, 0.17, d / 2, [0, h / 2 - 0.62, 0.17]);
  put(g, new Mesh(slab(5.9, 1.75, 0.3, 0.87, 0.1), p.metal), 0, h / 2 - 1.75, -d / 2 - 0.1);
  for (const x of [1.9, 0.3]) eye(g, p, x, h / 2 - 1.75, -d / 2 - 0.27, 0.62);
  const flash = put(g, new Mesh(new CircleGeometry(0.2, 24), p.flash), -1.6, h / 2 - 1.75, -d / 2 - 0.253);
  flash.rotation.y = Math.PI;
  for (const [y, long] of [[2.6, 1.9], [0.1, 1.05]]) put(g, new Mesh(new RoundedBoxGeometry(0.1, long, 0.3, 3, 0.05), p.metal), w / 2 + 0.02, y, 0);
  // the antenna lines, the charging port and the speaker
  for (const y of [h / 2 - 1.9, -h / 2 + 1.9]) put(g, new Mesh(new BoxGeometry(w + 0.004, 0.07, d - 0.36), p.dark), 0, y, 0);
  put(g, new Mesh(new RoundedBoxGeometry(0.9, 0.1, 0.28, 4, 0.05), p.dark), 0, -h / 2 + 0.045, 0);
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) put(g, new Mesh(new CylinderGeometry(0.07, 0.07, 0.1, 16), p.dark), side * (1.05 + i * 0.26), -h / 2 + 0.045, 0);
  return g;
}

function tablet(p: Paints) {
  const g = new Group(), w = 24.8, h = 17.9, d = 0.62;
  put(g, new Mesh(slab(w, h, d, 1.15, 0.14), p.metal));
  put(g, new Mesh(slab(w - 0.3, h - 0.3, 0.06, 1, 0.025), p.back), 0, 0, -d / 2);
  front(g, p, w - 0.16, h - 0.16, 1.07, 0.72, d / 2, [0, h / 2 - 0.44, 0.11]);
  put(g, new Mesh(slab(1.7, 3, 0.22, 0.84, 0.08), p.metal), w / 2 - 1.7, h / 2 - 2.3, -d / 2 - 0.06);
  eye(g, p, w / 2 - 1.7, h / 2 - 1.65, -d / 2 - 0.16, 0.5);
  const flash = put(g, new Mesh(new CircleGeometry(0.2, 24), p.flash), w / 2 - 1.7, h / 2 - 3.05, -d / 2 - 0.175);
  flash.rotation.y = Math.PI;
  put(g, new Mesh(new RoundedBoxGeometry(2, 0.09, 0.26, 3, 0.04), p.metal), -w / 2 + 3, h / 2 + 0.015, 0);
  put(g, new Mesh(new RoundedBoxGeometry(0.1, 0.9, 0.28, 4, 0.05), p.dark), w / 2 - 0.045, 0, 0);
  for (const side of [-1, 1]) for (const from of [-1, 1]) for (let i = 0; i < 8; i++) {
    const hole = put(g, new Mesh(new CylinderGeometry(0.06, 0.06, 0.1, 12), p.dark), side * (w / 2 - 0.045), from * (5.4 + i * 0.26), 0);
    hole.rotation.z = Math.PI / 2;
  }
  return g;
}

// one key per entry, "name:width"; a row fills the whole keyboard
const rows = [
  "esc:1.5 F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 ⏻:1.5",
  "` 1 2 3 4 5 6 7 8 9 0 - = delete:2",
  "tab:1.5 Q W E R T Y U I O P [ ] \\:1.5",
  "caps:1.8 A S D F G H J K L ; ' return:2.2",
  "shift:2.4 Z X C V B N M , . / shift:2.6",
  "fn ctrl alt cmd:1.3 _:5.4 cmd:1.3 alt ◂ ▴ ▾ ▸",
].map((row) => row.split(" ").map((key) => { const [name, size] = key.split(":"); return { name, size: Number(size ?? 1) }; }));

function keyboard(p: Paints, w: number, h: number) {
  const g = new Group(), gap = 0.26, tops = document.createElement("canvas"), pen = tops.getContext("2d"), dots = 1536 / w;
  const parts: BufferGeometry[] = [];
  tops.width = 1536;
  tops.height = Math.round(h * dots);
  if (pen) Object.assign(pen, { fillStyle: "#d6d6dc", textAlign: "center", textBaseline: "middle" });
  const line = h / (rows.length - 0.4); // the top row is lower than the others
  rows.forEach((row, i) => {
    const high = i ? line : line * 0.6, y = i ? line * (i - 0.4) + high / 2 : high / 2;
    const unit = w / row.reduce((sum, key) => sum + key.size, 0);
    let x = 0;
    for (const { name, size } of row) {
      const wide = size * unit;
      parts.push(new RoundedBoxGeometry(wide - gap, high - gap, 0.16, 3, 0.07).translate(x + wide / 2 - w / 2, h / 2 - y, 0));
      if (pen && name !== "_") {
        pen.font = `500 ${(name.length > 1 ? 0.3 : 0.52) * dots}px system-ui, sans-serif`;
        pen.fillText(name, (x + wide / 2) * dots, y * dots);
      }
      x += wide;
    }
  });
  put(g, new Mesh(mergeGeometries(parts), p.keys));
  parts.forEach((part) => part.dispose());
  const letters = new CanvasTexture(tops);
  letters.colorSpace = SRGBColorSpace;
  letters.anisotropy = 8;
  p.letters.map = letters;
  put(g, new Mesh(new PlaneGeometry(w, h), p.letters), 0, 0, 0.083);
  return g;
}

function laptop(p: Paints) {
  const g = new Group(), w = 31.2, h = 22, thick = 1, thin = 0.46;
  const base = put(g, new Group(), 0, thick / 2, 0);
  base.rotation.x = -Math.PI / 2; // modelled standing up like the others, then laid down
  put(base, new Mesh(slab(w, h, thick, 1.15, 0.16), p.metal));
  put(base, new Mesh(slab(w - 2.6, 10.4, 0.05, 0.4, 0.02), p.dark), 0, 4.2, thick / 2 - 0.015);
  put(base, keyboard(p, w - 2.9, 10.1), 0, 4.2, thick / 2 + 0.06);
  put(base, new Mesh(slab(12.7, 7.9, 0.04, 0.45, 0.015), p.dark), 0, -5.9, thick / 2 - 0.016);
  put(base, new Mesh(slab(12.62, 7.82, 0.05, 0.42, 0.02), p.back), 0, -5.9, thick / 2 - 0.014);
  put(base, new Mesh(slab(4.6, 0.7, 0.05, 0.3, 0.02), p.dark), 0, -h / 2 + 0.05, thick / 2 - 0.02); // where a finger lifts the lid
  for (const [x, long] of [[-w / 2 + 0.03, 0.95], [w / 2 - 0.03, 0.95]]) for (const y of [7.6, 5.9]) put(base, new Mesh(new RoundedBoxGeometry(0.1, long, 0.32, 4, 0.05), p.dark), x, y, 0);
  const hinge = put(g, new Mesh(new CylinderGeometry(0.36, 0.36, w - 5.5, 32), p.dark), 0, thick - 0.12, -h / 2 + 0.25);
  hinge.rotation.z = Math.PI / 2;
  const lid = put(g, new Group(), 0, thick + 0.02, -h / 2 + 0.25);
  lid.name = "lid";
  const top = put(lid, new Group(), 0, h / 2 - 0.25, -thin / 2);
  put(top, new Mesh(slab(w, h, thin, 1.15, 0.14), p.metal));
  front(top, p, w - 0.3, h - 0.3, 1.02, 0.5, thin / 2, [0, h / 2 - 0.4, 0.09]);
  return g;
}

// the room each takes while turning: its height, how far its corners reach from the middle, and where that middle is
const devices = { phone: { model: phone, high: 16.6, reach: 3.8, middle: 0 }, tablet: { model: tablet, high: 19.5, reach: 12.5, middle: 0 }, laptop: { model: laptop, high: 21, reach: 18, middle: 9.6 } };
const screenRatio: Record<MockupDevice, number> = { phone: 6.66 / 14.66, tablet: 23.2 / 16.3, laptop: 29.9 / 20.7 };

/** Throws when the browser has no WebGL. */
export function createMockup(canvas: HTMLCanvasElement, name: MockupDevice) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = NeutralToneMapping; // keeps the chosen color true
  const { model, high, reach, middle } = devices[name];
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 1, 400), p = paints(), light = studio(renderer);
  // set on each material, as envMapIntensity only counts there
  for (const m of Object.values(p)) if (m instanceof MeshStandardMaterial) m.envMap = light.texture;
  const sun = put(scene, new DirectionalLight("#fff", 0.9), -12, 20, 18);
  const tilted = put(scene, new Group()), turned = put(tilted, new Group()), device = put(turned, model(p), 0, -middle, 0);
  const ground = put(turned, shadow());
  const lid = device.getObjectByName("lid");
  const laid = name === "laptop";
  ground.scale.set(laid ? 42 : reach * 2.4, laid ? 34 : reach * 1.1, 1);

  return {
    paint(css: string, variant: MockupVariant) {
      const color = toRgb(canvas, css);
      const [metal, back] = finishes[variant], clay = variant === "clay";
      p.metal.setValues({ color, ...metal });
      p.back.setValues({ color, ...back });
      for (const [part, [own, shade]] of Object.entries(details) as [keyof typeof details, readonly [string, number]][]) {
        p[part].color.set(clay ? color : own);
        if (clay) p[part].color.multiplyScalar(shade);
      }
      p.glass.roughness = clay ? 0.95 : 0.2;
      p.lens.metalness = clay ? 0 : 0.6;
      p.shine.visible = p.letters.visible = !clay;
    },
    /** Shows a picture or video, cropped like CSS object-fit: cover, from the top. */
    show(source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement) {
      p.screen.map?.dispose();
      const video = source instanceof HTMLVideoElement;
      const map = video ? new VideoTexture(source) : new Texture(source);
      const ratio = (video ? source.videoWidth / source.videoHeight : source.width / source.height) / screenRatio[name];
      map.repeat.set(Math.min(1, 1 / ratio), Math.min(1, ratio));
      map.offset.set((1 - map.repeat.x) / 2, 1 - map.repeat.y);
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = renderer.capabilities.getMaxAnisotropy();
      map.needsUpdate = true;
      p.screen.map = map;
      p.screen.needsUpdate = true;
    },
    resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); // past 2x costs a lot and looks the same
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    draw({ turn, tilt, open, lift }: MockupPose) {
      // stands back just far enough for the device to fit however it is turned
      const half = Math.tan((camera.fov / 2) * rad), up = (high / 2) * Math.cos(tilt * rad) + reach * Math.abs(Math.sin(tilt * rad));
      camera.position.z = Math.max(up, reach / camera.aspect) / half + reach * 0.7;
      tilted.rotation.x = tilt * rad;
      turned.rotation.y = turn * rad;
      device.position.y = lift - middle;
      ground.position.y = laid ? -middle - 0.6 : -high / 2 - 0.4;
      (ground.material as Material).opacity = 1 - lift * 0.35;
      if (lid) lid.rotation.x = (90 - open) * rad;
      renderer.render(scene, camera);
    },
    dispose() {
      free(scene);
      Object.values(p).forEach((m) => { if ("map" in m) m.map?.dispose(); m.dispose(); });
      sun.dispose();
      light.dispose();
      renderer.dispose();
    },
  };
}
