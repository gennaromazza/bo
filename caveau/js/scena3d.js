// La sala del caveau in 3D (three.js), pensata prima di tutto per le chiavette TV:
//  - niente luci calcolate né ombre: l'oro e l'acciaio sono "matcap" (una foto del materiale disegnata qui), i bagliori sono immagini sommate;
//  - la risoluzione si abbassa da sola se il dispositivo fatica, e il livello giusto viene ricordato.
import * as THREE from '../../vendor/three.module.min.js';
import { TINTE, euro } from './comune.js';

const V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const facile = (t) => 1 - Math.pow(1 - t, 3); // parte forte e frena
const dolce = (t) => t * t * (3 - 2 * t);
const molla = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

function tela(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---------- materiali ----------
function matcap(base, toni, luci) {
  return tela(256, 256, (c, w) => {
    const g = c.createLinearGradient(0, 0, 0, w); toni.forEach(([p, col]) => g.addColorStop(p, col));
    c.fillStyle = base; c.fillRect(0, 0, w, w); c.fillStyle = g; c.fillRect(0, 0, w, w);
    luci.forEach(([x, y, r, col]) => { const l = c.createRadialGradient(x * w, y * w, 0, x * w, y * w, r * w); l.addColorStop(0, col); l.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = l; c.fillRect(0, 0, w, w); });
  });
}
function materiali() {
  const m = (t, extra) => new THREE.MeshMatcapMaterial({ matcap: t, ...extra });
  const oro = matcap('#8a5a14', [[0, '#fff1b8'], [0.22, '#f2c14e'], [0.47, '#d99a34'], [0.6, '#7a4711'], [0.74, '#c98a2a'], [1, '#3a1f05']], [[0.34, 0.2, 0.28, 'rgba(255,252,230,.95)'], [0.78, 0.66, 0.24, 'rgba(255,170,80,.55)']]);
  const acciaio = matcap('#4a5a5c', [[0, '#eaf6f2'], [0.25, '#93aaa8'], [0.5, '#3a4d4f'], [0.58, '#16211f'], [0.75, '#5c7472'], [1, '#0c1413']], [[0.3, 0.2, 0.26, 'rgba(255,255,255,.9)'], [0.8, 0.6, 0.22, 'rgba(255,190,110,.35)']]);
  const verde = matcap('#0d3a33', [[0, '#3f8a78'], [0.35, '#145046'], [0.6, '#07231f'], [1, '#020b0a']], [[0.3, 0.2, 0.25, 'rgba(190,255,230,.55)'], [0.8, 0.7, 0.25, 'rgba(255,180,90,.28)']]);
  const nero = matcap('#101614', [[0, '#57635f'], [0.3, '#1d2624'], [0.6, '#070a09'], [1, '#000']], [[0.3, 0.2, 0.2, 'rgba(255,255,255,.75)'], [0.8, 0.7, 0.3, 'rgba(255,150,60,.3)']]);
  return { oro: m(oro), acciaio: m(acciaio), verde: m(verde), nero: m(nero), tOro: oro, tAcciaio: acciaio, tVerde: verde };
}
const alone = () => tela(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });

// ---------- disegni déco ----------
function parete() {
  const t = tela(512, 1024, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#020c0b'); g.addColorStop(0.55, '#0a332c'); g.addColorStop(1, '#041713'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    // ventagli sovrapposti, a scaglie
    const r = w / 4;
    for (let y = h + r; y > -r; y -= r / 2) { const riga = Math.round(y / (r / 2)) % 2; for (let x = riga ? 0 : r; x <= w + r; x += r * 2) {
      c.beginPath(); c.arc(x, y, r, Math.PI, TAU); c.closePath(); c.fillStyle = '#082a24'; c.fill();
      for (let k = 1; k <= 4; k++) { c.beginPath(); c.arc(x, y, r * k / 4, Math.PI, TAU); c.strokeStyle = `rgba(226,178,84,${k === 4 ? 0.55 : 0.2})`; c.lineWidth = k === 4 ? 3 : 1.5; c.stroke(); }
    } }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 1); return t;
}
function pavimento() {
  return tela(1024, 1024, (c, w) => {
    c.fillStyle = '#04110f'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2);
    for (let k = 0; k < 32; k++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, w / 2, k * TAU / 32, (k + 1) * TAU / 32); c.closePath(); c.fillStyle = k % 2 ? '#0c3a32' : '#061f1b'; c.fill(); }
    [[0.5, 10], [0.46, 3], [0.33, 7], [0.31, 2], [0.15, 6]].forEach(([r, l]) => { c.beginPath(); c.arc(0, 0, w * r - l, 0, TAU); c.strokeStyle = '#c8963c'; c.lineWidth = l; c.stroke(); });
    for (let k = 0; k < 16; k++) { c.save(); c.rotate(k * TAU / 16); c.beginPath(); c.moveTo(w * 0.15, 0); c.lineTo(w * 0.22, 12); c.lineTo(w * 0.31, 0); c.lineTo(w * 0.22, -12); c.closePath(); c.fillStyle = '#c8963c'; c.fill(); c.restore(); }
  });
}

// parallelepipedo con gli spigoli smussati: con i matcap è lo smusso che fa brillare il bordo
function smussato(w, h, d, r = 0.06) {
  const s = new THREE.Shape(); const a = w / 2 - r; const b = h / 2 - r;
  s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -(d - 2 * r) / 2); return g;
}
// testo su più righe, grande quanto ci sta
function scrivi(c, testo, x, y, w, h, { max = 120, peso = 700, col = '#fff6dc', font = 'Josefin Sans' } = {}) {
  let px = max; let righe = [];
  for (; px > 16; px -= 3) {
    c.font = `${peso} ${px}px "${font}", sans-serif`; righe = ['']; let largo = false;
    for (const p of String(testo).split(' ')) { const u = righe[righe.length - 1]; const pr = u ? u + ' ' + p : p; if (c.measureText(pr).width > w && u) righe.push(p); else righe[righe.length - 1] = pr; if (c.measureText(p).width > w) largo = true; }
    if (!largo && righe.length * px * 1.04 <= h) break;
  }
  c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
  righe.forEach((r, k) => c.fillText(r, x, y + (k - (righe.length - 1) / 2) * px * 1.04 + px * 0.06));
}
function targa(testo, { w = 512, h = 256, sotto = '', sfondo = ['#0f4a40', '#062722'], bordo = '#e5b64f', col = '#fff6dc', max = 110, grande = '' } = {}) {
  return tela(w, h, (c) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, sfondo[0]); g.addColorStop(1, sfondo[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = bordo; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28); c.lineWidth = 2; c.strokeRect(26, 26, w - 52, h - 52);
    if (grande) { scrivi(c, grande, w / 2, h * 0.36, w * 0.8, h * 0.46, { max: h * 0.5, col: bordo, font: 'Limelight', peso: 400 }); scrivi(c, testo, w / 2, h * 0.76, w * 0.84, h * 0.24, { max: 64, col }); } else scrivi(c, testo, w / 2, sotto ? h * 0.42 : h / 2, w - 80, h - (sotto ? 130 : 76), { max, col });
    if (sotto) scrivi(c, sotto, w / 2, h * 0.79, w - 90, 50, { max: 44, col: bordo });
  });
}

