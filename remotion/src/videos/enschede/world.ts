// Enschede Fireworks Disaster (2000): S.E. Fireworks depot in Roombeek,
// fire, containers, escalating explosions, destroyed homes, memorial,
// chain-reaction analogy, investigators, storage reforms, rebuilt
// neighbourhood. Memorial tone: no bodies, no death jokes.
// update(id,f,camera) poses all (pure). Bridge look values unchanged:
// day az75/el48, golden az6/el7, ink #030303, plum #241726, grain OFF.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, prop, Kit, kitClone } from "./build";
import { beam, ctex, planksHD, grassHD, cloudHD, roofHD, cobbleHD, brick, stoneHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, splashFx, sparkFx } from "./cast";
import { FPS, D0, SHOTS, camAt, smooth, clamp01, FOREGROUND, ShotDef } from "./story";
const KENNEY = ["tree_oak","tree_default","tree_fat","tree_cone","tree-high-round","plant_bushLarge","plant_bush","hedge","flower_redA","flower_yellowA","flower_purpleA","grass_large","grass"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {};
const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
};
const bx = (mat: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0), mat);
const sph = (mat: THREE.Material, r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
  const m = mesh(new THREE.SphereGeometry(r, 18, 14), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 16) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);
const cableBetween = (mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r = 0.045) => {
  const d = b.clone().sub(a), len = d.length();
  const m = mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
};
export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>; private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private street = new THREE.Group(); private interior = new THREE.Group();
  private fireSet = new THREE.Group(); private truck = new THREE.Group();
  private blast = new THREE.Group(); private ruin = new THREE.Group();
  private memorial = new THREE.Group(); private analogy = new THREE.Group();
  private invest = new THREE.Group(); private reform = new THREE.Group();
  private depotFlame: THREE.Group | null = null;
  private flames: THREE.Group[] = []; private candleFlames: THREE.Group[] = [];
  private matchFlames: THREE.Group[] = []; private smokes: THREE.Mesh[] = [];
  private bursts: THREE.Group[] = []; private beacons: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4();
  private v = new THREE.Vector3(); private sph2 = new THREE.Sphere();
  constructor(kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0,1,2,3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0,1,2,3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const M = (key: string, color: string) => lam(key, () => ({ color }));
    const cream = M("cream", "#f2e3c2"), white = M("white", "#f7f2e4");
    const steelD = M("steelDark", "#3d444c"), black = M("nearBlack", "#23262e");
    const wood = lam("woodBeam", () => ({ map: beam() }));
    const red = M("signalRed", "#c0353a"), yellow = M("ochre", "#e8b93a"), brass = M("brass", "#b07a3a");
    const glassM = M("glassSolid", "#7fb6c9");
    const groundPlane = (G: THREE.Group, mat: THREE.Material, y = -0.02) => {
      const g = mesh(new THREE.PlaneGeometry(180, 110), mat, 0, y, -18);
      g.rotation.x = -Math.PI / 2; g.castShadow = false; G.add(g);
    };
    const backdrop = (G: THREE.Group, cols: string[]) => {
      for (let i = 0; i < 7; i++) {
        const x = -27 + i * 9, h = 7 + ((i * 41) % 5);
        G.add(bx(M("bgBld" + (i % 4), cols[i % cols.length]), x - 4, 0, -25 - (i % 2) * 3, x + 4, h, -21 - (i % 2) * 3));
        for (let wy = 0; wy < 3; wy++) for (let wx = 0; wx < 3; wx++)
          G.add(bx(M("bgWin", "#ffe2a8"), x - 2.6 + wx * 2.6 - 0.55, 1.8 + wy * 2.2, -20.92 - (i % 2) * 3, x - 2.6 + wx * 2.6 + 0.55, 3.0 + wy * 2.2, -20.8 - (i % 2) * 3));
      }
    };
    const house = (G: THREE.Group, x: number, z: number, w: number, h: number, col: string, roofCol: string, damaged = false) => {
      const H = new THREE.Group(); H.position.set(x, 0, z);
      H.add(bx(M("house" + col, col), -w / 2, 0, -1.6, w / 2, h, 1.6));
      for (let i = 0; i < 3; i++) H.add(bx(M("house" + col, col), -w / 2 + i * w * 0.16, h + i * 0.55, 1.15, w / 2 - i * w * 0.16, h + (i + 1) * 0.55, 1.65));
      const roof = mesh(new THREE.ConeGeometry(w * 0.72, 1.9, 4), M("roof" + roofCol, roofCol), 0, h + 0.95, -0.2);
      roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.62);
      if (damaged) { roof.rotation.z = 0.22; roof.position.y -= 0.7; roof.position.x += 0.5; }
      H.add(roof);
      H.add(bx(cream, -w / 2 - 0.12, h - 0.28, 1.55, w / 2 + 0.12, h, 1.72));
      for (const wx of [-w * 0.28, w * 0.28]) for (const wy of [h * 0.32, h * 0.68]) {
        H.add(bx(damaged ? black : new THREE.MeshBasicMaterial({ color: "#ffe2a8" }), wx - 0.55, wy - 0.75, 1.6, wx + 0.55, wy + 0.75, 1.74));
        H.add(bx(white, wx - 0.07, wy - 0.75, 1.74, wx + 0.07, wy + 0.75, 1.8));
      }
      H.add(bx(M("doorCol", "#2f5f6a"), -0.55, 0, 1.6, 0.55, 2.2, 1.76));
      H.add(sph(brass, 0.11, 0.38, 1.1, 1.82));
      if (damaged) {
        H.add(bx(M("rubble", "#9a8a7a"), -w / 2, 0, 2.0, -w / 2 + 1.6, 0.7, 3.2));
        H.add(bx(M("rubble2", "#8a7a6a"), w / 2 - 1.8, 0, 2.1, w / 2 - 0.2, 0.5, 3.4));
        const beamD = bx(wood, -1.4, 0.1, 2.6, 1.6, 0.38, 2.9); beamD.rotation.z = 0.18; H.add(beamD);
      }
      G.add(H); return H;
    };
    const burst = (G: THREE.Group, x: number, y: number, z: number, s = 1, col = "#e8b93a") => {
      const B = new THREE.Group(); B.position.set(x, y, z); B.scale.setScalar(s);
      const mat = new THREE.MeshBasicMaterial({ color: col });
      B.add(sph(mat, 0.22, 0, 0, 0));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const ray = cyl(mat, 0.05, 0.09, 1.15, Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0, 6);
        ray.rotation.z = a - Math.PI / 2; ray.castShadow = false; B.add(ray);
        const tip = sph(mat, 0.13, Math.cos(a) * 1.38, Math.sin(a) * 1.38, 0); tip.castShadow = false; B.add(tip);
      }
      B.traverse((o) => o.layers.set(NOINK));
      G.add(B); this.bursts.push(B); return B;
    };
    const crate = (G: THREE.Group, x: number, y: number, z: number, s = 1, col = "#c9a06a", label = "#c0353a") => {
      const C = new THREE.Group(); C.position.set(x, y, z); C.scale.setScalar(s);
      C.add(bx(M("crate" + col, col), -0.85, 0, -0.65, 0.85, 1.15, 0.65));
      C.add(bx(wood, -0.92, 1.15, -0.72, 0.92, 1.3, 0.72));
      C.add(bx(white, -0.5, 0.35, 0.65, 0.5, 0.95, 0.72));
      const disc = cyl(new THREE.MeshBasicMaterial({ color: label }), 0.17, 0.17, 0.08, 0, 0.65, 0.74, 16);
      disc.rotation.x = Math.PI / 2; C.add(disc);
      G.add(C); return C;
    };
    const container = (G: THREE.Group, x: number, z: number, col: string, yaw = 0) => {
      const C = new THREE.Group(); C.position.set(x, 0, z); C.rotation.y = yaw;
      C.add(bx(M("cont" + col, col), -2.6, 0.15, -1.15, 2.6, 2.55, 1.15));
      for (let i = 0; i < 7; i++) C.add(bx(M("contRib" + col, col), -2.3 + i * 0.75, 0.25, 1.15, -2.05 + i * 0.75, 2.45, 1.28));
      C.add(bx(steelD, -2.65, 0, -1.2, 2.65, 0.18, 1.2));
      C.add(bx(steelD, -2.65, 2.55, -1.2, 2.65, 2.72, 1.2));
      G.add(C); return C;
    };
    const bicycle = (G: THREE.Group, x: number, z: number, col = "#2f5f6a") => {
      const B = new THREE.Group(); B.position.set(x, 0, z);
      for (const wx of [-0.62, 0.62]) {
        B.add(mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 22), black, wx, 0.44, 0));
        B.add(cyl(steelD, 0.04, 0.04, 0.8, wx, 0.44, 0, 6));
      }
      B.add(cableBetween(M("bike" + col, col), new THREE.Vector3(-0.62, 0.44, 0), new THREE.Vector3(0.05, 0.95, 0), 0.045));
      B.add(cableBetween(M("bike" + col, col), new THREE.Vector3(0.05, 0.95, 0), new THREE.Vector3(0.62, 0.44, 0), 0.045));
      B.add(cableBetween(M("bike" + col, col), new THREE.Vector3(-0.62, 0.44, 0), new THREE.Vector3(0.45, 1.05, 0), 0.045));
      B.add(bx(black, -0.18, 0.98, -0.14, 0.28, 1.1, 0.14));
      B.add(cyl(steelD, 0.04, 0.04, 0.62, 0.58, 1.18, 0, 6));
      const bars = cyl(steelD, 0.035, 0.035, 0.7, 0.58, 1.42, 0, 6); bars.rotation.x = Math.PI / 2; B.add(bars);
      G.add(B); return B;
    };
    const flame = (G: THREE.Group, x: number, y: number, z: number, s = 1, list = this.flames) => {
      const F = new THREE.Group(); F.position.set(x, y, z);
      const outer = sph(new THREE.MeshBasicMaterial({ color: "#e86e2a" }), 0.44 * s, 0, 0.58 * s, 0, 0.62, 1.45, 0.62);
      const tip = mesh(new THREE.ConeGeometry(0.17 * s, 1.05 * s, 10), new THREE.MeshBasicMaterial({ color: "#e86e2a" }), 0.08 * s, 1.35 * s, 0);
      tip.rotation.z = -0.22; tip.castShadow = false; tip.layers.set(NOINK); F.add(tip);
      const inner = sph(new THREE.MeshBasicMaterial({ color: "#ffc94d" }), 0.25 * s, 0, 0.44 * s, 0.34 * s, 0.62, 1.4, 0.62);
      outer.castShadow = inner.castShadow = false; outer.layers.set(NOINK); inner.layers.set(NOINK);
      F.add(outer, inner); G.add(F); list.push(F); return F;
    };
    const candles = (G: THREE.Group, n: number, y = 0) => {
      for (let i = 0; i < n; i++) {
        const x = -3.6 + i * (7.2 / Math.max(1, n - 1)) + ((i * 37) % 10) / 22 - 0.2;
        const z = 0.9 + ((i * 53) % 10) / 9;
        G.add(cyl(white, 0.13, 0.15, 0.55 + (i % 3) * 0.22, x, y + 0.3 + (i % 3) * 0.11, z, 10));
        flame(G, x, y + 0.62 + (i % 3) * 0.22, z, 0.22, this.candleFlames);
      }
    };
    const smokePuffs = (G: THREE.Group, n: number, cx: number, cy: number, cz: number, spread = 4) => {
      for (let i = 0; i < n; i++) {
        const sm = sph(new THREE.MeshBasicMaterial({ color: "#8a8f9a", transparent: true, opacity: 0.2 }), 0.8 + ((i * 37) % 10) / 12, cx, cy, cz, 1.35, 0.75, 1);
        sm.castShadow = false; sm.layers.set(NOINK);
        sm.userData = { cx, cy, cz, spread, i, n };
        this.smokes.push(sm); G.add(sm);
      }
    };
    const depot = (G: THREE.Group, x: number, z: number, s = 1) => {
      const D = new THREE.Group(); D.position.set(x, 0, z); D.scale.setScalar(s);
      D.add(bx(M("depotWall", "#b8ab94"), -5.2, 0, -2.6, 5.2, 4.6, 2.6));
      D.add(bx(M("depotRoof", "#6e5a4a"), -5.5, 4.6, -2.9, 5.5, 5.15, 2.9));
      D.add(bx(red, -5.2, 3.7, 2.6, 5.2, 4.15, 2.78));
      for (const dx of [-3.4, 0, 3.4]) {
        D.add(bx(steelD, dx - 1.15, 0.1, 2.6, dx + 1.15, 3.1, 2.76));
        for (let i = 0; i < 4; i++) D.add(bx(black, dx - 1.15, 0.7 + i * 0.65, 2.76, dx + 1.15, 0.82 + i * 0.65, 2.82));
      }
      burst(D, 0, 5.9, 2.2, 0.85);
      G.add(D); return D;
    };
    const trees = (G: THREE.Group) => {
      const b = new Batch();
      prop(b, kit, "tree_oak", -12.5, 0, -2, 7); prop(b, kit, "tree_oak", 12.5, 0, -2, 7.5);
      prop(b, kit, "plant_bushLarge", -9.6, 0, 2.6, 1.6); prop(b, kit, "plant_bushLarge", 9.6, 0, 2.6, 1.6);
      prop(b, kit, "flower_redA", -7.2, 0, 3.4, 0.9); prop(b, kit, "flower_yellowA", 7.2, 0, 3.4, 0.9);
      b.build(G, false);
    };
    // ---------- Roombeek street + depot (shots 1-4) ----------
    {
      const G = this.street;
      groundPlane(G, lam("cobbleHD", () => ({ map: cobbleHD() })));
      G.add(bx(M("sidewalk", "#d9c9a8"), -18, -0.02, -3.4, 18, 0.14, 7.5));
      G.add(bx(M("garden", "#7a9a5a"), -18, 0.02, -9.5, 18, 0.16, -3.4));
      backdrop(G, ["#8a7a92", "#a38a7a", "#7a8a9a", "#9a7a7a"]);
      depot(G, 0, -7.2, 0.88);
      house(G, -7.5, -5.6, 4.6, 6.4, "#b06a52", "#6e4a3a");
      house(G, 7.5, -5.6, 4.6, 6.4, "#c98a5a", "#5a4a5e");
      house(G, -12.2, -6.6, 4.2, 5.6, "#a38a7a", "#6e4a3a");
      house(G, 12.2, -6.6, 4.2, 5.6, "#8a9a8a", "#5a4a5e");
      G.add(cyl(steelD, 0.06, 0.08, 6.4, -6.2, 3.2, 0.6, 8));
      G.add(bx(red, -6.2, 5.65, 0.55, -4.7, 6.05, 0.65));
      G.add(bx(white, -6.2, 5.25, 0.55, -4.7, 5.65, 0.65));
      G.add(bx(M("flagBlue", "#2e4a8c"), -6.2, 4.85, 0.55, -4.7, 5.25, 0.65));
      bicycle(G, -4.6, 1.6); bicycle(G, 4.9, 1.9, "#c0353a"); bicycle(G, 6.4, 0.9, "#38506b");
      crate(G, -2.2, 0.14, 0.4, 0.95); crate(G, 2.4, 0.14, 0.2, 0.85, "#b8905a", "#e8b93a");
      trees(G); R.add(G);
    }
    // ---------- inside the depot: 177 tonnes (shot 5) ----------
    {
      const G = this.interior;
      G.add(bx(M("woodFloor", "#d3a76e"), -17, -0.35, -8, 17, 0, 11));
      G.add(bx(M("hallWall", "#e8d9b8"), -17, 0, -7.4, 17, 10.5, -6.6));
      G.add(bx(red, -17, 8.2, -6.62, 17, 8.9, -6.5));
      burst(G, 0, 6.6, -6.3, 1.15);
      for (const sx of [-6.7, -3.4, 3.4, 6.7]) for (let lvl = 0; lvl < 3; lvl++)
        crate(G, sx + (lvl % 2) * 0.25, lvl * 1.32, -4.6, 1.55, lvl % 2 ? "#b8905a" : "#c9a06a", ["#c0353a","#e8b93a","#2f8c5a","#5a8fc2"][(lvl + (sx > 0 ? 1 : 0)) % 4]);
      crate(G, -1.6, 0, -2.2, 1.35); crate(G, 1.7, 0, -2.4, 1.25, "#b8905a", "#5a8fc2");
      for (let i = 0; i < 5; i++) {
        const rx = -6.4 + i * 0.85;
        const stick = cyl(wood, 0.05, 0.05, 3.0, rx, 1.5, 1.2, 6); stick.rotation.z = 0.16; G.add(stick);
        const head = mesh(new THREE.ConeGeometry(0.24, 0.85, 10), M("rocket" + i, ["#c0353a","#e8b93a","#2f8c5a","#5a8fc2","#c25a7a"][i]), rx - 0.24, 3.25, 1.2);
        head.rotation.z = 0.16; G.add(head);
      }
      R.add(G);
    }
    // ---------- fire begins + containers (shots 6-7) ----------
    {
      const G = this.fireSet;
      groundPlane(G, lam("cobbleHD", () => ({ map: cobbleHD() })));
      G.add(bx(M("sidewalk", "#d9c9a8"), -18, -0.02, -3.2, 18, 0.14, 7.5));
      backdrop(G, ["#a38a7a", "#8a7a92", "#7a8a9a"]);
      depot(G, 0, -6.6, 1.05);
      container(G, -6.8, -2.6, "#2f6a8c", 0.12);
      container(G, 6.8, -2.6, "#a34a3a", -0.12);
      crate(G, -3.6, 0.14, -0.6, 1.0); crate(G, 3.8, 0.14, -0.4, 0.9, "#b8905a", "#e8b93a");
      this.depotFlame = flame(G, 0, 2.6, -4.1, 1.45);
      flame(G, -6.8, 2.55, -2.6, 1.35); flame(G, 6.8, 2.55, -2.6, 1.2);
      flame(G, -3.6, 1.3, -0.6, 0.8); flame(G, 3.8, 1.2, -0.4, 0.7);
      burst(G, -5.2, 6.4, -4.5, 0.55, "#ffc94d"); burst(G, 5.4, 7.0, -4.8, 0.45, "#ff9a5a");
      smokePuffs(G, 14, 0, 7.5, -5.5, 7);
      trees(G); R.add(G);
    }
    // ---------- firefighters + truck (shot 8) ----------
    {
      const G = this.truck;
      groundPlane(G, lam("cobbleHD", () => ({ map: cobbleHD() })));
      G.add(bx(M("sidewalk", "#d9c9a8"), -18, -0.02, -3.2, 18, 0.14, 7.5));
      backdrop(G, ["#8a7a92", "#a38a7a", "#7a8a9a"]);
      depot(G, 0, -8.2, 0.95);
      flame(G, 0, 2.8, -5.6, 1.35); flame(G, -4.4, 1.8, -6.0, 0.75);
      smokePuffs(G, 10, 0, 7.2, -7, 6);
      const T = new THREE.Group(); T.position.set(3.3, 0, -0.9); T.rotation.y = -0.18;
      T.add(bx(red, -3.4, 0.85, -1.05, 1.1, 3.1, 1.05));
      T.add(bx(M("truckRed2", "#a82e33"), 1.1, 0.85, -1.05, 3.3, 2.55, 1.05));
      T.add(bx(glassM, 1.45, 1.75, 1.05, 3.05, 2.4, 1.14));
      T.add(bx(white, -3.4, 1.85, 1.05, 3.3, 2.15, 1.12));
      T.add(bx(steelD, -3.55, 0.55, -1.1, 3.45, 0.9, 1.1));
      for (const wx of [-2.3, 2.2]) {
        const wheel = cyl(black, 0.62, 0.62, 0.42, wx, 0.62, 1.02, 18); wheel.rotation.x = Math.PI / 2; T.add(wheel);
        const hub = cyl(cream, 0.26, 0.26, 0.46, wx, 0.62, 1.02, 14); hub.rotation.x = Math.PI / 2; T.add(hub);
      }
      for (const lz of [-0.42, 0.42]) T.add(bx(cream, -3.2, 3.35, lz - 0.07, 1.0, 3.52, lz + 0.07));
      for (let i = 0; i < 8; i++) T.add(bx(cream, -3.0 + i * 0.55, 3.35, -0.42, -2.88 + i * 0.55, 3.5, 0.42));
      for (const bxPos of [1.7, 2.7]) {
        const beacon = sph(new THREE.MeshBasicMaterial({ color: "#5a8fc2" }), 0.24, bxPos, 2.82, 0);
        beacon.castShadow = false; beacon.layers.set(NOINK); T.add(beacon); this.beacons.push(beacon);
      }
      G.add(T);
      G.add(cableBetween(M("hose", "#e8d9b8"), new THREE.Vector3(1.4, 0.35, 0.4), new THREE.Vector3(-2.6, 0.3, 1.8), 0.11));
      const jet = mesh(new THREE.ConeGeometry(0.55, 4.6, 12), new THREE.MeshBasicMaterial({ color: "#9fd4ea", transparent: true, opacity: 0.32 }), -2.4, 2.3, -3.0);
      jet.rotation.z = 0.85; jet.castShadow = false; jet.layers.set(NOINK); G.add(jet);
      house(G, -10.5, -5.4, 4.4, 6.0, "#b06a52", "#6e4a3a");
      trees(G); R.add(G);
    }
    // ---------- escalating explosions, distant (shot 9) ----------
    {
      const G = this.blast;
      groundPlane(G, lam("cobbleHD", () => ({ map: cobbleHD() })));
      G.add(bx(M("sidewalk", "#d9c9a8"), -20, -0.02, -2.6, 20, 0.14, 8));
      backdrop(G, ["#7a8a9a", "#a38a7a", "#8a7a92"]);
      depot(G, 0, -9.5, 1.1);
      house(G, -9.8, -6.4, 4.6, 6.2, "#b06a52", "#6e4a3a");
      house(G, 9.8, -6.4, 4.6, 6.2, "#c98a5a", "#5a4a5e");
      flame(G, 0, 3.2, -6.8, 2.4); flame(G, -3.4, 2.4, -7.4, 1.7); flame(G, 3.4, 2.4, -7.4, 1.6);
      burst(G, 0, 9.6, -8.5, 1.5, "#ffc94d"); burst(G, -5.6, 8.2, -8, 0.9, "#ff9a5a"); burst(G, 5.6, 8.6, -8, 0.8, "#ffd9a0");
      smokePuffs(G, 18, 0, 9.5, -8.5, 8);
      trees(G); R.add(G);
    }
    // ---------- destroyed homes, empty street (shot 10) ----------
    {
      const G = this.ruin;
      groundPlane(G, M("ashGround", "#a89a8a"));
      G.add(bx(M("sidewalk", "#d8cbb2"), -20, -0.02, -2.8, 20, 0.14, 8));
      backdrop(G, ["#8a7a92", "#7a8a9a", "#a38a7a"]);
      house(G, -7.4, -5.8, 4.6, 6.0, "#b06a52", "#6e4a3a", true);
      house(G, 0, -6.4, 5.0, 6.6, "#c98a5a", "#5a4a5e", true);
      house(G, 7.4, -5.8, 4.6, 6.0, "#a38a7a", "#6e4a3a", true);
      house(G, -14.2, -6.6, 4.2, 5.6, "#8a9a8a", "#5a4a5e", true);
      house(G, 14.2, -6.6, 4.2, 5.6, "#b06a52", "#6e4a3a", false);
      smokePuffs(G, 10, 0, 7.8, -7, 9);
      bicycle(G, -3.4, 1.6, "#3d444c");
      R.add(G);
    }
    // ---------- memorial plaque + candles (shots 11, 16) ----------
    {
      const G = this.memorial;
      groundPlane(G, M("memGround", "#9aa88a"));
      G.add(bx(M("sidewalk", "#d9c9a8"), -16, -0.02, -2.6, 16, 0.14, 7.5));
      house(G, -10.8, -6.0, 4.6, 6.2, "#c98a5a", "#5a4a5e");
      house(G, 10.8, -6.0, 4.6, 6.2, "#b06a52", "#6e4a3a");
      house(G, -5.8, -8.8, 4.4, 6.0, "#a38a7a", "#6e4a3a");
      house(G, 5.8, -8.8, 4.4, 6.0, "#8a9a8a", "#5a4a5e");
      G.add(bx(lam("plaqueStone", () => ({ map: stoneHD() })), -2.6, 0.5, -4.3, 2.6, 4.3, -3.6));
      G.add(bx(M("plaqueTrim", "#8a7a5a"), -2.85, 4.3, -4.45, 2.85, 4.65, -3.45));
      G.add(bx(M("plaqueBase", "#8a7a5a"), -3.1, 0, -4.6, 3.1, 0.55, -3.3));
      burst(G, 0, 3.25, -3.45, 0.62, "#e8b93a");
      for (let i = 0; i < 3; i++) G.add(bx(M("plaqueLine", "#8a7a5a"), -1.5, 1.35 + i * 0.42, -3.58, 1.5, 1.47 + i * 0.42, -3.5));
      candles(G, 13, 0.14);
      for (const fx of [-4.6, 4.6]) for (let i = 0; i < 6; i++)
        G.add(sph(M("flower" + (i % 3), ["#c25a7a","#e8b93a","#f2e3c2"][i % 3]), 0.3, fx + ((i * 41) % 10) / 8 - 0.6, 0.42, 0.4 + ((i * 31) % 10) / 10));
      trees(G); R.add(G);
    }
    // ---------- chain-reaction analogy (shots 12-13) ----------
    {
      const G = this.analogy;
      G.add(bx(M("woodFloor", "#d3a76e"), -16, -0.35, -9, 16, 0, 11));
      G.add(bx(M("analogyWall", "#7b8aa8"), -16, 0, -8.2, 16, 11, -7.4));
      burst(G, -4.6, 8.3, -6.9, 1.35, "#ffc94d");
      burst(G, 4.8, 8.8, -6.9, 0.95, "#ff9a5a");
      burst(G, 0.2, 9.6, -6.9, 0.75, "#9fd4ea");
      G.add(bx(wood, -4.6, 0, -2.6, 4.6, 0.35, 1.6));
      for (const lx of [-4.0, 4.0]) G.add(bx(wood, lx - 0.25, -1.6, -2.2, lx + 0.25, 0, 1.2));
      G.add(bx(M("matchbox", "#c9a06a"), -3.9, 0.35, -2.3, 3.9, 1.15, 1.3));
      G.add(bx(M("matchboxIn", "#8a6a4a"), -3.6, 1.0, -2.0, 3.6, 1.22, 1.0));
      for (let i = 0; i < 9; i++) {
        const mx = -3.1 + i * 0.78;
        const stick = cyl(M("matchStick", "#e8d9a8"), 0.09, 0.09, 2.7, mx, 2.15, -0.5, 8);
        stick.rotation.z = (i - 4) * 0.045; G.add(stick);
        G.add(sph(red, 0.24, mx - (i - 4) * 0.06, 3.62, -0.5, 0.85, 1.15, 0.85));
        flame(G, mx - (i - 4) * 0.06, 3.75, -0.5, 0.55, this.matchFlames);
      }
      for (let i = 0; i < 3; i++) {
        const mx = 5.6 + i * 1.7;
        const stick = cyl(M("matchStick", "#e8d9a8"), 0.09, 0.09, 2.4, mx, 1.2, 0.6, 8);
        stick.rotation.z = 0.5; G.add(stick);
        G.add(sph(M("matchHeadCalm", "#8a7a6a"), 0.22, mx - 0.58, 2.28, 0.6, 0.85, 1.15, 0.85));
      }
      R.add(G);
    }
    // ---------- investigators (shot 14) ----------
    {
      const G = this.invest;
      groundPlane(G, lam("cobbleHD", () => ({ map: cobbleHD() })));
      G.add(bx(M("sidewalk", "#d9c9a8"), -18, -0.02, -3.0, 18, 0.14, 7.5));
      backdrop(G, ["#a38a7a", "#7a8a9a", "#8a7a92"]);
      container(G, -4.9, -3.6, "#2f6a8c", 0.1);
      container(G, 5.0, -3.8, "#a34a3a", -0.08);
      crate(G, -1.8, 0.14, -1.2, 1.3, "#c9a06a", "#c0353a");
      crate(G, 1.6, 0.14, -1.4, 1.2, "#b8905a", "#2f8c5a");
      crate(G, 0, 1.72, -1.3, 1.05, "#c9a06a", "#e8b93a");
      const CB = new THREE.Group(); CB.position.set(-4.8, 0, 0.6); CB.rotation.z = 0.06;
      CB.add(bx(wood, -1.05, 0, -0.12, 1.05, 3.1, 0.12));
      CB.add(bx(white, -0.88, 0.25, 0.12, 0.88, 2.85, 0.2));
      for (let i = 0; i < 5; i++) CB.add(bx(M("clipLine", "#8a8f9a"), -0.68, 2.35 - i * 0.38, 0.2, 0.68 - (i % 2) * 0.35, 2.47 - i * 0.38, 0.26));
      const seal = cyl(red, 0.34, 0.34, 0.1, 0.45, 0.62, 0.26, 18); seal.rotation.x = Math.PI / 2; CB.add(seal);
      CB.add(bx(steelD, -0.45, 2.95, 0.05, 0.45, 3.35, 0.3));
      G.add(CB);
      G.add(mesh(new THREE.TorusGeometry(0.85, 0.11, 10, 26), brass, 1.6, 1.05, -0.35));
      G.add(cableBetween(wood, new THREE.Vector3(2.25, 0.45, -0.35), new THREE.Vector3(3.1, -0.3, -0.35), 0.09));
      trees(G); R.add(G);
    }
    // ---------- reforms: separated bunkers + rebuilt Roombeek (15) ----------
    {
      const G = this.reform;
      groundPlane(G, M("memGround", "#9aa88a"));
      G.add(bx(M("sidewalk", "#d9c9a8"), -18, -0.02, -3.0, 18, 0.14, 7.5));
      house(G, -11.4, -6.2, 4.6, 6.2, "#c98a5a", "#5a4a5e");
      house(G, 11.4, -6.2, 4.6, 6.2, "#b06a52", "#6e4a3a");
      house(G, -6.2, -7.4, 4.4, 6.0, "#a38a7a", "#6e4a3a");
      house(G, 6.2, -7.4, 4.4, 6.0, "#8a9a8a", "#5a4a5e");
      for (const bxPos of [-4.8, 0, 4.8]) {
        G.add(sph(M("earthMound", "#7a9a5a"), 2.1, bxPos, 0.1, -2.7, 1.15, 0.72, 0.9));
        G.add(bx(steelD, bxPos - 0.75, 0.1, -1.15, bxPos + 0.75, 1.65, -0.98));
        G.add(bx(yellow, bxPos - 0.75, 1.65, -1.15, bxPos + 0.75, 1.88, -0.98));
        burst(G, bxPos, 2.8, -1.6, 0.42, "#e8b93a");
      }
      for (let i = 0; i < 9; i++) G.add(bx(wood, -7.2 + i * 1.8, 0, 0.9, -7.05 + i * 1.8, 1.05, 1.05));
      G.add(bx(wood, -7.3, 0.78, 0.92, 7.3, 0.95, 1.03));
      bicycle(G, -5.2, 2.0); bicycle(G, 5.4, 2.2, "#c0353a");
      trees(G); R.add(G);
    }
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      m.visible = id === 1 || id === 2 || id === 3 || id === 9 || id === 11 || id === 15 || id === 16;
    }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    // ---- sets per shot ----
    this.street.visible = id >= 1 && id <= 4;
    this.interior.visible = id === 5;
    this.fireSet.visible = id === 6 || id === 7;
    this.truck.visible = id === 8;
    this.blast.visible = id === 9;
    this.ruin.visible = id === 10;
    this.memorial.visible = id === 11 || id === 16;
    this.analogy.visible = id === 12 || id === 13;
    this.invest.visible = id === 14;
    this.reform.visible = id === 15;

    // ---- animation (anchors from words.json) ----
    if (this.depotFlame) {
      const grow = id === 6 ? 0.3 + smooth((tau - 20.24) / 2.2) * 1.0 : 1.3;
      this.depotFlame.scale.set(grow, grow * (1 + Math.sin(t * 11) * 0.16), grow);
    }
    this.flames.forEach((fl, i) => {
      if (fl === this.depotFlame) return;
      const k = 1 + Math.sin(t * 10 + i * 1.7) * 0.18;
      fl.scale.set(1, k, 1); fl.rotation.z = Math.sin(t * 6 + i) * 0.07;
    });
    this.candleFlames.forEach((fl, i) => {
      fl.scale.set(1, 1 + Math.sin(t * 7 + i * 2.3) * 0.22, 1);
      fl.rotation.z = Math.sin(t * 5 + i) * 0.1;
    });
    // packed matches light one after another (chain reaction, shots 12-13)
    this.matchFlames.forEach((fl, i) => {
      const lit = id === 12 ? smooth((tau - 47.22 - i * 0.22) / 0.35) : 1;
      const k = Math.max(0.001, lit) * (1 + Math.sin(t * 11 + i * 1.9) * 0.18);
      fl.scale.set(k, k, k); fl.visible = lit > 0.02;
    });
    this.smokes.forEach((sm) => {
      const u = sm.userData as { cx: number; cy: number; cz: number; spread: number; i: number; n: number };
      const cyc = ((t * 0.11 + u.i / u.n) % 1);
      sm.position.set(u.cx - u.spread / 2 + ((u.i * 61) % 100) / 100 * u.spread + Math.sin(u.i * 2.1 + t) * 0.4,
        u.cy + cyc * 3.2, u.cz + ((u.i * 37) % 30) / 14);
      (sm.material as THREE.MeshBasicMaterial).opacity = 0.22 * Math.sin(cyc * Math.PI);
    });
    this.bursts.forEach((b, i) => { const k = 1 + Math.sin(t * 2.4 + i * 1.3) * 0.05; b.scale.setScalar((b.userData.s0 ?? (b.userData.s0 = b.scale.x)) * k); b.rotation.z = Math.sin(t * 0.8 + i) * 0.06; });
    this.beacons.forEach((bc, i) => { const on = Math.sin(t * 9 + i * Math.PI) > 0; bc.scale.setScalar(on ? 1.25 : 0.75); });

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right }, 0);
    splashFx(tau, st); sparkFx(tau, st, 0);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph2.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
