// Il mondo di Effetto Domino in 3D (three.js). Pensato per le chiavette TV: nessuna luce calcolata, plastica lucida "matcap"
// (una sola immagine, colorata di volta in volta), oggetti uguali disegnati insieme, risoluzione che si adatta da sola.
import * as THREE from '../../vendor/three.module.min.js';
import { COLORI, CHIARI } from './comune.js';

const V3 = THREE.Vector3; const TAU = Math.PI * 2; const caso = (a, b) => a + Math.random() * (b - a);
const frena = (t) => 1 - Math.pow(1 - t, 3); const dolce = (t) => t * t * (3 - 2 * t); const molla = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const rimbalza = (t) => { const n = 7.5625; const d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; };
const ARCO = ['#ff4f5e', '#ff9f1c', '#ffd60a', '#2ec27e', '#18b6c9', '#2b6bff', '#9b5de5'];
function tela(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// plastica bianca lucida: si colora col "color" del materiale
const plastica = () => tela(256, 256, (c, w) => {
  const g = c.createLinearGradient(0, 0, 0, w); [[0, '#ffffff'], [0.45, '#f1f1f4'], [0.75, '#c3c4d2'], [1, '#8d8fa8']].forEach(([p, k]) => g.addColorStop(p, k)); c.fillStyle = g; c.fillRect(0, 0, w, w);
  const l = c.createRadialGradient(w * 0.33, w * 0.22, 0, w * 0.33, w * 0.22, w * 0.2); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = l; c.fillRect(0, 0, w, w);
});
function tondo(w, h, d, r = 0.12, b = 0.05) { // lastra con gli angoli tondi e il bordo smussato
  const s = new THREE.Shape(); const x = w / 2 - b; const y = h / 2 - b; r = Math.min(r, x, y);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.01, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -(d - 2 * b) / 2); return g;
}
function scrivi(c, testo, x, y, w, h, { max = 120, col = '#1b1f4b', font = '"Titan One"', peso = 400 } = {}) {
  let px = max; let righe = [];
  for (; px > 14; px -= 3) {
    c.font = `${peso} ${px}px ${font}, sans-serif`; righe = ['']; let largo = false;
    for (const p of String(testo).split(' ')) { const u = righe[righe.length - 1]; const pr = u ? u + ' ' + p : p; if (c.measureText(pr).width > w && u) righe.push(p); else righe[righe.length - 1] = pr; if (c.measureText(p).width > w) largo = true; }
    if (!largo && righe.length * px * 1.12 <= h) break;
  }
  c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; righe.forEach((r, k) => c.fillText(r, x, y + (k - (righe.length - 1) / 2) * px * 1.12 + px * 0.04));
}
// faccia di una tessera: testo semplice, oppure caselle con le lettere (quelle vuote sono trattini)
const faccia = (testo, { w = 512, h = 256, sfondo = '#fffaf0', col = '#1b1f4b', max = 120, font, peso, testa = '', lettere = null, bordo = null } = {}) => tela(w, h, (c) => {
  c.fillStyle = sfondo; c.fillRect(0, 0, w, h); if (bordo) { c.strokeStyle = bordo; c.lineWidth = h * 0.06; c.strokeRect(0, 0, w, h); }
  if (testa) scrivi(c, testa, w / 2, h * 0.16, w * 0.9, h * 0.24, { max: h * 0.2, col: '#ff4f5e' });
  if (lettere) { const n = lettere.length; const p = Math.min((w * 0.94) / n, h * 0.86); lettere.forEach((l, i) => { const x = w / 2 + (i - (n - 1) / 2) * p; if (l) scrivi(c, l, x, h / 2, p * 1.1, h, { max: Math.min(p * 1.02, h * 0.74), col }); else { c.fillStyle = 'rgba(27,31,75,.28)'; c.fillRect(x - p * 0.36, h * 0.7, p * 0.72, h * 0.09); } }); } else scrivi(c, testo, w / 2, testa ? h * 0.6 : h / 2, w * 0.9, h * (testa ? 0.62 : 0.84), { max, col, font, peso });
});

const LIVELLI = [1080, 900, 720, 600, 480, 360];
const INQ = { sala: [[3.1, 3.6, 12.4], [2.9, 2.3, 0]], scena: [[0, 3.5, 11.2], [0, 3.1, 0]], intro: [[-5, 1.4, 9.5], [0.5, 2.6, -2]], alto: [[0, 9.5, 10], [0, 0.5, -1]], squadre: [[0, 2.8, 9.6], [0, 1.9, 0]], tessera: [[0, 2.6, 9.8], [0, 2.8, -1]], corsa: [[-7, 1.5, 6.2], [1, 1, -3]] };

