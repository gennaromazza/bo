// Telefono del giocatore. La TV manda "u", la descrizione di cosa mostrare: qui la si disegna e si spediscono le mosse.
import { Client, isLocal, rememberGame, forgetGame } from '../../js/net.js';
import { unlockAudio, sfx } from '../../js/sound.js';
import { PREFIX, GIOCHI, TINTE, esc, euro } from './comune.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
let room = (params.get('room') || '').toUpperCase();
const box = isLocal() ? sessionStorage : localStorage;
let id = box.getItem('caveau-id');
if (!id) { id = 'p' + Math.random().toString(36).slice(2, 10); box.setItem('caveau-id', id); }
let net = null; let M = null; let chiave = ''; let arrivo = 0; let pausa = false; let eraMio = false; let durata = 1; let scenaT = -1;

// «Cambia codice» riparte da una pagina pulita, così non resta il collegamento alla stanza sbagliata
function cambiaStanza(c = '') { const p = new URLSearchParams(location.search); if (c) { p.set('room', c); box.setItem('caveau-auto', c); } else p.delete('room'); forgetGame(); location.href = location.pathname + (p.toString() ? '?' + p : ''); }
$('#cod').value = room;
$('#nome').value = box.getItem('caveau-nome') || localStorage.getItem('gi-name') || '';
if (/^[A-Z]{4}$/.test(room)) $('#codeRow').hidden = true;
$('#joinForm').onsubmit = (e) => {
  e.preventDefault(); unlockAudio();
  const nome = $('#nome').value.trim(); const c = $('#cod').value.trim().toUpperCase();
  if (!nome) { $('#err').textContent = 'Scrivi il tuo nome.'; $('#nome').focus(); return; }
  if (!/^[A-Z]{4}$/.test(c)) { $('#codeRow').hidden = false; $('#err').textContent = 'Il codice è di 4 lettere: lo vedi sulla TV.'; return; }
  box.setItem('caveau-nome', nome); if (net && c !== room) { cambiaStanza(c); return; } box.setItem('caveau-auto', c); room = c; rememberGame('caveau', room, nome);
  const p = new URLSearchParams(location.search); p.set('room', room); history.replaceState(null, '', location.pathname + '?' + p);
  collega(nome); sveglio();
};
async function sveglio() { try { await navigator.wakeLock?.request('screen'); } catch { /* ignora */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && net) sveglio(); });

function collega(nome) {
  $('#join').hidden = true; $('#gioco').hidden = false; guarda('🔌', 'Mi collego…', 'Cerco la stanza sulla TV.');
  if (net) { net.send({ type: 'join', id, name: nome }); return; }
  net = new Client(room, {
    prefix: PREFIX,
    onStatus: (s) => {
      if (s === 'open') net.send({ type: 'join', id, name: nome });
      if (s === 'notfound' && !M) guarda('🔎', `Stanza ${esc(room)} non trovata`, 'Controlla il codice sulla TV. Intanto riprovo.', true);
      if (s === 'error' && !M) guarda('📶', 'Niente collegamento', 'Controlla Internet sul telefono. Intanto riprovo.', true);
      const st = $('#stato'); const giu = s === 'lost'; st.textContent = giu ? 'Collegamento perso, mi ricollego…' : ''; st.className = giu ? 'stato su' : 'stato';
    },
    onMessage: (m) => {
      if (m.type === 'io') { $('#join').hidden = true; $('#gioco').hidden = false; M = m.io; pausa = m.pausa; arrivo = Date.now(); disegna(); }
      if (m.type === 'rejected') { forgetGame(); box.removeItem('caveau-auto'); M = null; chiave = ''; $('#codeRow').hidden = false; $('#gioco').hidden = true; $('#join').hidden = false; $('#err').textContent = m.text; }
    },
  });
}
const manda = (a) => { if (M) net.send({ type: 'act', action: { ...a, scena: M.scena } }); };
function guarda(ico, t, s = '', cambia = false) { $('#scrivi').hidden = true; $('#corpo').hidden = false; $('#corpo').className = ''; $('#corpo').innerHTML = `<div class="guarda"><div class="i">${ico}</div><h2>${t}</h2><p class="so">${s}</p>${cambia ? '<button class="tasto esci" data-cambia type="button">Cambia codice</button>' : ''}</div>`; }

