// La ruota: 24 spicchi. 20 con valore in euro (di cui 2 "Mistero" da 500 €),
// 2 PASSA e 2 BANCAROTTA. Modifica liberamente valori e ordine qui.
export const WHEEL = [
  { v: 1000 },
  { v: 300 },
  { v: 500, mystery: true },
  { v: 250 },
  { t: 'PASSA' },
  { v: 600 },
  { v: 150 },
  { v: 400 },
  { t: 'BANCAROTTA' },
  { v: 2000 },
  { v: 200 },
  { v: 350 },
  { v: 800 },
  { v: 500, mystery: true },
  { v: 150 },
  { v: 1500 },
  { t: 'PASSA' },
  { v: 250 },
  { v: 700 },
  { v: 300 },
  { t: 'BANCAROTTA' },
  { v: 400 },
  { v: 200 },
  { v: 1000 },
];

export const WEDGE_DEG = 360 / WHEEL.length;

const PALETTE = ['#e6194b', '#f58231', '#ffd23f', '#3cb44b', '#00a6d6', '#4363d8', '#911eb4', '#f032e6'];

export function wedgeColor(i) {
  const w = WHEEL[i];
  if (w.t === 'BANCAROTTA') return '#111111';
  if (w.t === 'PASSA') return '#f4f4f4';
  return PALETTE[i % PALETTE.length];
}

export function wedgeLabel(w, mysteryActive = false) {
  if (w.t) return w.t;
  if (w.mystery && mysteryActive) return '? ' + w.v;
  return String(w.v);
}

// Disegna la ruota su un canvas. Lo spicchio 0 parte dall'alto e si procede in senso orario.
export function drawWheel(canvas, mysteryActive) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const r = size / 2;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(r, r);
  WHEEL.forEach((w, i) => {
    const a0 = ((i * WEDGE_DEG - 90) * Math.PI) / 180;
    const a1 = (((i + 1) * WEDGE_DEG - 90) * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r - 6, a0, a1);
    ctx.closePath();
    ctx.fillStyle = wedgeColor(i);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.stroke();

    // Testo radiale
    ctx.save();
    ctx.rotate((a0 + a1) / 2);
    const label = wedgeLabel(w, mysteryActive);
    const dark = w.t === 'PASSA' || (!w.t && ['#ffd23f'].includes(wedgeColor(i)));
    ctx.fillStyle = w.t === 'BANCAROTTA' ? '#ff4d4d' : dark ? '#222' : '#fff';
    const fs = w.t ? size * 0.034 : size * 0.05;
    ctx.font = `900 ${fs}px Inter, "Arial Black", Arial, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    if (w.mystery && mysteryActive) ctx.fillStyle = '#fff';
    ctx.fillText(label, r - 18, 0);
    ctx.restore();
  });
  // bordo
  ctx.beginPath();
  ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#f7c948';
  ctx.stroke();
  // mozzo
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = '#1d2b64';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#f7c948';
  ctx.stroke();
  ctx.restore();
}
