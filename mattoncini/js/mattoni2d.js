// Disegno "di riserva" dei modelli, senza grafica 3D: per le TV il cui browser non ha WebGL 2.
// Stessi comandi del Palco di mattoni3d.js (vista, togli, svuota), ma disegna i cubetti a mano
// su un canvas normale, dal più lontano al più vicino.
import { COLORI } from './modelli.js';

function scurisci(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

// le quattro facce laterali: direzione (x, z) e i due spigoli di base
const LATI = [
  { nx: 1, nz: 0, a: [0.5, -0.5], b: [0.5, 0.5] },
  { nx: -1, nz: 0, a: [-0.5, 0.5], b: [-0.5, -0.5] },
  { nx: 0, nz: 1, a: [0.5, 0.5], b: [-0.5, 0.5] },
  { nx: 0, nz: -1, a: [-0.5, -0.5], b: [0.5, -0.5] },
];

export class Palco2D {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    if (!this.g) throw new Error('canvas non disponibile');
    this.views = new Set();
    this.last = performance.now();
    const loop = (t) => {
      // 30 immagini al secondo bastano, e le TV lente respirano
      if (t - this.last >= 30) { this.frame(Math.min(0.1, (t - this.last) / 1000)); this.last = t; }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  vista(el, cells, { spin = 0.06, pitch = 0.55, yaw = -0.6, turntable = true, drop = false } = {}) {
    let w = 1; let d = 1; let h = 1;
    for (const [x, y, z] of cells) { w = Math.max(w, x + 1); d = Math.max(d, y + 1); h = Math.max(h, z + 1); }
    const pieni = new Set(cells.map((c) => `${c[0]},${c[1]},${c[2]}`));
    // caduta: uno dopo l'altro, dal basso verso l'alto
    const ordine = cells.slice().sort((a, b) => a[2] - b[2] || a[1] - b[1]);
    const passo = cells.length > 1 ? 1.6 / cells.length : 0;
    const cubi = cells.map((c) => ({
      x: c[0] - (w - 1) / 2, z: c[1] - (d - 1) / 2, y: c[2] + 0.5, hex: (COLORI[c[3]] && COLORI[c[3]].hex) || '#999999',
      t: drop ? -ordine.indexOf(c) * passo : 1,
      libero: (dx, dy, dz) => !pieni.has(`${c[0] + dx},${c[1] + dz},${c[2] + dy}`),
    }));
    const v = { el, cubi, spin, pitch, angolo: -yaw, w, d, h, piatto: turntable ? Math.max(w, d) * 0.75 + 0.9 : 0, hidden: false };
    this.views.add(v);
    return v;
  }

  togli(v) { if (v) this.views.delete(v); }
  svuota() { this.views.clear(); }

  frame(dt) {
    const { canvas, g } = this;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const W = Math.round(canvas.clientWidth * dpr); const H = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    const c = canvas.getBoundingClientRect();
    for (const v of this.views) {
      if (!v.el.isConnected) { this.views.delete(v); continue; }
      if (v.hidden) continue;
      const b = v.el.getBoundingClientRect();
      if (b.width < 4 || b.height < 4 || b.bottom < c.top || b.top > c.bottom) continue;
      if (v.el.closest('[hidden]')) continue;
      v.angolo += dt * v.spin * Math.PI * 2;
      for (const q of v.cubi) q.t += dt;
      g.save();
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.beginPath(); g.rect(b.left - c.left, b.top - c.top, b.width, b.height); g.clip();
      this.disegna(v, b.left - c.left + b.width / 2, b.top - c.top + b.height / 2, b.width, b.height);
      g.restore();
    }
  }

  disegna(v, cx, cy, larg, alt) {
    const { g } = this;
    const sp = Math.sin(v.pitch); const cp = Math.cos(v.pitch);
    const ca = Math.cos(v.angolo); const sa = Math.sin(v.angolo);
    const raggio = Math.max(v.piatto, Math.hypot(v.w, v.d) / 2 + 0.3);
    // scala: il piatto e tutta l'altezza del modello devono stare nel riquadro
    const s = Math.min(larg / (raggio * 2.3), alt / (raggio * 2 * sp + (v.h + 0.6) * cp + 1));
    const y0 = cy + ((v.h + 0.3) * cp * s) / 2;
    // punto del modello -> punto sullo schermo
    const P = (x, y, z) => [cx + (x * ca + z * sa) * s, y0 + ((-x * sa + z * ca) * sp - y * cp) * s];
    const linea = (p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    const faccia = (punti, colore) => {
      g.beginPath(); punti.forEach(linea); g.closePath();
      g.fillStyle = colore; g.fill();
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = Math.max(1, s * 0.03); g.stroke();
    };
    const ellisse = (p, rx, ry, colore) => { g.beginPath(); g.ellipse(p[0], p[1], rx, ry, 0, 0, Math.PI * 2); g.fillStyle = colore; g.fill(); };

    if (v.piatto) {
      const o = P(0, 0, 0);
      ellisse([o[0], o[1] + 0.3 * cp * s], v.piatto * 1.04 * s, v.piatto * 1.04 * s * sp, '#b9c6d8');
      ellisse(o, v.piatto * s, v.piatto * s * sp, '#e3ecf7');
      g.strokeStyle = '#ffd21f'; g.lineWidth = Math.max(2, s * 0.1); g.stroke();
    }
    // dal più lontano al più vicino
    const prof = (q) => (-q.x * sa + q.z * ca) * cp + q.y * sp;
    const visibili = v.cubi.filter((q) => q.t >= 0).sort((a, b) => prof(a) - prof(b));
    for (const q of visibili) {
      const k = Math.min(1, q.t / 0.35);
      const y = q.y + (1 - k) * (1 - k) * 5;
      for (const l of LATI) {
        // si vede solo se guarda verso di noi e non ha un altro cubetto attaccato
        const verso = -l.nx * sa + l.nz * ca;
        if (verso <= 0.001 || !q.libero(l.nx, 0, l.nz)) continue;
        faccia([P(q.x + l.a[0], y - 0.5, q.z + l.a[1]), P(q.x + l.b[0], y - 0.5, q.z + l.b[1]), P(q.x + l.b[0], y + 0.5, q.z + l.b[1]), P(q.x + l.a[0], y + 0.5, q.z + l.a[1])],
          scurisci(q.hex, 0.55 + 0.3 * Math.max(0, l.nx * ca + l.nz * sa * 0.4 + 0.3)));
      }
      if (!q.libero(0, 1, 0)) continue;
      faccia([P(q.x - 0.5, y + 0.5, q.z - 0.5), P(q.x + 0.5, y + 0.5, q.z - 0.5), P(q.x + 0.5, y + 0.5, q.z + 0.5), P(q.x - 0.5, y + 0.5, q.z + 0.5)], scurisci(q.hex, 1));
      // il bottoncino
      const su = P(q.x, y + 0.66, q.z); const giu = P(q.x, y + 0.5, q.z);
      const rx = 0.27 * s; const ry = 0.27 * s * sp;
      ellisse(giu, rx, ry, scurisci(q.hex, 0.72));
      g.fillStyle = scurisci(q.hex, 0.72); g.fillRect(su[0] - rx, su[1], rx * 2, giu[1] - su[1]);
      ellisse(su, rx, ry, scurisci(q.hex, 1.08));
    }
  }
}
