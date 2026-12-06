// Grafica 3D dei mattoncini (three.js), condivisa da TV e telefoni.
// Coordinate del gioco: x = sinistra→destra, y = fondo→davanti, z = strato (altezza).
// In three.js: X = x, Z = y, Y = altezza.
import * as THREE from '../../vendor/three.module.min.js';
import { COLORI } from './modelli.js';

export { THREE };

const BOX = new THREE.BoxGeometry(0.96, 0.96, 0.96);
const EDGES = new THREE.EdgesGeometry(BOX);
const STUD = new THREE.CylinderGeometry(0.27, 0.27, 0.16, 20);
const EDGE_MAT = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 });
const mats = new Map();
export function mat(c) {
  if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: COLORI[c]?.hex || c, roughness: 0.42, metalness: 0.02 }));
  return mats.get(c);
}

export function makeRenderer(canvas, { alpha = true, maxDpr = 2 } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha });
  r.setPixelRatio(Math.min(maxDpr, window.devicePixelRatio || 1));
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setClearColor(0x000000, 0);
  return r;
}

export function makeScene(radius = 8) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xaab4c8, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(radius * 0.6, radius * 1.4, radius * 0.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.left = -radius; sc.right = radius; sc.top = radius; sc.bottom = -radius; sc.near = 0.5; sc.far = radius * 5;
  sun.shadow.bias = -0.0015;
  scene.add(sun);
  return scene;
}

// tavoletta verde con i bottoncini
export function makePlate(size, color = '#43b04a') {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(size + 0.3, 0.3, size + 0.3), m);
  base.position.y = -0.15;
  base.receiveShadow = true;
  base.userData.plate = true;
  g.add(base);
  const studs = new THREE.InstancedMesh(STUD, m, size * size);
  const off = (size - 1) / 2;
  const tmp = new THREE.Object3D();
  let i = 0;
  for (let x = 0; x < size; x++) for (let y = 0; y < size; y++) {
    tmp.position.set(x - off, 0.08, y - off); tmp.updateMatrix(); studs.setMatrixAt(i++, tmp.matrix);
  }
  studs.receiveShadow = true;
  g.add(studs);
  g.userData.base = base;
  return g;
}

// piatto girevole chiaro, per esporre i modelli sulla TV
export function makeTurntable(r) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, 0.3, 64), new THREE.MeshStandardMaterial({ color: '#d9e4f2', roughness: 0.7 }));
  disc.position.y = -0.15;
  disc.receiveShadow = true;
  g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.06, 8, 64), new THREE.MeshStandardMaterial({ color: '#ffd21f', roughness: 0.4 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = -0.02;
  g.add(ring);
  return g;
}

function brickMesh(c) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(BOX, mat(c));
  box.castShadow = true; box.receiveShadow = true;
  g.add(box);
  g.add(new THREE.LineSegments(EDGES, EDGE_MAT));
  const stud = new THREE.Mesh(STUD, mat(c));
  stud.position.y = 0.56; stud.castShadow = true;
  stud.userData.stud = true;
  g.add(stud);
  g.userData.box = box; g.userData.stud = stud;
  return g;
}

// Una costruzione: insieme di mattoncini che si aggiorna aggiungendo o togliendo solo quelli cambiati.
export class Costruzione extends THREE.Group {
  constructor(size) {
    super();
    this.size = size;
    this.bricks = new Map(); // "x,y,z" -> group
    this.anims = [];
  }

  setSize(size) { this.size = size; for (const [k, b] of this.bricks) b.position.copy(this.pos(...k.split(',').map(Number))); }

  pos(x, y, z) { const off = (this.size - 1) / 2; return new THREE.Vector3(x - off, z + 0.5, y - off); }

  setCells(cells, { pop = true } = {}) {
    const want = new Map(cells.map((c) => [`${c[0]},${c[1]},${c[2]}`, c[3]]));
    for (const [k, b] of this.bricks) {
      if (want.get(k) !== b.userData.color) { this.remove(b); this.bricks.delete(k); }
    }
    for (const [k, color] of want) {
      if (this.bricks.has(k)) continue;
      const [x, y, z] = k.split(',').map(Number);
      const b = brickMesh(color);
      b.userData.color = color; b.userData.cell = [x, y, z];
      b.children.forEach((ch) => { ch.userData.cell = [x, y, z]; });
      b.position.copy(this.pos(x, y, z));
      this.add(b);
      this.bricks.set(k, b);
      if (pop) { b.scale.setScalar(0.5); this.anims.push({ b, t: 0, type: 'pop' }); }
    }
    // bottoncino visibile solo se sopra non c'è niente
    for (const [k, b] of this.bricks) {
      const [x, y, z] = k.split(',').map(Number);
      b.userData.stud.visible = !this.bricks.has(`${x},${y},${z + 1}`);
    }
  }

  // i mattoncini cadono dall'alto uno dopo l'altro, dal basso verso l'alto
  drop(total = 1.6) {
    const list = [...this.bricks.values()].sort((a, b) => a.userData.cell[2] - b.userData.cell[2] || a.userData.cell[1] - b.userData.cell[1]);
    const step = list.length > 1 ? total / list.length : 0;
    this.anims = this.anims.filter((a) => a.type !== 'drop');
    list.forEach((b, i) => { b.visible = false; this.anims.push({ b, t: -i * step, type: 'drop', y: b.position.y }); });
  }

