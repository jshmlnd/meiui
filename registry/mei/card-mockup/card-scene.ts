// The 3D side of ID Card and Visa Card: builds the cards and what the badge hangs from, in code. Sizes are in cm.
import {
  AdditiveBlending, CircleGeometry, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping,
  PerspectiveCamera, PlaneGeometry, RepeatWrapping, Scene, TorusGeometry, WebGLRenderer, type Material, type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { brushed, chipArt, foil, ID, idBack, idFront, mix, ribbon, VISA, visaBack, visaFront, visaRelief, type CardLook, type IdLook, type Photo, type VisaLook } from "./card-art";
import { face, free, put, rad, rounded, shadow, slab, studio, toRgb, type Hole } from "@/registry/mei/mockup/stage";

/** Turn, tilt and roll in degrees; x and y are how far the card is pulled from where it rests, in cm. */
export type CardPose = { turn: number; tilt: number; roll: number; x: number; y: number };

const ABOVE = 12; // from the hook to the neck, out of sight
type Built = { root: Group; spinner: Group; hanging: Group; straps: Mesh[]; ground?: Mesh; high: number; reach: number; middle: number };

/** Two printed faces on a card. */
function faces(parent: Group, w: number, h: number, r: number, d: number, front: Material, back: Material, ...holes: Hole[]) {
  put(parent, new Mesh(face(w, h, r, ...holes), front), 0, 0, d / 2 + 0.002);
  const behind = put(parent, new Mesh(face(w, h, r, ...holes), back), 0, 0, -d / 2 - 0.002);
  behind.rotation.y = Math.PI;
}

function visa(look: VisaLook, font: string): Built {
  const { variant } = look, color = variant === "holo" ? mix(look.color, "#fff", 0.72) : look.color;
  const w = VISA.w / 100, h = VISA.h / 100, d = variant === "glass" ? 0.16 : 0.1, r = 0.34, edge = 0.03, root = new Group(), spinner = put(root, new Group());
  const repeat = (map: Texture) => { map.wrapS = map.wrapT = RepeatWrapping; return map; };
  const finish = {
    metal: () => ({ metalness: 0.8, roughness: 0.78, roughnessMap: repeat(brushed()), envMapIntensity: 2.6 }),
    plastic: () => ({ metalness: 0, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.06 }),
    glass: () => ({ metalness: 0, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true }),
    holo: () => ({ metalness: 0.85, roughness: 0.24, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [180, 720] as [number, number], iridescenceThicknessMap: foil() }),
  }[variant];
  if (variant === "glass") {
    // the faces only carry the print; both sides of the body are drawn, so its edges light up from within
    put(spinner, new Mesh(slab(w, h, d, r, 0.05), new MeshPhysicalMaterial({ color, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.5, depthWrite: false, side: DoubleSide })));
  } else put(spinner, new Mesh(slab(w, h, d, r, edge), new MeshPhysicalMaterial({ color: variant === "metal" ? mix(color, "#fff", 0.35) : color, metalness: variant === "plastic" ? 0 : 1, roughness: 0.3 })));
  const raised = variant === "plastic" || variant === "metal";
  const front = new MeshPhysicalMaterial({ map: visaFront(look, font), ...finish(), ...(raised && { bumpMap: visaRelief(look, font), bumpScale: variant === "plastic" ? 5 : -1 }) });
  const back = new MeshPhysicalMaterial({ map: visaBack(look, font), ...finish() });
  faces(spinner, w - edge * 2, h - edge * 2, r - edge, d, front, back);
  const gold = new MeshPhysicalMaterial({ map: chipArt(), metalness: 0.9, roughness: 0.3 });
  const chip = put(spinner, new Mesh(slab(1.24, 0.96, 0.03, 0.17, 0.01), new MeshPhysicalMaterial({ color: "#D9B566", metalness: 1, roughness: 0.3 })), -3.06, 0.16, d / 2 + 0.006);
  put(spinner, new Mesh(face(1.2, 0.92, 0.15), gold), chip.position.x, chip.position.y, d / 2 + 0.023);
  const ground = put(root, shadow(), 0, -h / 2 - 1, 0);
  ground.scale.set(w * 1.25, 4.2, 1);
  return { root, spinner, hanging: root, straps: [], ground, high: h + 1.8, reach: w / 2 + 0.1, middle: -0.35 };
}

/** A band that runs through the slot of the card and back up, seen from the side as a long ring. */
function loop(wide: number, tall: number, deep: number, thick: number, paint: Material) {
  const ring = rounded(deep, tall, deep / 2 - 0.001);
  ring.holes.push(rounded(deep - thick * 2, tall - thick * 2, deep / 2 - thick - 0.001));
  const band = new Mesh(new ExtrudeGeometry(ring, { depth: wide, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -wide / 2), paint);
  band.rotation.y = Math.PI / 2;
  return band;
}

function badge(look: IdLook, font: string, photo: Photo): Built {
  const { variant, hanger, color } = look, holder = variant === "holder", dark = variant === "dark";
  const w = ID.w / 100, h = ID.h / 100, d = 0.09, r = 0.42, edge = 0.028, root = new Group();
  // everything below turns around the place where the strap ends
  const hanging = put(root, new Group()), spinner = put(hanging, new Group());
  const slot: Hole = { w: 1.5, h: 0.32, r: 0.16, y: h / 2 - 0.55 };
  const top = holder ? h / 2 + 0.65 : slot.y; // of the slot that is used, from the middle of the card
  const gap = hanger === "none" ? 0 : hanger === "clip" ? 3 : 2.75;
  const card = put(spinner, new Group(), 0, hanger === "none" ? 0 : -gap - top, 0);

  const holes = holder || hanger === "none" ? [] : [slot];
  const plain = dark ? "#15161A" : variant === "event" ? color : "#F7F5F0";
  const finish = dark ? { metalness: 0.35, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.08 } : { roughness: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.14 };
  put(card, new Mesh(slab(w, h, d, r, edge, ...holes), new MeshPhysicalMaterial({ color: plain, ...finish })));
  // the printed faces are lit less by the room, or white paper would glow
  const printed = { ...finish, envMapIntensity: dark || variant === "event" ? 0.8 : 1.05 };
  faces(card, w - edge * 2, h - edge * 2, r - edge, d, new MeshPhysicalMaterial({ map: idFront(look, font, photo), ...printed }), new MeshPhysicalMaterial({ map: idBack(look, font), ...printed }), ...holes);
  if (variant !== "event") { // the hologram on the photo
    const seal = new MeshPhysicalMaterial({ color: "#E9EAF2", metalness: 1, roughness: 0.2, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [200, 760], iridescenceThicknessMap: foil(), transparent: true, opacity: 0.82 });
    put(card, new Mesh(new CircleGeometry(0.62, 48), seal), 1.98, -1.05, d / 2 + 0.008);
  }
  if (holder) {
    const W = w + 0.75, H = h + 2, up = 0.62, deep = 0.42;
    const frame = put(card, new Mesh(slab(W, H, deep, 0.62, 0.09, { w: 1.5, h: 0.34, r: 0.17, y: top - up }, { w: w - 0.36, h: h - 0.36, r: 0.3, y: -up }), new MeshPhysicalMaterial({ color: mix(color, "#0b0b0d", 0.94), roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2 })), 0, up, 0);
    frame.name = "frame";
    // only adds reflections, like the window of the holder
    const glass = new MeshPhysicalMaterial({ color: "#000", roughness: 0.06, transparent: true, blending: AdditiveBlending, depthWrite: false, envMapIntensity: 0.3 });
    put(card, new Mesh(face(w - 0.36, h - 0.36, 0.3), glass), 0, 0, 0.12);
  }

  const straps: Mesh[] = [];
  if (hanger !== "none") {
    const steel = new MeshStandardMaterial({ color: "#C9CCD2", metalness: 1, roughness: 0.2, envMapIntensity: 1.35 });
    const clear = new MeshPhysicalMaterial({ color: "#E8EBF0", roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.55, depthWrite: false, side: DoubleSide });
    const deep = holder ? 0.62 : 0.4;
    if (hanger === "lanyard") {
      const cloth = new MeshStandardMaterial({ map: ribbon(color, look.company, font), roughness: 0.85, side: DoubleSide });
      put(spinner, loop(0.95, 1.5, deep, 0.07, clear), 0, -gap + 0.62, 0);
      const ring = put(spinner, new Mesh(new TorusGeometry(0.36, 0.075, 16, 40), steel), 0, -1.28, 0); // through the loop
      ring.scale.set(1.25, 1, 1);
      put(spinner, new Mesh(new CylinderGeometry(0.13, 0.17, 0.5, 24), steel), 0, -0.72, 0);
      put(spinner, new Mesh(new CylinderGeometry(0.21, 0.21, 0.12, 24), steel), 0, -0.5, 0);
      put(hanging, new Mesh(new RoundedBoxGeometry(1.72, 0.85, 0.38, 8, 0.18), steel), 0, -0.05, 0);
      for (const side of [-1, 1]) {
        const strap = put(root, new Mesh(new PlaneGeometry(1.5, ABOVE).translate(0, ABOVE / 2, 0), cloth), 0, 0, side * 0.05);
        strap.userData.neck = side * 1.5;
        straps.push(strap);
      }
    } else {
      put(spinner, loop(1.05, 2.3, deep, 0.07, clear), 0, -gap + 1.02, 0);
      for (const side of [-1, 1]) { // the press stud
        const stud = put(spinner, new Mesh(new CylinderGeometry(0.24, 0.26, 0.08, 32), steel), 0, -1.75, side * (deep / 2 + 0.03));
        stud.rotation.x = Math.PI / 2;
      }
      for (const side of [-1, 1]) { // the jaws, closed below and open above
        const jaw = put(spinner, new Mesh(slab(1.15, 2.1, 0.2, 0.24, 0.095, { w: 0.42, h: 0.42, r: 0.21, y: 0.52 }), steel), 0, -0.05, side * 0.24);
        jaw.rotation.x = side * 0.13;
      }
      const pin = put(spinner, new Mesh(new CylinderGeometry(0.15, 0.15, 1.3, 24), steel), 0, -0.05, 0);
      pin.rotation.z = Math.PI / 2;
    }
  }
  // from the bottom of the card to a little above what holds it
  const bottom = card.position.y - h / 2 - (holder ? 0.4 : 0), ceiling = hanger === "lanyard" ? 2.6 : hanger === "clip" ? 1.3 : h / 2 + (holder ? 1.6 : 0);
  return { root, spinner, hanging, straps, high: ceiling - bottom + 1, reach: w / 2 + 0.6, middle: (ceiling + bottom) / 2 };
}

/** Throws when the browser has no WebGL. */
export function createCard(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = NeutralToneMapping; // keeps the chosen colors true
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 1, 400), light = studio(renderer), tilted = put(scene, new Group());
  put(scene, new DirectionalLight("#fff", 0.9), -12, 20, 18);
  let built: Built | undefined;

  return {
    /** Builds the card anew. The old one goes last, so what the graphics card prepared for it is used again. */
    paint(look: CardLook, photo?: Photo) {
      const color = toRgb(canvas, look.color), font = getComputedStyle(canvas).fontFamily || "sans-serif", old = built;
      built = look.kind === "id" ? badge({ ...look, color }, font, photo) : visa({ ...look, color }, font);
      built.root.traverse((o) => {
        const m = o instanceof Mesh && (o.material as Material);
        if (m instanceof MeshStandardMaterial) m.envMap = light.texture;
      });
      tilted.add(built.root);
      if (old) { tilted.remove(old.root); free(old.root); }
    },
    resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); // past 2x costs a lot and looks the same
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    draw({ turn, tilt, roll, x, y }: CardPose) {
      if (!built) return;
      const { spinner, hanging, straps, ground, high, reach, middle } = built, half = Math.tan((camera.fov / 2) * rad);
      camera.position.set(0, middle, Math.max(high / 2, reach / camera.aspect) / half + reach * 0.6);
      tilted.rotation.x = tilt * rad;
      if (ground) {
        // the card floats, its shadow stays on the ground
        spinner.position.y = y;
        (ground.material as Material).opacity = Math.max(0.2, 1 - Math.max(0, y) * 0.5);
        ground.rotation.z = turn * rad;
      } else hanging.position.set(x, y, 0);
      for (const strap of straps) {
        const away = strap.userData.neck - x, up = ABOVE - y;
        strap.position.set(x, y, strap.position.z);
        strap.rotation.z = -Math.atan2(away, up);
        strap.scale.y = Math.hypot(away, up) / ABOVE;
      }
      hanging.rotation.z = roll * rad;
      spinner.rotation.y = turn * rad;
      renderer.render(scene, camera);
    },
    dispose() {
      if (built) free(built.root);
      light.dispose();
      renderer.dispose();
    },
  };
}