function disegna() {
  const { u } = M;
  $('#io').style.setProperty('--c', TINTE[M.colore]);
  $('#io').innerHTML = `<span>${esc(M.nome)}</span><span class="s">${M.fase === 'lobby' ? '' : M.fuori ? '★ ' + M.stelle : euro(M.soldi)}</span>`;
  if (M.scena !== scenaT) { scenaT = M.scena; durata = Math.max(1, M.resta || 1); }
  const mio = !!u.mio; if (mio && !eraMio) { navigator.vibrate?.([60, 40, 90]); sfx.turn(); } eraMio = mio;
  if (u.tipo === 'scrivi') { scrivi(u); chiave = ''; return; }
  const k = JSON.stringify([u, M.fase, M.scena, pausa]); if (k === chiave) return; chiave = k;
  if (!$('#scrivi').hidden) { $('#sIn').blur(); $('#sIn').value = ''; }
  if (pausa) { guarda('⏸', 'Partita in pausa', 'Si riprende dalla TV.'); return; }
  if (u.tipo === 'guarda') guarda(u.ico, esc(u.titolo), esc(u.sotto));
  if (u.tipo === 'lobby') {
    guarda('🎩', `Sei dei nostri, ${esc(M.nome)}!`, 'Quando ci siete tutti, si parte dalla TV.');
    $('#corpo').innerHTML += '<ul class="regoline"><li>Accumula il bottino nelle prime manche.</li><li>Se vieni eliminato non hai finito: dalla tribuna continui a giocare, e alla fine puoi soffiare metà del tesoro.</li><li>Tieni il telefono acceso su questa pagina.</li></ul><button class="tasto esci" id="esci" type="button">Esci</button>';
    $('#esci').onclick = () => { net.send({ type: 'leave' }); forgetGame(); box.removeItem('caveau-auto'); setTimeout(() => { location.href = '../index.html'; }, 200); };
  }
  if (u.tipo === 'intro') guarda('📺', GIOCHI[u.gioco].titolo, GIOCHI[u.gioco].spiega);
  if (u.tipo === 'fine') guarda(u.ladro ? '🦊' : u.vince ? '🏆' : '🎬', u.ladro ? 'Colpo di scena: metà tesoro è tuo!' : u.vince ? 'Il tesoro è tuo!' : 'Fine del colpo', `${M.soldi ? euro(M.soldi) + ' · ' : ''}${M.stelle} ★<br>La parola era ${esc(u.parola)}.<br>Per un'altra partita guardate la TV.`);
  if (u.tipo === 'scelte') {
    $('#scrivi').hidden = true; const c = $('#corpo'); c.hidden = false; c.className = mio ? 'mio' : '';
    const fatto = u.scelta !== undefined; const blocca = fatto && !u.cambia;
    c.innerHTML = `<h2>${esc(u.titolo)}</h2><p class="so">${esc(blocca ? 'Risposta data. Vediamo…' : u.sotto)}</p><div class="scelte ${u.fitte ? 'fitte' : ''} ${u.grandi ? 'grandi' : ''} ${u.porte ? 'porte' : ''}">${u.opz.map((o) => `<button type="button" data-o="${o.o}" ${o.via || blocca ? 'disabled' : ''} class="${u.scelta === o.o ? 'sel' : ''}"><span>${esc(o.t)}</span>${o.soldi !== undefined ? `<em>${euro(o.soldi)}</em>` : ''}</button>`).join('')}</div>`;
  }
}
$('#corpo').addEventListener('click', (e) => {
  if (e.target.closest('[data-cambia]')) { box.removeItem('caveau-auto'); cambiaStanza(); return; }
  const b = e.target.closest('[data-o]'); if (!b || b.disabled) return;
  navigator.vibrate?.(20); document.querySelectorAll('[data-o]').forEach((x) => { x.classList.remove('sel'); if (!M.u.cambia) x.disabled = true; }); b.classList.add('sel');
  manda({ o: Number(b.dataset.o) });
  // se la mossa si perde per strada, dopo un attimo si può riprovare
  const k = chiave; setTimeout(() => { if (k === chiave && !M.u.cambia) { chiave = ''; disegna(); } }, 2500);
});

// La casella per scrivere resta sempre la stessa: così la tastiera non si chiude tra una parola e l'altra.
let scenaS = -1;
function scrivi(u) {
  const f = $('#scrivi'); const campo = $('#sIn'); const nuova = f.hidden || scenaS !== M.scena; f.hidden = false; $('#corpo').hidden = true; f.className = u.mio && u.duello ? 'mio' : '';
  $('#sTitolo').textContent = u.titolo; $('#sSotto').textContent = u.sotto || '';
  $('#sLettere').innerHTML = (u.lettere || []).map((c) => `<i class="${c ? 'c' : ''}">${esc(c)}</i>`).join('');
  $('#sIndizi').innerHTML = (u.indizi || []).map((x) => `<span>${esc(x)}</span>`).join('');
  $('#sPasso').hidden = !(u.duello && u.mio); $('#sOk').hidden = !!u.duello;
  if (nuova) { scenaS = M.scena; campo.value = u.duello ? '' : u.scritto || ''; $('#sOk').textContent = 'Conferma'; campo.focus(); }
  if (!u.duello && u.scritto) $('#sSotto').textContent = `Hai scritto «${u.scritto}». Finché c'è tempo puoi cambiarla.`;
}
$('#sIn').oninput = () => { if (M?.u.duello) { if (M.u.mio) manda({ t: $('#sIn').value }); else $('#sIn').value = ''; } };
$('#scrivi').onsubmit = (e) => { e.preventDefault(); const t = $('#sIn').value.trim(); if (!t || !M) return; manda({ t }); if (!M.u.duello) { $('#sIn').blur(); navigator.vibrate?.(25); } };
$('#sPasso').onclick = () => { manda({ passo: 1 }); $('#sIn').focus(); };

// pagina ricaricata per sbaglio: si rientra da soli nella stessa stanza
if (/^[A-Z]{4}$/.test(room) && box.getItem('caveau-auto') === room && $('#nome').value) $('#joinForm').requestSubmit();

setInterval(() => { const b = $('#barra'); if (!M || M.resta === null) { b.style.transform = 'scaleX(0)'; return; } if (pausa) return; const r = Math.max(0, M.resta - (Date.now() - arrivo)); b.style.transform = `scaleX(${Math.min(1, r / (M.fase === 'duello' ? 35000 : durata))})`; b.style.background = r < 4000 ? 'var(--no)' : ''; }, 100);