  update(dt) {
    if (!this.anims.length) return;
    this.anims = this.anims.filter((a) => {
      a.t += dt;
      if (a.type === 'pop') {
        const k = Math.min(1, a.t / 0.16);
        a.b.scale.setScalar(0.5 + 0.5 * (1 - (1 - k) ** 3) + Math.sin(k * Math.PI) * 0.12);
        return k < 1;
      }
      if (a.t < 0) return true;
      a.b.visible = true;
      const k = Math.min(1, a.t / 0.35);
      a.b.position.y = a.y + (1 - k) ** 2 * 5;
      return k < 1;
    });
  }
}

// camera che orbita attorno al modello
export class Orbita {
  constructor(camera, { yaw = -0.6, pitch = 0.62, radius = 12, target = new THREE.Vector3(0, 1, 0) } = {}) {
    this.camera = camera; this.yaw = yaw; this.pitch = pitch; this.radius = radius; this.target = target;
    this.goalYaw = null;
    this.apply();
  }

  apply() {
    const { yaw, pitch, radius, target } = this;
    this.camera.position.set(target.x + radius * Math.cos(pitch) * Math.sin(yaw), target.y + radius * Math.sin(pitch), target.z + radius * Math.cos(pitch) * Math.cos(yaw));
    this.camera.lookAt(target);
  }

  update(dt) {
    if (this.goalYaw == null) return;
    const d = this.goalYaw - this.yaw;
    if (Math.abs(d) < 0.002) { this.yaw = this.goalYaw; this.goalYaw = null; } else this.yaw += d * Math.min(1, dt * 10);
    this.apply();
  }
}

// distanza della camera perché un modello di queste misure stia tutto nell'inquadratura
export function fitRadius(w, d, h, aspect = 1, fov = 35) {
  // anche il piatto girevole deve stare (quasi) tutto nell'inquadratura
  const span = Math.max(Math.hypot(w, d) * 1.1, (Math.max(w, d) * 1.5 + 1.8) * 0.85, h * 1.3, 3);
  const k = aspect < 1 ? 1 / aspect : 1;
  return (span * 0.72 * k) / Math.tan((fov * Math.PI) / 360) + 1.5;
}

// Molte "finestre" 3D in una pagina con un solo canvas: ogni vista segue un elemento HTML.
export class Palco {
  constructor(canvas) {
    this.canvas = canvas;
    this.r = makeRenderer(canvas, { maxDpr: 1.5 });
    this.views = new Set();
    this.last = performance.now();
    const loop = (t) => { this.frame(Math.min(0.05, (t - this.last) / 1000)); this.last = t; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  // el: elemento da seguire; spin: giri al secondo; cells: mattoncini; opts: { turntable, plate }
  vista(el, cells, { spin = 0.06, pitch = 0.55, yaw = -0.6, turntable = true, drop = false, size = null } = {}) {
    const { w, d, h } = dims(cells);
    const sz = size || Math.max(w, d, 1);
    const scene = makeScene(Math.max(6, sz * 1.2));
    const pivot = new THREE.Group();
    scene.add(pivot);
    const cs = new Costruzione(sz);
    // centra il modello sul piatto
    const off = (sz - 1) / 2;
    cs.position.set(off - (w - 1) / 2, 0, off - (d - 1) / 2);
    cs.setCells(cells, { pop: false });
    if (drop) cs.drop();
    pivot.add(cs);
    if (turntable) pivot.add(makeTurntable(Math.max(w, d) * 0.75 + 0.9));
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
    const orb = new Orbita(camera, { yaw, pitch, radius: 10, target: new THREE.Vector3(0, h * 0.45, 0) });
    const v = { el, scene, camera, orb, pivot, cs, spin, w, d, h, angle: 0, hidden: false };
    this.views.add(v);
    return v;
  }

  togli(v) { if (v) this.views.delete(v); }
  svuota() { this.views.clear(); }

  frame(dt) {
    const r = this.r;
    const W = this.canvas.clientWidth; const H = this.canvas.clientHeight;
    if (this.canvas.width !== Math.round(W * r.getPixelRatio()) || this.canvas.height !== Math.round(H * r.getPixelRatio())) r.setSize(W, H, false);
    r.setScissorTest(false);
    r.clear();
    r.setScissorTest(true);
    const c = this.canvas.getBoundingClientRect();
    for (const v of this.views) {
      if (!v.el.isConnected) { this.views.delete(v); continue; }
      if (v.hidden) continue;
      const b = v.el.getBoundingClientRect();
      if (b.width < 4 || b.height < 4 || b.bottom < c.top || b.top > c.bottom) continue;
      if (v.el.closest('[hidden]')) continue;
      const aspect = b.width / b.height;
      v.camera.aspect = aspect;
      v.orb.radius = fitRadius(v.w, v.d, v.h, aspect);
      v.orb.apply();
      v.camera.updateProjectionMatrix();
      v.pivot.rotation.y += dt * v.spin * Math.PI * 2;
      v.cs.update(dt);
      // coordinate relative al canvas (che può non partire dall'angolo dello schermo)
      const x = b.left - c.left; const y = c.bottom - b.bottom;
      r.setViewport(x, y, b.width, b.height);
      r.setScissor(x, y, b.width, b.height);
      r.render(v.scene, v.camera);
    }
  }
}

export function dims(cells) {
  let w = 1; let d = 1; let h = 1;
  for (const [x, y, z] of cells) { w = Math.max(w, x + 1); d = Math.max(d, y + 1); h = Math.max(h, z + 1); }
  return { w, d, h };
}

// porta una costruzione all'angolo (0,0,0): per mostrarla centrata
export function normalizza(cells) {
  if (!cells.length) return [];
  const mx = Math.min(...cells.map((c) => c[0])); const my = Math.min(...cells.map((c) => c[1])); const mz = Math.min(...cells.map((c) => c[2]));
  return cells.map(([x, y, z, c]) => [x - mx, y - my, z - mz, c]);
}