export class Palco {
  constructor(canvas, { qualita = 'auto' } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false }); if (!r.capabilities.isWebGL2) throw new Error('serve WebGL 2');
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog('#ffe9c9', 20, 46); r.setClearColor('#8fdcff'); this.cam = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 90);
    this.pos = new V3(0, 6, 17); this.mira = new V3(0, 3, 0); this.inq = 'sala'; this.scossa = 0; this.t = 0; this.anim = []; this.tP = plastica(); this.mats = {}; this.bpm = 0;
    this.chiavetta = /\bAFT|Silk|Fire ?TV|SMART-TV|Tizen|Web0S|CrKey|BRAVIA|Android.*TV/i.test(navigator.userAgent); this.qualita(qualita);
    this.ob = new THREE.Object3D(); this.cl = new THREE.Color(); this._mondo(); this._fila(); this._mascotte(); this._coriandoli(); this.set = new THREE.Group(); this.scene.add(this.set); this.tipo = '';
    addEventListener('resize', () => this._misura()); canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); this._misura(); this.prima = performance.now(); this.tempi = []; this.giro = 0;
    const gira = (ora) => { requestAnimationFrame(gira); this._fotogramma(ora); }; requestAnimationFrame(gira);
  }
  qualita(q) { this.q = q; let l = this.chiavetta ? 2 : 0; if (q === 'auto') { const s = Number(localStorage.getItem('domino-livello')); if (s > 0 && s < LIVELLI.length) l = s; } else l = q === 'alta' ? 0 : 4; this.liv = l; this.meta = this.chiavetta; this.tempi = []; if (this.pronto) this._misura(); }
  _misura() { this.pronto = true; const w = innerWidth; const h = innerHeight; this.r.setPixelRatio(Math.min(h * Math.min(2, devicePixelRatio || 1), LIVELLI[this.liv]) / h); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 1.5 ? 54 : 44; this.cam.updateProjectionMatrix(); }
  _fotogramma(ora) {
    if (document.hidden) { this.prima = ora; return; } this.giro++; if (this.meta && this.giro % 2) return; // meglio 30 regolari che 60 a singhiozzo
    const ms = ora - this.prima; this.prima = ora; if (ms < 400) this.tempi.push(ms);
    if (this.tempi.length >= 60) { const m = this.tempi.sort((a, b) => a - b)[36]; this.tempi = []; if (!this.meta && m > 21) this.meta = true; else if (this.q === 'auto' && m > (this.meta ? 39 : 21) && this.liv < LIVELLI.length - 1) { this.liv++; this._misura(); try { localStorage.setItem('domino-livello', String(this.liv)); } catch { /* ignora */ } } }
    this.aggiorna(Math.min(0.08, ms / 1000)); this.r.render(this.scene, this.cam);
  }
  aggiorna(dt) {
    this.t += dt; const t = this.t;
    for (const a of [...this.anim]) { if (a.attesa > 0) { a.attesa -= dt; continue; } a.x = Math.min(1, a.x + dt / a.dur); a.f(a.ease(a.x), a.x); if (a.x >= 1) { const i = this.anim.indexOf(a); if (i >= 0) this.anim.splice(i, 1); a.poi?.(); } }
    const [p, m] = INQ[this.inq]; const k = 1 - Math.exp(-dt * 2); this.pos.lerp(new V3(...p), k); this.mira.lerp(new V3(...m), k); this.scossa *= Math.exp(-dt * 5); const s = this.scossa;
    this.cam.position.set(this.pos.x + Math.sin(t * 0.23) * 0.35 + caso(-s, s), this.pos.y + Math.sin(t * 0.18) * 0.15 + caso(-s, s), this.pos.z); this.cam.lookAt(this.mira);
    this.nuvole.children.forEach((n, i) => { n.position.x += dt * (0.12 + i * 0.03); if (n.position.x > 24) n.position.x = -24; }); this.raggi.rotation.z = t * 0.05;
    this.ogni?.(dt, t); this._muoviFila(dt); this._muoviMascotte(dt, t); this._muoviCoriandoli(dt);
  }
  anima(dur, f, { ease = frena, attesa = 0, poi, set = false } = {}) { const a = { dur, f, ease, attesa, poi, x: 0, set }; this.anim.push(a); if (!attesa) f(0, 0); return a; }
  inquadra(n) { this.inq = n; }
  mat(col) { return this.mats[col] || (this.mats[col] = new THREE.MeshMatcapMaterial({ matcap: this.tP, color: col })); }
  mesh(g, m, x = 0, y = 0, z = 0, dove = this.scene) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); dove.add(o); return o; }

  // ---------- il mondo ----------
  _mondo() {
    const cielo = tela(8, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); [[0, '#2fa8ff'], [0.42, '#8fdcff'], [0.56, '#fff0d0'], [1, '#ffe0b0']].forEach(([p, k]) => g.addColorStop(p, k)); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    this.mesh(new THREE.SphereGeometry(60, 24, 16), new THREE.MeshBasicMaterial({ map: cielo, side: THREE.BackSide, fog: false }));
    // sole con i raggi che girano piano
    const sole = new THREE.Group(); sole.position.set(-9, 11.5, -26); this.scene.add(sole); this.mesh(new THREE.CircleGeometry(3, 40), new THREE.MeshBasicMaterial({ color: '#ffd60a', fog: false }), 0, 0, 0.1, sole); this.raggi = new THREE.Group(); sole.add(this.raggi);
    const gr = new THREE.PlaneGeometry(0.55, 1.7); const mr = new THREE.MeshBasicMaterial({ color: '#ffb400', fog: false }); for (let i = 0; i < 14; i++) { const r = this.mesh(gr, mr, Math.cos(i * TAU / 14) * 4.3, Math.sin(i * TAU / 14) * 4.3, 0, this.raggi); r.rotation.z = i * TAU / 14 - Math.PI / 2; }
    const suolo = tela(1024, 1024, (c, w) => { c.fillStyle = '#ffcf4a'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); [['#ffc02e', 0.5], ['#ffd86b', 0.4], ['#ffc02e', 0.3], ['#fff0c2', 0.2], ['#ff8a5c', 0.1], ['#fff0c2', 0.06]].forEach(([k, r]) => { c.beginPath(); c.arc(0, 0, w * r, 0, TAU); c.fillStyle = k; c.fill(); }); });
    const s = this.mesh(new THREE.CircleGeometry(15, 64), new THREE.MeshBasicMaterial({ map: suolo }), 0, 0, 0); s.rotation.x = -Math.PI / 2; const prato = this.mesh(new THREE.CircleGeometry(60, 40), new THREE.MeshBasicMaterial({ color: '#7fd08a' }), 0, -0.03, 0); prato.rotation.x = -Math.PI / 2;
    const gs = new THREE.SphereGeometry(1, 28, 18); [[-17, -19, 9, 5, '#5cc27a'], [-5, -24, 12, 6, '#7ad694'], [9, -22, 11, 7.5, '#4db870'], [21, -18, 9, 5, '#8be0a0'], [-25, -14, 8, 3.6, '#8be0a0']].forEach(([x, z, r, h, k]) => { this.mesh(gs, this.mat(k), x, -0.4, z).scale.set(r, h, r * 0.6); });
    // alberelli: un cono e un tronco
    const gt = new THREE.CylinderGeometry(0.14, 0.18, 0.9, 8); const gc = new THREE.SphereGeometry(0.85, 16, 12); [[-11, -9, 1], [-12.6, -7, 0.8], [11, -9, 1.1], [12.8, -6.6, 0.8], [7, -12, 1], [-6, -12.5, 1.1]].forEach(([x, z, k], i) => { this.mesh(gt, this.mat('#a8683c'), x, 0.45 * k, z).scale.setScalar(k); this.mesh(gc, this.mat(['#2ec27e', '#ff8fb1', '#48cf90'][i % 3]), x, 1.55 * k, z).scale.setScalar(k); });
    this.nuvole = new THREE.Group(); this.scene.add(this.nuvole); const mn = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }); for (let i = 0; i < 5; i++) { const n = new THREE.Group(); n.position.set(-20 + i * 9.5, 9 + (i % 3) * 2, -24); [[0, 0, 1.3], [1.4, -0.2, 1], [-1.4, -0.25, 0.9], [0.5, 0.6, 0.9]].forEach(([x, y, r]) => { const o = this.mesh(gs, mn, x, y, 0, n); o.scale.set(r, r * 0.75, r * 0.5); }); this.nuvole.add(n); }
    this.tOmbra = tela(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(120,60,0,.42)'); g.addColorStop(1, 'rgba(120,60,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  }

  // ---------- la fila di tessere ----------
  _fila() {
    const pt = [[-9.5, 2.6], [-8.8, -1.5], [-5.5, -4.2], [-1.2, -3.2], [2, -5.2], [6, -4.4], [8.8, -1.2], [9.2, 2.6], [6.2, 4.4], [2.6, 3.5], [0, 4.2]].map(([x, z]) => new V3(x, 0, z)); const cu = new THREE.CatmullRomCurve3(pt); const n = this.nF = Math.round(cu.getLength() / 0.36); const P = cu.getSpacedPoints(n - 1);
    this.fi = new THREE.InstancedMesh(tondo(0.42, 0.86, 0.15, 0.06, 0.03), new THREE.MeshMatcapMaterial({ matcap: this.tP }), n); this.fi.frustumCulled = false; this.scene.add(this.fi);
    this.fd = P.map((p, i) => { const q = P[Math.min(n - 1, i + 1)]; const o = P[Math.max(0, i - 1)]; this.fi.setColorAt(i, this.cl.set(ARCO[Math.floor(i / 5) % ARCO.length])); return { p, a: Math.atan2(q.x - o.x, q.z - o.z), ang: 0, t: -1, su: -1 }; }); this.caduti = 0; this.viva = true;
  }
  spingi(n = 8) { if (this.caduti >= this.nF) this.rialza(); let k = 0; for (let i = this.caduti; i < Math.min(this.nF, this.caduti + n); i++) { this.fd[i].t = -k * 0.045 - 0.001; this.fd[i].su = -1; this.fd[i].via = true; k++; } this.caduti = Math.min(this.nF, this.caduti + n); this.viva = true; }
  rialza() { this.fd.forEach((d, i) => { if (d.via) { d.via = false; d.su = -i * 0.012 - 0.001; } }); this.caduti = 0; this.viva = true; }
  _muoviFila(dt) {
    if (!this.viva) return; let ancora = false; const o = this.ob; o.scale.setScalar(1);
    this.fd.forEach((d, i) => {
      if (d.via && d.ang < 1) { d.t += dt; if (d.t > 0) d.ang = Math.min(1, (d.t / 0.34) ** 2); ancora = true; } else if (!d.via && d.ang > 0) { d.su += dt; if (d.su > 0) d.ang = Math.max(0, 1 - d.su / 0.4); ancora = true; }
      // cade girando sul bordo in basso e si ferma appoggiata alla successiva
      const a = d.ang * (i === this.nF - 1 ? 1.5 : 1.12); o.position.set(d.p.x, 0, d.p.z); o.rotation.set(0, d.a, 0); o.translateZ(0.075); o.rotateX(a); o.translateZ(-0.075); o.translateY(0.43); o.updateMatrix(); this.fi.setMatrixAt(i, o.matrix);
    }); this.fi.instanceMatrix.needsUpdate = true; this.viva = ancora;
  }

  // ---------- le mascotte: una tessera con gli occhi per ogni giocatore ----------
  _mascotte() {
    const N = 12; const im = (g, m, n) => { const x = new THREE.InstancedMesh(g, m, n); x.frustumCulled = false; x.count = 0; this.scene.add(x); return x; }; const mm = (c) => new THREE.MeshMatcapMaterial({ matcap: this.tP, color: c });
    this.mc = im(tondo(0.72, 1.12, 0.36, 0.2, 0.08), mm('#fff'), N); this.mo = im(new THREE.SphereGeometry(0.135, 14, 10), mm('#fff'), N * 2); this.mpu = im(new THREE.SphereGeometry(0.066, 10, 8), new THREE.MeshBasicMaterial({ color: '#14163a' }), N * 2); this.mpi = im(new THREE.SphereGeometry(0.1, 10, 8), mm('#fff'), N * 2);
    this.ms = im(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: this.tOmbra, transparent: true, depthWrite: false }), N); this.gio = []; this.nomi = new THREE.Group(); this.scene.add(this.nomi);
  }
  giocatori(l, modo = 'lati') {
    const k = l.map((p) => p.nome + p.q).join('|'); this.modo = modo;
    if (k !== this.kG) { const pr = Object.fromEntries(this.gio.map((g) => [g.nome, g])); this.kG = k; this.gio = l.map((p) => ({ ...(pr[p.nome] || { x: p.q ? 12 : -12, z: 3, salto: 0, fase: Math.random() * 6, blink: caso(1, 4) }), nome: p.nome, q: p.q })); this.nomi.children.forEach((s) => { s.material.map.dispose(); s.material.dispose(); }); this.nomi.clear(); this.gio.forEach((g) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tela(256, 72, (c, w, h) => { c.fillStyle = '#fff'; c.beginPath(); c.roundRect ? c.roundRect(2, 6, w - 4, h - 12, 28) : c.rect(2, 6, w - 4, h - 12); c.fill(); scrivi(c, g.nome, w / 2, h / 2, w - 30, h - 14, { max: 44, col: COLORI[g.q] }); }), fog: false, depthTest: false })); s.scale.set(1.35, 0.38, 1); this.nomi.add(s); g.s = s; }); this.gio.forEach((g, i) => this.mc.setColorAt(i, this.cl.set(COLORI[g.q]))); if (this.mc.instanceColor) this.mc.instanceColor.needsUpdate = true; }
    for (const q of [0, 1]) { const m = this.gio.filter((g) => g.q === q); m.forEach((g, i) => { const v = q ? 1 : -1; if (modo === 'sala') { g.tx = (q ? 1.9 : -2.9) + (i % 3) * 1.3; g.tz = 1.7 - Math.floor(i / 3) * 1.9; g.ty = 0; } else if (modo === 'tutti') { g.tx = v * (1.3 + (i % 3) * 1.25); g.tz = 2.2 - Math.floor(i / 3) * 1.3; } else { g.tx = v * (5.25 + (i % 2) * 1.12); g.tz = 1.5 - Math.floor(i / 2) * 1.25; } }); }
  }
  saltella(q, volte = 3) { this.gio.forEach((g) => { if (g.q === q || q === null) g.salto = volte; }); }
  salta(i, n = 2) { if (this.gio[i]) this.gio[i].salto = n; }
  triste(q) { this.gio.forEach((g) => { if (g.q === q) g.giu = 1.2; }); }
  _muoviMascotte(dt, t) {
    const o = this.ob; const n = this.gio.length; for (const m of [this.mc, this.ms]) m.count = n; for (const m of [this.mo, this.mpu, this.mpi]) m.count = n * 2; const k = Math.min(1, dt * 3.5); this.nomi.visible = this.modo !== 'nessuno';
    this.gio.forEach((g, i) => {
      const dx = (g.tx ?? 0) - g.x; g.x += dx * k; g.z += ((g.tz ?? 0) - g.z) * k; const corre = Math.abs(dx) > 0.15; if (corre) g.salto = Math.max(g.salto, 0.2);
      g.fase += dt * (corre ? 13 : 9); let y = 0; let sq = 1 + Math.sin(t * 2.4 + i) * 0.025; if (g.salto > 0) { g.salto -= dt * 1.4; y = Math.abs(Math.sin(g.fase)) * 0.62; sq = 0.9 + Math.min(0.2, y * 0.4); } if (g.giu > 0) { g.giu -= dt; sq = 0.72; }
      g.blink -= dt; const occ = g.blink < 0 ? 0.1 : 1; if (g.blink < -0.12) g.blink = caso(1.5, 5); const gira = (g.q ? -1 : 1) * (this.modo === 'lati' ? 0.42 : 0.1) + Math.sin(t * 1.1 + i * 2) * 0.1; const incl = Math.sin(g.fase * 0.5) * (g.salto > 0 ? 0.13 : 0.02);
      const metti = (m, j, x, yy, z, sx = 1, sy = 1, sz = 1) => { o.position.set(g.x, y, g.z); o.rotation.set(0, gira, incl); o.translateX(x); o.translateY(yy * sq); o.translateZ(z); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(j, o.matrix); };
      metti(this.mc, i, 0, 0.58, 0, 1 / Math.sqrt(sq), sq, 1); for (const s of [0, 1]) { const x = s ? 0.16 : -0.16; metti(this.mo, i * 2 + s, x, 0.82, 0.17, 1, occ, 0.7); metti(this.mpu, i * 2 + s, x + Math.sin(t * 0.7 + i) * 0.03, 0.82, 0.255, 1, occ, 0.6); metti(this.mpi, i * 2 + s, x, 0.33, 0.17, 1, 1, 0.3); }
      o.position.set(g.x, 0.03, g.z); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(1 - y * 0.5); o.updateMatrix(); this.ms.setMatrixAt(i, o.matrix); g.s.position.set(g.x, 1.55 + y * 0.8, g.z + 0.1);
    }); for (const m of [this.mc, this.mo, this.mpu, this.mpi, this.ms]) m.instanceMatrix.needsUpdate = true;
  }

  // ---------- coriandoli ----------
  _coriandoli() { const N = this.nC = this.chiavetta ? 130 : 240; this.co = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.11), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), N); this.co.frustumCulled = false; this.co.count = 0; for (let i = 0; i < N; i++) this.co.setColorAt(i, this.cl.set(ARCO[i % ARCO.length])); this.scene.add(this.co); this.cp = []; }
  coriandoli(x, y, z, n = 50, pioggia = false) { for (let i = 0; i < n && this.cp.length < this.nC; i++) this.cp.push({ p: new V3(x + (pioggia ? caso(-8, 8) : 0), y + (pioggia ? caso(0, 5) : 0), z + (pioggia ? caso(-4, 4) : 0)), v: pioggia ? new V3(caso(-0.5, 0.5), caso(-1, 0), 0) : new V3(caso(-4.5, 4.5), caso(2, 8.5), caso(-1, 4)), r: caso(0, 6), w: caso(4, 11), vita: caso(2.4, 4.6) }); }
  _muoviCoriandoli(dt) { if (!this.cp.length && !this.co.count) return; const o = this.ob; this.cp = this.cp.filter((c) => (c.vita -= dt) > 0); this.cp.forEach((c, i) => { c.v.y -= 7 * dt; c.v.multiplyScalar(1 - 1.9 * dt); c.p.addScaledVector(c.v, dt); c.r += c.w * dt; if (c.p.y < 0.05) { c.p.y = 0.05; c.w = 0; } o.position.copy(c.p); o.rotation.set(c.r, c.r * 0.6, c.r * 0.3); o.scale.setScalar(Math.min(1, c.vita)); o.updateMatrix(); this.co.setMatrixAt(i, o.matrix); }); this.co.count = this.cp.length; this.co.instanceMatrix.needsUpdate = true; }

  // =====================================================================
  //  LE SCENOGRAFIE DEI GIOCHI
  // =====================================================================
  smonta() { this.set.traverse((o) => { if (o.userData.mio) { o.material.map?.dispose(); o.material.dispose(); } }); this.set.clear(); this.anim = this.anim.filter((a) => !a.set); this.ogni = null; this.tipo = ''; this.x = null; }
  monta(tipo, d) { this.smonta(); this.tipo = tipo; this['_' + tipo](d); }
  geo(k, f) { this.gg = this.gg || {}; return this.gg[k] || (this.gg[k] = f()); }
  // una tessera gigante: lastra colorata con la faccia davanti
  lastra(w, h, tex, x, y, z, col = '#ffffff') {
    const g = new THREE.Group(); g.position.set(x, y, z); this.set.add(g); const corpo = this.mesh(this.geo(`l${w}x${h}`, () => tondo(w, h, 0.34, Math.min(0.22, h * 0.25), 0.06)), this.mat(col), 0, 0, 0, g); const f = this.mesh(this.geo(`f${w}x${h}`, () => new THREE.PlaneGeometry(w - 0.24, h - 0.2)), new THREE.MeshBasicMaterial({ map: tex, fog: false }), 0, 0, 0.176, g); f.userData.mio = true; return { g, corpo, f, w, h };
  }
  gira(l, tex, col, { attesa = 0, poi } = {}) { let fatto = false; this.anima(0.65, (k, x) => { l.g.rotation.x = k * TAU; if (x > 0.3 && !fatto) { fatto = true; l.f.material.map.dispose(); l.f.material.map = tex; if (col) l.corpo.material = this.mat(col); } }, { set: true, attesa, ease: dolce, poi: () => { l.g.rotation.x = 0; poi?.(); } }); }

  _cubi({ n }) {
    const p = Math.min(1.08, 9.4 / n); const g = this.geo('cubo', () => tondo(1, 1, 1, 0.16, 0.07)); this.x = { p, c: [], n };
    for (let i = 0; i < n; i++) { const b = this.mesh(this.geo('base', () => tondo(1, 0.16, 1, 0.07, 0.03)), this.mat('#ffffff'), (i - (n - 1) / 2) * p, 2.35, 0, this.set); b.scale.set(p * 0.93, 1, p * 0.93); this.x.c.push({ g, l: '' }); }
  }
  lettere(l, q = null) {
    const x = this.x; if (!x?.c) return; l.forEach((c, i) => {
      const s = x.c[i]; if (!c || s.l) return; s.l = c; const col = q === null ? ARCO[i % ARCO.length] : COLORI[q]; const o = new THREE.Group(); o.position.set((i - (x.n - 1) / 2) * x.p, 9, 0); this.set.add(o); o.scale.setScalar(x.p * 0.92); s.o = o; s.corpo = this.mesh(s.g, this.mat(col), 0, 0, 0, o);
      const f = this.mesh(this.geo('fc', () => new THREE.PlaneGeometry(0.78, 0.78)), new THREE.MeshBasicMaterial({ map: faccia(c, { w: 128, h: 128, max: 112 }), fog: false }), 0, 0, 0.505, o); f.userData.mio = true; const y = 2.43 + x.p * 0.46; const r = caso(-1.5, 1.5); this.anima(0.95, (k, t) => { o.position.y = 9 + (y - 9) * k; o.rotation.z = r * (1 - Math.min(1, t * 2.2)); }, { ease: rimbalza, set: true });
    });
  }
  festaCubi(q) { this.x?.c?.forEach((s, i) => { if (!s.o) return; if (q !== null) s.corpo.material = this.mat(COLORI[q]); const y = 2.43 + this.x.p * 0.46; this.anima(0.5, (k, t) => { s.o.position.y = y + Math.sin(t * Math.PI) * 0.8; }, { set: true, attesa: 0.95 + i * 0.05 }); }); }

  _catena({ parole, di, su, giu }) { this.x = { t: parole.map((p, i) => { const l = this.lastra(5.6, 0.68, this._anello(p, di[i], i <= su || i >= giu), 0, 5.5 - i * 0.76, 0, this._colA(di[i], i)); this.anima(0.5, (k) => { l.g.scale.x = Math.max(0.01, k); }, { set: true, attesa: i * 0.06, ease: molla }); return { l, k: p.join('.') + di[i] }; }) }; this.ogni = (dt, t) => this.x.t.forEach((s, i) => { s.l.g.position.z = i === this.x.pos ? 0.45 + Math.sin(t * 5) * 0.06 : 0; }); }
  _colA(d, i) { return d === 0 || d === 1 ? COLORI[d] : d === 2 ? '#a7a9bd' : i === 0 || i === 6 ? '#ffb400' : '#ffffff'; }
  _anello(p, d, piena) { return faccia('', { w: 768, h: 72, lettere: p.length ? p : ['', '', ''], sfondo: d === 0 || d === 1 ? CHIARI[d] : piena ? '#fff0c2' : '#ffffff' }); }
  catena(parole, di, su, giu, pos) { if (!this.x?.t) return; this.x.pos = pos; parole.forEach((p, i) => { const s = this.x.t[i]; const k = p.join('.') + di[i]; if (s.k === k) return; s.k = k; this.gira(s.l, this._anello(p, di[i], i <= su || i >= giu), this._colA(di[i], i)); }); }

  _quattro() { const t = ['QUANDO', 'DOVE', 'COME', 'PERCHÉ']; this.x = { q: t.map((n, i) => { const l = this.lastra(4.1, 1.72, faccia(n, { w: 640, h: 256, max: 110, sfondo: ['#ffe1e0', '#dfe8ff', '#d9f6e6', '#fff0c2'][i] }), (i % 2 ? 1 : -1) * 2.15, i < 2 ? 4.55 : 2.65, 0, ['#ff4f5e', '#2b6bff', '#2ec27e', '#ffb400'][i]); this.anima(0.6, (k) => { l.g.position.y = (i < 2 ? 4.55 : 2.65) + 6 * (1 - k); }, { set: true, attesa: i * 0.08, ease: molla }); return { l, n, v: false }; }) }; }
  indizi(ind) { this.x?.q?.forEach((s, i) => { if (!ind[i] || s.v) return; s.v = true; this.gira(s.l, faccia(ind[i], { w: 640, h: 256, max: 66, testa: s.n, font: 'Lexend', peso: 700 }), null, { attesa: 0.5 }); }); }

  _banda() {
    const nomi = ['CONTRABBASSO', 'TAMBURI', 'UKULELE', 'MARIMBA', 'FANFARA']; this.x = { b: nomi.map((n, i) => {
      const g = new THREE.Group(); g.position.set((i - 2) * 1.95, 0, -0.6 + Math.abs(i - 2) * 0.35); g.rotation.y = -(i - 2) * 0.1; this.set.add(g); const corpo = this.mesh(this.geo('cassa', () => tondo(1.7, 2.5, 1, 0.24, 0.08)), this.mat('#c9cad8'), 0, 1.75, 0, g); const giro = this.geo('cerchio', () => new THREE.TorusGeometry(0.56, 0.1, 12, 36)); this.mesh(giro, this.mat('#ffffff'), 0, 1.5, 0.5, g); const cono = this.mesh(this.geo('cono', () => { const c = new THREE.SphereGeometry(0.5, 24, 12); c.scale(1, 1, 0.45); return c; }), this.mat('#1b1f4b'), 0, 1.5, 0.46, g); const pic = this.mesh(this.geo('pic', () => { const c = new THREE.SphereGeometry(0.24, 18, 10); c.scale(1, 1, 0.5); return c; }), this.mat('#1b1f4b'), 0, 2.45, 0.48, g);
      const f = this.mesh(this.geo('tn', () => new THREE.PlaneGeometry(1.5, 0.3)), new THREE.MeshBasicMaterial({ map: faccia(n, { w: 384, h: 76, max: 48 }), fog: false }), 0, 0.72, 0.52, g); f.userData.mio = true; return { g, corpo, cono, pic, su: false };
    }) }; this.ogni = (dt, t) => { const b = this.bpm ? (t * this.bpm / 60) % 1 : 1; const c = Math.pow(1 - b, 3); this.x.b.forEach((s, i) => { const v = s.su && this.bpm ? c : 0; s.cono.scale.setScalar(1 + v * 0.16); s.pic.scale.setScalar(1 + v * 0.25); s.g.position.y = s.su && this.bpm ? Math.abs(Math.sin((t * this.bpm / 120 + i * 0.5) * Math.PI)) * 0.1 : 0; }); };
  }
  banda(n) { this.x?.b?.forEach((s, i) => { if (i < n && !s.su) { s.su = true; s.corpo.material = this.mat(ARCO[[0, 1, 3, 4, 6][i]]); this.anima(0.6, (k) => { s.g.scale.setScalar(0.6 + 0.4 * k); }, { ease: molla, set: true }); this.coriandoli(s.g.position.x, 3, 0.4, 10); } else if (i >= n && s.su) { s.su = false; s.corpo.material = this.mat('#c9cad8'); } }); }

  _torri({ punti }) { this.x = { p: [0, 0], s: [[], []] }; for (const q of [0, 1]) this.mesh(this.geo('ped', () => new THREE.CylinderGeometry(1.35, 1.5, 0.3, 32)), this.mat(COLORI[q]), (q ? 1 : -1) * 2.9, 0.15, -0.5, this.set); for (const q of [0, 1]) for (let i = 0; i < punti[q]; i++) this.torre(q, i + 1, '', true); }
  // ogni parola indovinata è una tessera in più sulla torre della squadra
  torre(q, n, parola = '', subito = false) {
    const x = this.x; if (!x?.s) return; const s = x.s[q];
    while (s.length > n) { const l = s.pop(); const v = q ? 1 : -1; this.anima(0.8, (k) => { l.g.position.x += v * 0.08; l.g.position.y -= k * 0.16; l.g.rotation.z -= v * 0.1; }, { set: true, poi: () => this.set.remove(l.g) }); }
    while (s.length < n) { const i = s.length; const h = 0.36; const l = this.lastra(2.3, h, faccia(parola || ' ', { w: 384, h: 48, max: 40, sfondo: CHIARI[q] }), (q ? 1 : -1) * 2.9 + caso(-0.07, 0.07), 0, -0.5, COLORI[q]); const y = 0.3 + h / 2 + i * (h + 0.01); l.g.rotation.y = caso(-0.07, 0.07); if (subito) l.g.position.y = y; else this.anima(0.6, (k) => { l.g.position.y = 9 + (y - 9) * k; }, { ease: rimbalza, set: true }); s.push(l); }
  }

  _trio({ a, b, c }) { const X = [-3.55, 0, 3.55]; this.x = { tr: [a, null, c].map((t, i) => { const l = this.lastra(3.3, 1.7, i === 1 ? faccia('', { w: 512, h: 256, lettere: b }) : faccia(t || '?', { w: 512, h: 256, max: 104, sfondo: '#fff0c2' }), X[i], 3.9, i === 1 ? 0.5 : 0, i === 1 ? '#ffffff' : t ? '#ffb400' : '#c9cad8'); l.g.rotation.y = -(i - 1) * 0.22; this.anima(0.6, (k) => { l.g.position.y = 3.9 + 6 * (1 - k); }, { set: true, attesa: [0, 0.3, 0.12][i], ease: molla }); return l; }) }; this.ogni = (dt, t) => { const l = this.x.tr[1].g; l.position.z = 0.5 + Math.sin(t * 2.4) * 0.07; }; }
  trioCentro(lettere, col) { const l = this.x?.tr?.[1]; if (l) this.gira(l, faccia('', { w: 512, h: 256, lettere }), col); }
  trioTerzo(t) { const l = this.x?.tr?.[2]; if (l) this.gira(l, faccia(t, { w: 512, h: 256, max: 104, sfondo: '#fff0c2' }), '#ffb400'); }

  // l'ultima tessera: un monolite in piedi in mezzo alla scena
  _monolite({ testo = '?' } = {}) { const l = this.lastra(3.1, 5, faccia(testo, { w: 384, h: 640, max: 330, col: '#ff4f5e' }), 0, 2.55, -0.6, '#ffffff'); const g = new THREE.Group(); g.position.set(0, 0, -0.6); this.set.add(g); g.add(l.g); l.g.position.set(0, 2.55, 0); this.x = { mo: g, l }; }
  cadeMonolite(subito = false) { const g = this.x?.mo; if (!g) return; this.anima(subito ? 0.01 : 0.9, (k) => { g.rotation.x = -k * 1.5; }, { ease: (t) => t * t * t, set: true, poi: () => { if (!subito) { this.scossa = 0.35; this.coriandoli(0, 0.6, 0, 120); } } }); }
}

// Senza grafica 3D si gioca lo stesso: la pagina disegna da sola quello che serve.
export class PalcoFinto { constructor() { this.finto = true; for (const n of ['qualita', 'inquadra', 'spingi', 'rialza', 'giocatori', 'saltella', 'salta', 'triste', 'coriandoli', 'smonta', 'monta', 'lettere', 'festaCubi', 'catena', 'indizi', 'banda', 'torre', 'trioCentro', 'trioTerzo', 'cadeMonolite']) this[n] = () => {}; } }