const LIVELLI = [1080, 900, 720, 600, 480, 360];
const INQ = { // dove sta la macchina da presa, e dove guarda
  sala: [[2.6, 2.7, 11.5], [2.5, 2.9, -4]], tutti: [[0, 2.6, 9.6], [0, 1.9, 0]], scena: [[0, 2.9, 8.2], [0, 2.7, -2]], porta: [[0, 3.9, 6.6], [0, 3.55, -8]], vicino: [[0, 3.9, 1.5], [0, 4, -8]],
  dentro: [[0, 3.7, -4.6], [0, 3.5, -14]], intro: [[-4.5, 1.2, 7], [0, 3.6, -8]], duello: [[0, 2.5, 8.4], [0, 2.2, 0]], bomba: [[0, 2.5, 8.9], [0, 1.9, 0]],
};

export class Palco {
  constructor(canvas, { qualita = 'auto' } = {}) {
    this.canvas = canvas;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    if (!r.capabilities.isWebGL2) throw new Error('serve WebGL 2');
    r.setClearColor('#010605'); this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog('#021210', 13, 34);
    this.cam = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 60);
    this.pos = new V3(0, 3, 14); this.mira = new V3(0, 3, -4); this.inq = 'sala'; this.scossa = 0; this.t = 0;
    this.anim = []; this.m = materiali(); this.tAlone = alone();
    this.chiavetta = /\bAFT|Silk|Fire ?TV|SMART-TV|Tizen|Web0S|CrKey|BRAVIA|Android.*TV/i.test(navigator.userAgent);
    this.qualita(qualita);
    this.luci = []; this._sala(); this._porta(); this._piedistalli(); this._particelle(); this._fulmini();
    this.set = new THREE.Group(); this.scene.add(this.set); this.tipo = '';
    addEventListener('resize', () => this._misura());
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    this._misura(); this.prima = performance.now(); this.tempi = []; this.giro = 0;
    const gira = (ora) => { requestAnimationFrame(gira); this._fotogramma(ora); };
    requestAnimationFrame(gira);
  }

  // ---------- prestazioni ----------
  qualita(q) {
    this.q = q; let liv = this.chiavetta ? 2 : 0;
    if (q === 'auto') { const s = Number(localStorage.getItem('caveau-livello')); if (s > 0 && s < LIVELLI.length) liv = s; } else liv = q === 'alta' ? 0 : 4;
    this.liv = liv; this.meta = this.chiavetta; this.tempi = [];
    if (this.r.domElement.clientHeight) this._misura();
  }
  _misura() {
    const w = innerWidth; const h = innerHeight; const pieno = h * Math.min(2, devicePixelRatio || 1);
    this.r.setPixelRatio(Math.min(pieno, LIVELLI[this.liv]) / h); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 1.5 ? 56 : 46; this.cam.updateProjectionMatrix();
    const ricco = this.liv < 4; if (this.riflesso) this.riflesso.visible = ricco; if (this.fasci) this.fasci.visible = ricco;
  }
  _fotogramma(ora) {
    if (document.hidden) { this.prima = ora; return; }
    this.giro++;
    // se non tiene i 60 al secondo è meglio un 30 regolare che un singhiozzo
    if (this.meta && this.giro % 2) return;
    const ms = ora - this.prima; this.prima = ora;
    if (ms < 400) this.tempi.push(ms);
    if (this.tempi.length >= 60) {
      const media = this.tempi.sort((a, b) => a - b)[36]; this.tempi = [];
      if (!this.meta && media > 21) this.meta = true;
      else if (this.q === 'auto' && media > (this.meta ? 39 : 21) && this.liv < LIVELLI.length - 1) { this.liv++; this._misura(); try { localStorage.setItem('caveau-livello', String(this.liv)); } catch { /* ignora */ } }
    }
    this.aggiorna(Math.min(0.08, ms / 1000)); this.r.render(this.scene, this.cam);
  }
  aggiorna(dt) {
    this.t += dt; const t = this.t;
    for (const a of [...this.anim]) { if (a.attesa > 0) { a.attesa -= dt; continue; } a.x = Math.min(1, a.x + dt / a.dur); a.f(a.ease(a.x), a.x); if (a.x >= 1) { this.anim.splice(this.anim.indexOf(a), 1); a.poi?.(); } }
    const [p, m] = INQ[this.inq]; const k = 1 - Math.exp(-dt * (this.inq === 'vicino' || this.inq === 'dentro' ? 0.75 : 2.1));
    this.pos.lerp(new V3(...p), k); this.mira.lerp(new V3(...m), k);
    this.scossa *= Math.exp(-dt * 4); const s = this.scossa;
    this.cam.position.set(this.pos.x + Math.sin(t * 0.21) * 0.3 + (Math.random() - 0.5) * s, this.pos.y + Math.sin(t * 0.17) * 0.12 + (Math.random() - 0.5) * s, this.pos.z);
    this.cam.lookAt(this.mira.x, this.mira.y, this.mira.z);
    this.fasci.children.forEach((f, i) => { f.rotation.z = Math.sin(t * 0.25 + i * 1.7) * 0.28 + (i - 1.5) * 0.16; });
    this.polvere.rotation.y = t * 0.012; this.polvere.position.y = Math.sin(t * 0.2) * 0.3;
    if (this.volano && !this.aperta) this.volano.rotation.z = Math.sin(t * 0.4) * 0.16;
    this.ogni?.(dt, t); this._muoviParticelle(dt); this._muoviFulmini(dt);
  }
  anima(dur, f, { ease = facile, attesa = 0, poi } = {}) { const a = { dur, f, ease, attesa, poi, x: 0 }; this.anim.push(a); if (!attesa) f(0, 0); return a; }
  inquadra(n) { this.inq = n; }
  bagliore(col, dim, op = 1, genitore = this.scene) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tAlone, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(dim); genitore.add(s); return s; }
  mesh(g, m, x = 0, y = 0, z = 0, genitore = this.scene) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); genitore.add(o); return o; }

  // ---------- la sala ----------
  _sala() {
    const { m, scene } = this;
    const mMuro = new THREE.MeshBasicMaterial({ map: parete(), side: THREE.BackSide });
    // il muro ha un foro tondo dietro la porta: da lì si vede la stanza del tesoro
    mMuro.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMuro;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMuro = (modelMatrix * vec4(position, 1.0)).xy;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMuro;').replace('#include <map_fragment>', 'if (distance(vMuro, vec2(0.0, 3.75)) < 3.5) discard;\n#include <map_fragment>'); };
    const muro = this.mesh(new THREE.CylinderGeometry(17, 17, 15, 48, 1, true, Math.PI * 0.55, Math.PI * 0.9), mMuro, 0, 7, 7); muro.renderOrder = -2;
    const suolo = this.mesh(new THREE.CircleGeometry(13, 64), new THREE.MeshBasicMaterial({ map: pavimento(), transparent: true, opacity: 0.86 }), 0, 0, 0); suolo.rotation.x = -Math.PI / 2; suolo.scale.y = 1.0; suolo.renderOrder = 1;
    // colonne scanalate con una lama di luce
    const col = new THREE.CylinderGeometry(0.55, 0.62, 10, 16); const cap = new THREE.CylinderGeometry(1.0, 0.6, 0.8, 8); const lama = new THREE.PlaneGeometry(0.12, 8.5);
    this.mLama = new THREE.MeshBasicMaterial({ color: '#ffd98a', fog: false });
    for (const x of [-10.2, -6.9, 6.9, 10.2]) {
      const z = Math.abs(x) > 8 ? -3.5 : -7; this.mesh(col, m.verde, x, 5, z); this.mesh(cap, m.oro, x, 9.6, z); const b = this.mesh(cap, m.oro, x, 0.3, z); b.rotation.x = Math.PI;
      this.mesh(lama, this.mLama, x * 0.985, 5, z + 0.66); const g = this.bagliore('#ffb347', 1, 0.34); g.scale.set(2.2, 11, 1); g.position.set(x, 5, z + 0.5); this.luci.push(g);
    }
    // fasci di luce dall'alto
    const tf = tela(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); const l = c.createLinearGradient(0, 0, w, 0); l.addColorStop(0, 'rgba(0,0,0,1)'); l.addColorStop(0.5, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = l; c.fillRect(0, 0, w, h); });
    this.mFascio = new THREE.MeshBasicMaterial({ map: tf, transparent: true, opacity: 0.2, color: '#ffe2a0', blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const gf = new THREE.BufferGeometry(); gf.setAttribute('position', new THREE.Float32BufferAttribute([-0.25, 0, 0, 0.25, 0, 0, 2.2, -12, 0, -2.2, -12, 0], 3)); gf.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); gf.setIndex([0, 2, 1, 0, 3, 2]);
    this.fasci = new THREE.Group(); [-4.5, -1.5, 1.5, 4.5].forEach((x) => this.mesh(gf, this.mFascio, x, 11, -3.5, this.fasci)); scene.add(this.fasci);
    const n = 130; const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 20; p[i * 3 + 1] = Math.random() * 8; p[i * 3 + 2] = (Math.random() - 0.5) * 16; }
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.polvere = new THREE.Points(gp, new THREE.PointsMaterial({ map: this.tAlone, color: '#ffdf9a', size: 0.09, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(this.polvere);
  }
  // umore della sala: il colore di lame, colonne e fasci
  umore(nome) {
    const a = { oro: '#ffb347', freddo: '#57d7ff', rosso: '#ff3b2f', verde: '#5dffb0' }[nome]; const da = this.luci[0].material.color.clone(); const c = new THREE.Color(a);
    this.anima(0.8, (k) => { this.luci.forEach((l) => l.material.color.lerpColors(da, c, k)); this.mLama.color.copy(this.luci[0].material.color).lerp(new THREE.Color('#fff'), 0.45); this.mFascio.color.copy(this.mLama.color); });
  }

  // ---------- la porta blindata ----------
  _porta() {
    const { m } = this; const R = 3.1; const tutto = new THREE.Group(); tutto.position.set(0, 3.75, -8);
    const giro = (punti, n = 72) => { const g = new THREE.LatheGeometry(punti.map(([x, y]) => new THREE.Vector2(x, y)), n); g.rotateX(Math.PI / 2); return g; };
    this.mesh(giro([[R + 0.02, -0.5], [R + 0.02, 0.25], [R + 0.25, 0.42], [R + 0.5, 0.42], [R + 0.55, 0.2], [R + 0.95, 0.2], [R + 1.05, 0], [R + 1.05, -0.4]]), m.acciaio, 0, 0, 0, tutto);
    const cerchio = new THREE.TorusGeometry(R + 0.74, 0.07, 8, 72); this.mesh(cerchio, m.oro, 0, 0, 0.24, tutto);
    const borchia = new THREE.SphereGeometry(0.1, 10, 8); const bb = new THREE.InstancedMesh(borchia, m.oro, 32); const o = new THREE.Object3D();
    for (let i = 0; i < 32; i++) { o.position.set(Math.cos(i * TAU / 32) * (R + 0.38), Math.sin(i * TAU / 32) * (R + 0.38), 0.44); o.updateMatrix(); bb.setMatrixAt(i, o.matrix); } tutto.add(bb);
    // dentro: la stanza del tesoro, accesa solo a porta aperta
    const dentro = this.interno = new THREE.Group(); dentro.visible = false; dentro.position.z = -0.6; tutto.add(dentro);
    const tb = tela(8, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff3c4'); g.addColorStop(0.5, '#e09a2e'); g.addColorStop(1, '#5a2f08'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const tubo = this.mesh(new THREE.CylinderGeometry(R, R, 9, 40, 1, true), new THREE.MeshBasicMaterial({ map: tb, side: THREE.BackSide, fog: false }), 0, 0, -4.5, dentro); tubo.rotation.x = -Math.PI / 2;
    this.mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshBasicMaterial({ color: '#ffdf95', fog: false }), 0, 0, -9, dentro);
    const bar = this.gBar = smussato(0.9, 0.24, 0.4, 0.05); const pila = new THREE.InstancedMesh(bar, m.oro, 96); let n = 0;
    for (const [cx, cz, lati] of [[-1.5, -4, 4], [1.5, -4.2, 4], [0, -6, 5]]) for (let y = 0; y < lati; y++) for (let k = 0; k < lati - y; k++) for (let d = 0; d < 2; d++) { if (n >= 96) break; o.position.set(cx + (k - (lati - y - 1) / 2) * 0.62 * 1.5, -2.25 + y * 0.26, cz + d * 0.48); o.rotation.set(0, (Math.random() - 0.5) * 0.12, 0); o.updateMatrix(); pila.setMatrixAt(n++, o.matrix); }
    pila.count = n; dentro.add(pila);
    const base = this.mesh(new THREE.BoxGeometry(3.7, 0.1, 9), m.oro, 0, -2.45, -4.5, dentro); base.renderOrder = 0;
    this.luceDentro = this.bagliore('#ffb04a', 9, 0.3, dentro); this.luceDentro.position.set(0, 0.6, -8.6);
    // l'anta: gira sul cardine di sinistra
    const anta = this.anta = new THREE.Group(); anta.position.set(-R, 0, 0); tutto.add(anta); const p = new THREE.Group(); p.position.x = R; anta.add(p);
    this.mesh(giro([[0, 0.34], [1.05, 0.34], [1.1, 0.22], [1.55, 0.22], [1.62, 0.36], [2.1, 0.36], [2.18, 0.24], [2.72, 0.24], [2.8, 0.34], [R - 0.06, 0.34], [R - 0.02, 0.2], [R - 0.02, -0.7], [0, -0.7]]), m.acciaio, 0, 0, 0, p);
    [1.32, 2.45].forEach((r) => this.mesh(new THREE.TorusGeometry(r, 0.045, 8, 64), m.oro, 0, 0, 0.25, p));
    const raggio = new THREE.InstancedMesh(smussato(0.07, 0.42, 0.08, 0.02), m.oro, 48); for (let i = 0; i < 48; i++) { const a = i * TAU / 48; o.position.set(Math.cos(a) * 2.45, Math.sin(a) * 2.45, 0.27); o.rotation.set(0, 0, a - Math.PI / 2); o.scale.set(1, i % 2 ? 0.6 : 1, 1); o.updateMatrix(); raggio.setMatrixAt(i, o.matrix); } o.scale.set(1, 1, 1); p.add(raggio);
    // catenacci
    this.cat = []; const gc = new THREE.CylinderGeometry(0.13, 0.13, 0.9, 14); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; const h = new THREE.Group(); h.rotation.z = a; p.add(h); const c = this.mesh(gc, m.oro, R - 0.1, 0, -0.35, h); c.rotation.z = Math.PI / 2; this.cat.push(c); }
    // volano
    const v = this.volano = new THREE.Group(); v.position.z = 0.75; p.add(v); this.mesh(new THREE.TorusGeometry(0.95, 0.09, 12, 48), m.oro, 0, 0, 0, v);
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + Math.PI / 2; const s = this.mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.25, 10), m.oro, Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0, v); s.rotation.z = a - Math.PI / 2; this.mesh(new THREE.SphereGeometry(0.13, 14, 10), m.oro, Math.cos(a) * 1.28, Math.sin(a) * 1.28, 0, v); }
    const moz = this.mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.55, 24), m.oro, 0, 0, -0.1, v); moz.rotation.x = Math.PI / 2;
    // cinque spie, una per serratura
    this.spie = []; for (let i = 0; i < 5; i++) { const a = Math.PI * (0.86 - i * 0.18); const x = Math.cos(a) * 1.86; const y = Math.sin(a) * 1.86; const gh = this.mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.16, 20), m.oro, x, y, 0.4, p); gh.rotation.x = Math.PI / 2; const l = this.mesh(new THREE.CircleGeometry(0.17, 20), new THREE.MeshBasicMaterial({ color: '#3a2a12', fog: false }), x, y, 0.49, p); const g = this.bagliore('#ffb347', 1.3, 0, p); g.position.set(x, y, 0.6); this.spie.push({ l, g }); }
    this.porta = tutto; this.scene.add(tutto);
    const al = this.aloneP = this.bagliore('#ffb347', 15, 0.3); al.position.set(0, 3.8, -9.5); al.renderOrder = -1;
    // riflesso sul pavimento lucido
    this.riflesso = new THREE.Group(); const spec = tutto.clone(true); spec.scale.y = -1; spec.position.y = -3.75; this.riflesso.add(spec); this.scene.add(this.riflesso); this.specAnta = spec.children[tutto.children.indexOf(anta)]; this.specDentro = spec.children[tutto.children.indexOf(dentro)];
    this.aperta = false;
  }
  spia(i, stato) { const s = this.spie[i]; if (!s) return; const c = { spenta: '#3a2a12', attesa: '#ffd25a', ok: '#4dff9d', no: '#ff3b2f' }[stato]; s.l.material.color.set(c); s.g.material.color.set(c); s.g.material.opacity = stato === 'spenta' ? 0 : 0.8; if (stato === 'ok' || stato === 'no') this.anima(0.6, (k) => s.g.scale.setScalar(1.3 + (1 - k) * 3)); }
  apriPorta(subito = false) {
    if (this.aperta) return; this.aperta = true; this.interno.visible = true; this.specDentro.visible = true; const d = subito ? 0.01 : 1; const gia = this.anim.length;
    this.anima(0.9 * d, (k) => this.cat.forEach((c, i) => { c.position.x = 3 - 0.75 * Math.max(0, Math.min(1, k * 1.6 - (i % 6) * 0.1)); }), { ease: dolce });
    const r0 = this.volano.rotation.z; this.anima(1.5 * d, (k) => { this.volano.rotation.z = r0 - k * TAU * 1.25; }, { ease: dolce, attesa: 0.9 * d });
    this.anima(4.2 * d, (k) => { this.anta.rotation.y = -k * 1.95; this.specAnta.rotation.y = this.anta.rotation.y; this.aloneP.material.opacity = 0.3 * (1 - k); this.luceDentro.material.opacity = 0.2 + k * 0.25; if (!subito) this.scossa = Math.max(this.scossa, 0.05 * (1 - k)); }, { ease: dolce, attesa: 2.1 * d });
    this.anim.slice(gia).forEach((a) => { a.porta = true; });
  }
  chiudiPorta() { this.anim = this.anim.filter((a) => !a.porta); this.aperta = false; this.interno.visible = false; this.specDentro.visible = false; this.anta.rotation.y = 0; this.specAnta.rotation.y = 0; this.cat.forEach((c) => { c.position.x = 3; }); this.aloneP.material.opacity = 0.3; this.spie.forEach((s, i) => this.spia(i, 'spenta')); }

  // ---------- piedistalli dei giocatori ----------
  _piedistalli() { this.ped = []; this.gruppoPed = new THREE.Group(); this.scene.add(this.gruppoPed); }
  giocatori(l, modo = 'tutti') {
    const { m } = this; const k = l.map((p) => p.nome + p.colore).join('|');
    if (k !== this.kPed) {
      const prima = this.kPed ? this.kPed.split('|').length : 0; this.kPed = k; this.ped.forEach((p) => { p.targa.material.map.dispose(); }); this.gruppoPed.clear();
      this.ped = l.map((g, i) => {
        const s = new THREE.Group(); this.gruppoPed.add(s);
        this.mesh(new THREE.CylinderGeometry(0.52, 0.6, 1.1, 8), m.verde, 0, 0.55, 0, s).rotation.y = Math.PI / 8; this.mesh(new THREE.CylinderGeometry(0.68, 0.56, 0.16, 32), m.oro, 0, 1.15, 0, s); this.mesh(new THREE.CylinderGeometry(0.72, 0.76, 0.14, 32), m.oro, 0, 0.07, 0, s);
        const an = this.mesh(new THREE.TorusGeometry(0.6, 0.035, 8, 40), new THREE.MeshBasicMaterial({ color: TINTE[g.colore], fog: false }), 0, 1.25, 0, s); an.rotation.x = Math.PI / 2;
        const gl = this.bagliore(TINTE[g.colore], 2.4, 0.5, s); gl.position.set(0, 1.35, -0.1);
        const tg = this.mesh(new THREE.PlaneGeometry(1.24, 0.42), new THREE.MeshBasicMaterial({ map: targa(g.nome, { w: 384, h: 130, sfondo: [TINTE[g.colore], TINTE[g.colore]], bordo: '#04110f', col: '#04110f', max: 78 }), fog: false }), 0, 0.62, 0.64, s);
        const bar = new THREE.InstancedMesh(this.gBar, m.oro, 20); bar.scale.setScalar(0.52); bar.position.y = 1.27; bar.count = 0; s.add(bar);
        if (i >= prima) this.anima(0.9, (x) => { s.position.y = -2 + 2 * x; }, { ease: molla });
        return { s, bar, gl, an, targa: tg, n: 0 };
      });
    }
    const n = l.length; const o = new THREE.Object3D();
    l.forEach((g, i) => {
      const p = this.ped[i]; let x = (i - (n - 1) / 2) * 1.62; let z = 1.6 - Math.abs(i - (n - 1) / 2) * 0.1; if (modo === 'sala') { x = (i - (n - 1) / 2) * 1.4 + 0.75; z = 1.5; }
      let vis = modo !== 'nessuno';
      if (Array.isArray(modo)) { const j = modo.indexOf(i); vis = j >= 0; x = j ? 3.3 : -3.3; z = 0.6; }
      p.s.visible = vis; p.s.position.x = x; p.s.position.z = z;
      // nuova partita: chi era fuori torna in gioco, col suo colore
      if (!g.fuori && p.spento) { p.spento = false; p.s.position.y = 0; p.gl.material.opacity = 0.5; p.an.material.color.set(TINTE[g.colore]); p.targa.material.color.set('#fff'); }
      if (g.fuori) { p.spento = true; p.s.position.y = -0.55; p.gl.material.opacity = 0.1; p.an.material.color.set('#333'); p.targa.material.color.set('#666'); }
      // un lingotto ogni 5.000 €, fino a venti
      const q = Math.min(20, Math.ceil(g.soldi / 5000));
      if (q !== p.n) { for (let b = 0; b < q; b++) { const st = Math.floor(b / 2); o.position.set(st % 2 ? (b % 2 - 0.5) * 0.5 : 0, 0.14 + st * 0.25, st % 2 ? 0 : (b % 2 - 0.5) * 0.5); o.rotation.y = st % 2 ? Math.PI / 2 : 0; o.updateMatrix(); p.bar.setMatrixAt(b, o.matrix); } p.bar.count = q; p.bar.instanceMatrix.needsUpdate = true; p.bar.computeBoundingSphere(); p.n = q; }
    });
  }
  evidenzia(i) { this.ped.forEach((p, k) => { if (!p.spento) p.gl.scale.setScalar(k === i ? 4.2 : 2.2); }); }

  // ---------- particelle: monete e scintille ----------
  _particelle() {
    const N = this.nMon = this.chiavetta ? 90 : 160; this.mon = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 14), this.m.oro, N); this.mon.frustumCulled = false; this.mon.count = 0; this.scene.add(this.mon); this.mp = [];
    const S = this.nSci = 120; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S * 3).fill(-99), 3)); this.sci = new THREE.Points(g, new THREE.PointsMaterial({ map: this.tAlone, size: 0.24, color: '#ffe9b0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.sci.frustumCulled = false; this.scene.add(this.sci); this.sp = []; this.ob = new THREE.Object3D();
  }
  monete(x, y, z, n = 40, forza = 1, pioggia = false) { for (let i = 0; i < n && this.mp.length < this.nMon; i++) this.mp.push({ p: new V3(x + (Math.random() - 0.5) * (pioggia ? 11 : 0.5), y + (pioggia ? Math.random() * 7 : 0), z + (Math.random() - 0.5) * (pioggia ? 5 : 0.4)), v: new V3((Math.random() - 0.5) * 5 * forza, (pioggia ? 0 : 3 + Math.random() * 5) * forza, (Math.random() * 3) * forza), r: Math.random() * 6, w: 4 + Math.random() * 9, vita: 2.2 + Math.random() * 2.2 }); }
  scintille(x, y, z, n = 40, col = '#ffe9b0', forza = 1) { this.sci.material.color.set(col); for (let i = 0; i < n; i++) { if (this.sp.length >= this.nSci) this.sp.shift(); const a = Math.random() * TAU; const b = Math.random() * 4.5 * forza; this.sp.push({ p: new V3(x, y, z), v: new V3(Math.cos(a) * b, Math.sin(a) * b + 1, (Math.random() - 0.2) * 3 * forza), vita: 0.5 + Math.random() * 0.7 }); } }
  _muoviParticelle(dt) {
    if (this.mp.length || this.mon.count) {
      this.mp = this.mp.filter((c) => (c.vita -= dt) > 0);
      this.mp.forEach((c, i) => { c.v.y -= 9 * dt; c.p.addScaledVector(c.v, dt); if (c.p.y < 0.05 && c.v.y < 0) { c.p.y = 0.05; c.v.y *= -0.42; c.v.x *= 0.7; c.v.z *= 0.7; } c.r += c.w * dt; this.ob.position.copy(c.p); this.ob.rotation.set(c.r, c.r * 0.7, 0); this.ob.scale.setScalar(Math.min(1, c.vita * 2)); this.ob.updateMatrix(); this.mon.setMatrixAt(i, this.ob.matrix); });
      this.mon.count = this.mp.length; this.mon.instanceMatrix.needsUpdate = true;
    }
    if (this.sp.length || this.vSci) { const a = this.sci.geometry.attributes.position; this.sp = this.sp.filter((c) => (c.vita -= dt) > 0); for (let i = 0; i < this.nSci; i++) { const c = this.sp[i]; if (c) { c.v.y -= 6 * dt; c.p.addScaledVector(c.v, dt); a.setXYZ(i, c.p.x, c.p.y, c.p.z); } else a.setXYZ(i, 0, -99, 0); } a.needsUpdate = true; this.vSci = this.sp.length; }
  }
  // ---------- fulmini: nastri spezzati ridisegnati venti volte al secondo ----------
  _fulmini() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(5 * 16 * 18), 3)); this.ful = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#b8f0ff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false })); this.ful.visible = false; this.ful.frustumCulled = false; this.scene.add(this.ful); this.fulT = 0; this.fulG = this.bagliore('#7fe3ff', 7, 0); }
  fulmine(x, y, z, dur = 1.5) { this.fulT = dur; this.fulD = new V3(x, y, z); this.fulP = 0; this.ful.visible = true; this.scossa = 0.55; this.fulG.position.set(x, y, z + 0.3); this.scintille(x, y, z + 0.3, 90, '#bff3ff', 1.7); }
  _muoviFulmini(dt) {
    if (this.fulT <= 0) return; this.fulT -= dt; this.fulP -= dt; this.fulG.material.opacity = Math.max(0, Math.min(1, this.fulT)) * (0.5 + Math.random() * 0.5);
    if (this.fulT <= 0) { this.ful.visible = false; return; }
    if (this.fulP > 0) return; this.fulP = 0.05; const a = this.ful.geometry.attributes.position; let n = 0; const D = this.fulD;
    for (let b = 0; b < 5; b++) { let p = new V3(D.x + (Math.random() - 0.5) * 6, 9.5, D.z - 0.5); const passo = new V3().subVectors(D, p).divideScalar(16); const sp = b ? 0.03 : 0.075; for (let k = 0; k < 16; k++) { const q = p.clone().add(passo); if (k < 15) { q.x += (Math.random() - 0.5) * 0.75; q.y += (Math.random() - 0.5) * 0.3; } const v = [p.x - sp, p.y, p.z, p.x + sp, p.y, p.z, q.x + sp, q.y, q.z, p.x - sp, p.y, p.z, q.x + sp, q.y, q.z, q.x - sp, q.y, q.z]; a.array.set(v, n); n += 18; p = q; } } a.needsUpdate = true;
  }

  // =====================================================================
  //  LE SCENOGRAFIE DEI GIOCHI
  // =====================================================================
  smonta() {
    this.set.traverse((o) => { o.geometry?.dispose(); if (o.isSprite) { o.material.dispose(); return; } if (o.userData.mio) { o.material.map?.dispose(); o.material.dispose(); } }); this.set.clear(); this.ogni = null; this.tipo = ''; this.x = null;
    this.anim = this.anim.filter((a) => !a.set);
  }
  animaSet(d, f, o) { const a = this.anima(d, f, o); a.set = true; return a; }
  monta(tipo, dati) { this.smonta(); this.tipo = tipo; this['_' + tipo]?.(dati); }
  faccia(t, w, h, x, y, z, g) { const o = this.mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: false }), x, y, z, g); o.userData.mio = true; return o; }
  // cassaforte con l'anta che si apre
  cassa(w, h, tex, x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); this.set.add(g); const k = `${w}x${h}`; this.gC = this.gC || {}; const G = this.gC[k] = this.gC[k] || { corpo: smussato(w, h, 0.9, 0.07), anta: smussato(w * 0.88, h * 0.86, 0.14, 0.04), pomo: new THREE.CylinderGeometry(0.1, 0.13, 0.14, 18) };
    this.mesh(G.corpo, this.m.oro, 0, 0, -0.45, g); const anta = new THREE.Group(); anta.position.set(-w * 0.44, 0, 0.06); g.add(anta); this.mesh(G.anta, this.m.acciaio, w * 0.44, 0, 0, anta); this.faccia(tex, w * 0.8, h * 0.76, w * 0.44, 0, 0.075, anta);
    const pomo = this.mesh(G.pomo, this.m.oro, w * 0.44, -h * 0.43, 0.1, anta); pomo.rotation.x = Math.PI / 2;
    const buio = this.mesh(new THREE.PlaneGeometry(w * 0.86, h * 0.84), new THREE.MeshBasicMaterial({ color: '#1a0e02', fog: false }), 0, 0, 0.012, g); buio.userData.mio = true;
    const luce = this.bagliore('#ffcf70', Math.max(w, h) * 2.3, 0, g); luce.userData.mio = false; luce.position.z = 0.5;
    return { g, anta, buio, luce, w, h };
  }
  apriCassa(c, col = '#ffe2a0', forza = 1) { c.buio.material.color.set(col); this.animaSet(0.9, (k) => { c.anta.rotation.y = -k * 2.0; c.luce.material.opacity = k * 0.75 * forza; }); }

  _mistero() {
    const c = this.cassa(2.5, 2.5, targa('', { w: 512, h: 512, grande: '?' }), 3.3, 3.3, -1.5); this.x = { c, led: [] };
    for (let i = 0; i < 3; i++) { const l = this.mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: '#3a2a12', fog: false }), -0.5 + i * 0.5, 1.55, 0, c.g); l.userData.mio = true; this.x.led.push(l); }
    c.g.rotation.y = -0.35; this.animaSet(0.8, (k) => { c.g.scale.setScalar(Math.max(0.01, k)); }, { ease: molla }); this.ogni = (dt, t) => { c.g.rotation.y = -0.35 + Math.sin(t * 0.8) * 0.16; c.g.position.y = 3.3 + Math.sin(t * 1.1) * 0.08; };
  }
  indizi(n) { this.x?.led?.forEach((l, i) => l.material.color.set(i < n ? '#ffd25a' : '#3a2a12')); }
  svelaMistero(bravi) { if (!this.x?.c) return; this.apriCassa(this.x.c); if (bravi) this.monete(3.3, 3.2, -0.8, 30, 0.8); }

  _porte({ porte }) {
    const col = [['#a8402c', '#5c1a10'], ['#1f6f94', '#0c3348'], ['#a87a1a', '#553a07'], ['#3c7f45', '#173c1d']];
    this.x = { c: porte.map((p, i) => this.cassa(2.05, 2.5, targa(p, { w: 440, h: 512, sfondo: col[i], max: 92 }), (i - 1.5) * 2.45, 2.15, -1.2 + Math.abs(i - 1.5) * 0.35)) };
    this.x.c.forEach((c, i) => { c.g.rotation.y = -(i - 1.5) * 0.13; this.animaSet(0.7, (k) => { c.g.position.y = -2 + 4.15 * k; }, { ease: molla, attesa: 0.08 * i }); });
  }
  chiudiPorte() { this.x?.c?.forEach((c) => { c.luce.material.opacity = 0; const a = c.anta.rotation.y; if (a) this.animaSet(0.4, (k) => { c.anta.rotation.y = a * (1 - k); }); }); }
  svelaPorta(ok, bravi) { const c = this.x?.c?.[ok]; if (!c) return; this.apriCassa(c); if (bravi) this.monete(c.g.position.x, 2.3, -0.5, 26, 0.7); }

  _piastre({ voci }) {
    const n = voci.length; const col = n > 8 ? 5 : 4; const righe = Math.ceil(n / col); this.x = { p: [] };
    voci.forEach((v, i) => {
      const r = Math.floor(i / col); const inR = Math.min(col, n - r * col); const g = new THREE.Group(); g.position.set((i % col - (inR - 1) / 2) * 2.12, 2.75 + ((righe - 1) / 2 - r) * 1.52, -0.6); this.set.add(g);
      this.gP = this.gP || smussato(1.98, 1.36, 0.22, 0.06); this.mesh(this.gP, this.m.oro, 0, 0, 0, g); const f = this.faccia(targa(v.t, { w: 480, h: 310, max: 86 }), 1.8, 1.18, 0, 0, 0.115, g); const gl = this.bagliore('#57d7ff', 3, 0, g); gl.position.z = 0.3;
      this.x.p.push({ g, f, gl, t: v.t, di: null, y: g.position.y }); this.animaSet(0.5, (k) => { g.rotation.x = (1 - k) * 1.6; g.scale.setScalar(Math.max(0.01, k)); }, { attesa: 0.06 * i }); if (v.di !== null) this.piastraPresa(i, '#8fe3b0', true);
    });
    this.ogni = (dt, t) => this.x.p.forEach((p, i) => { if (p.di === null) p.g.position.y = p.y + Math.sin(t * 1.2 + i * 0.8) * 0.045; });
  }
  piastraPresa(i, colore, subito = false) { const p = this.x?.p?.[i]; if (!p || p.di !== null) return; p.di = 1; const cambia = () => { p.f.material.map.dispose(); p.f.material.map = targa(p.t, { w: 480, h: 310, max: 86, sfondo: ['#f6d98a', '#c8963c'], bordo: colore, col: '#1d1204' }); }; if (subito) { cambia(); return; } let fatto = false; this.animaSet(0.7, (k, x) => { p.g.rotation.y = k * TAU; if (x > 0.35 && !fatto) { fatto = true; cambia(); } }); this.scintille(p.g.position.x, p.y, 0, 24); }
  piastraScossa(i) { const p = this.x?.p?.[i]; if (!p) return; p.di = 2; p.f.material.map.dispose(); p.f.material.map = targa(p.t, { w: 480, h: 310, max: 86, sfondo: ['#dffaff', '#57d7ff'], bordo: '#fff', col: '#00222e' }); this.fulmine(p.g.position.x, p.g.position.y, 0, 2.2); this.animaSet(2.2, (k, x) => { p.gl.material.opacity = (1 - x) * (0.6 + Math.random() * 0.4); p.g.position.x += (Math.random() - 0.5) * 0.06 * (1 - x); }); }

  _torri({ colori }) {
    this.x = { t: colori.map((c, i) => { const g = new THREE.Group(); g.position.set(i ? 5.35 : -5.35, 0, -0.6); this.set.add(g); this.mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.4, 8), this.m.oro, 0, 0.2, 0, g); this.mesh(new THREE.CylinderGeometry(0.3, 0.62, 0.4, 8), this.m.oro, 0, 5.1, 0, g); for (let k = 0; k < 4; k++) this.mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.6, 8), this.m.oro, Math.cos(k * TAU / 4 + 0.78) * 0.52, 2.65, Math.sin(k * TAU / 4 + 0.78) * 0.52, g);
      const l = this.mesh(new THREE.CylinderGeometry(0.36, 0.36, 1, 24), new THREE.MeshBasicMaterial({ color: TINTE[c], fog: false }), 0, 2.6, 0, g); l.userData.mio = true; const gl = this.bagliore(TINTE[c], 3, 0.5, g); return { l, gl, col: TINTE[c], q: 1 }; }) };
  }
  torri(q, tocca) { this.x?.t?.forEach((t, i) => { t.q += (q[i] - t.q) * 0.3; const h = Math.max(0.02, 4.4 * t.q); t.l.scale.y = h; t.l.position.y = 0.42 + h / 2; t.gl.position.y = 0.42 + h; t.l.material.color.set(q[i] < 0.25 ? '#ff3b2f' : t.col).multiplyScalar(i === tocca ? 1 : 0.35); t.gl.material.opacity = i === tocca ? 0.9 : 0.15; t.gl.scale.setScalar(i === tocca ? 4 : 2); }); }

  _cassette({ box }) {
    this.x = { c: box.map((b, i) => { const c = this.cassa(2.5, 1.5, b.aperta ? this._valore(b) : targa(b.cat, { w: 512, h: 300, grande: String(i + 1) }), (i % 3 - 1) * 2.75, i < 3 ? 3.75 : 2.0, -1.2); c.aperta = b.aperta; if (b.aperta) this._spenta(c, b.di); this.animaSet(0.6, (k) => { c.g.position.z = -7 + 5.8 * k; }, { attesa: 0.07 * i }); return c; }) };
  }
  _valore(b) { return targa(b.val === 'ladro' ? 'Grimaldello' : euro(b.val), { w: 512, h: 300, sfondo: b.val === 'ladro' ? ['#5c1a10', '#2a0805'] : ['#f6d98a', '#b98327'], col: b.val === 'ladro' ? '#ffd9c9' : '#1d1204', bordo: b.val === 'ladro' ? '#ff7a59' : '#5a3208', max: 130 }); }
  _spenta(c) { c.g.traverse((o) => { if (o.userData.mio && o.material.map) o.material.color.set('#55594f'); }); }
  apriCassetta(i, b) {
    const c = this.x?.c?.[i]; if (!c || c.aperta) return; c.aperta = true; const ladro = b.val === 'ladro'; this.apriCassa(c, ladro ? '#ff5a3c' : '#ffe2a0'); c.luce.material.color.set(ladro ? '#ff5a3c' : '#ffcf70');
    const t = this.faccia(this._valore(b), c.w * 0.82, c.h * 0.78, 0, 0, 0.05, c.g); this.animaSet(0.8, (k) => { t.scale.setScalar(Math.max(0.01, k * 1.12)); t.position.z = 0.05 + k * 0.5; }, { ease: molla, attesa: 0.35 });
    if (!ladro) this.monete(c.g.position.x, c.g.position.y, -0.4, 34, 0.8); else this.scintille(c.g.position.x, c.g.position.y, -0.2, 50, '#ff7a59');
  }

  _bomba({ colori }) {
    const g = new THREE.Group(); this.set.add(g); this.mesh(new THREE.SphereGeometry(0.85, 36, 24), this.m.nero, 0, 0, 0, g); const f = this.mesh(new THREE.TorusGeometry(0.86, 0.06, 8, 48), this.m.oro, 0, 0, 0, g); f.rotation.x = Math.PI / 2; this.mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.28, 18), this.m.oro, 0, 0.92, 0, g);
    const curva = new THREE.CatmullRomCurve3([[0, 1.0, 0], [0.1, 1.45, 0], [0.55, 1.7, 0.1], [0.95, 1.45, 0.15], [1.3, 1.65, 0]].map((p) => new V3(...p))); const tubo = this.mesh(new THREE.TubeGeometry(curva, 40, 0.055, 8), new THREE.MeshBasicMaterial({ color: '#e8d3a0', fog: false }), 0, 0, 0, g); tubo.userData.mio = true;
    const sc = this.bagliore('#ffb347', 1.8, 1, g); const cuore = this.bagliore('#ffffff', 0.6, 1, g); const al = this.bagliore('#ff3b2f', 5, 0, g); al.position.z = -0.9;
    this.x = { g, tubo, sc, cuore, al, curva, quota: 1, lato: 0, px: 0, seg: tubo.geometry.index.count }; this.colB = colori;
    this.ogni = (dt, t) => { const x = this.x; x.px += (x.lato - x.px) * Math.min(1, dt * 6); const d = Math.abs(x.lato - x.px); g.position.set(x.px * 3.3, 2.85 + d * 1.1 + Math.sin(t * 2) * 0.05, 0.6); const q = Math.max(0.02, x.quota); tubo.geometry.setDrawRange(0, Math.floor(x.seg / 48 / 1 * 48 * q / 3) * 3); const p = curva.getPoint(q); sc.position.copy(p); cuore.position.copy(p); sc.scale.setScalar(1.3 + Math.random() * 0.9); if (Math.random() < 0.5) this.scintille(g.position.x + p.x, g.position.y + p.y, 0.7, 2, '#ffcf70', 0.5); const pulsa = Math.max(0, Math.sin(t * (4 + (1 - q) * 14))); g.scale.setScalar(1 + pulsa * 0.06 * (1.3 - q)); al.material.opacity = pulsa * (1 - q) * 0.9; };
  }
  bomba(quota, lato) { if (this.x?.curva) { this.x.quota = quota; this.x.lato = lato; } }
  scoppio(lato) { const x = lato * 3.3; this.smonta(); this.scossa = 0.9; this.scintille(x, 2.6, 0.8, 120, '#ff9a4a', 2.3); const b = this.bagliore('#ffb060', 1, 1, this.set); b.position.set(x, 2.6, 1); this.animaSet(1.3, (k, t) => { b.scale.setScalar(1 + k * 15); b.material.opacity = 1 - t; }); }

  // pila di lingotti davanti alla porta: quanto vale il tesoro adesso
  _tesoro({ quota }) {
    const N = 40; const b = new THREE.InstancedMesh(this.gBar, this.m.oro, N * 2); this.set.add(b); this.x = { b, N, q: 0 }; this.posti = [];
    for (const lato of [-1, 1]) { let n = 0; for (let y = 0; y < 8 && n < N; y++) for (let k = 0; k < 8 - y && n < N; k++) { this.posti.push([lato * 4.1 + (k - (7 - y) / 2) * 0.42, 0.13 + y * 0.25, -3.6 + (n % 2) * 0.03, n]); n++; } }
    this.posti.sort((a, c) => a[3] - c[3]); this.lingotti(quota);
  }
  lingotti(q) { const x = this.x; if (!x?.b) return; const n = Math.max(1, Math.round(this.posti.length * q)); const o = this.ob; o.scale.setScalar(1); this.posti.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(0, Math.PI / 2, 0); o.updateMatrix(); x.b.setMatrixAt(i, o.matrix); }); const prima = x.b.count0 || 0; if (prima > n) { this.monete(-4.1, 1, -3, 20, 0.7); this.monete(4.1, 1, -3, 20, 0.7); } x.b.count = n; x.b.count0 = n; x.b.instanceMatrix.needsUpdate = true; x.b.computeBoundingSphere(); }
}

// Senza grafica 3D (TV molto vecchie) si gioca lo stesso: stessi comandi, che non fanno niente. La pagina disegna porte e piastre da sola.
export class PalcoFinto { constructor() { this.finto = true; for (const n of ['qualita', 'inquadra', 'umore', 'spia', 'apriPorta', 'chiudiPorta', 'giocatori', 'evidenzia', 'monete', 'scintille', 'fulmine', 'smonta', 'monta', 'indizi', 'svelaMistero', 'chiudiPorte', 'svelaPorta', 'piastraPresa', 'piastraScossa', 'torri', 'apriCassetta', 'bomba', 'scoppio', 'lingotti']) this[n] = () => {}; } }
