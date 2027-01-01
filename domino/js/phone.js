// Telefono del giocatore di Effetto Domino. La TV manda "u" (cosa mostrare): qui la si disegna e si spediscono le mosse.
import { Client, isLocal, rememberGame, forgetGame } from '../../js/net.js';
import { unlockAudio, sfx } from '../../js/sound.js';
import { PREFIX, GIOCHI, COLORI, esc, euro } from './comune.js';
const $ = (s) => document.querySelector(s); const params = new URLSearchParams(location.search); let room = (params.get('room') || '').toUpperCase(); const box = isLocal() ? sessionStorage : localStorage;
let id = box.getItem('domino-id'); if (!id) { id = 'p' + Math.random().toString(36).slice(2, 10); box.setItem('domino-id', id); }
let net = null; let M = null; let chiave = ''; let arrivo = 0; let pausa = false; let eraMio = false; let durata = 1; let scenaT = -1; let scenaS = -1;

function cambiaStanza(c = '') { const p = new URLSearchParams(location.search); if (c) { p.set('room', c); box.setItem('domino-auto', c); } else { p.delete('room'); box.removeItem('domino-auto'); } forgetGame(); location.href = location.pathname + (p.toString() ? '?' + p : ''); }
$('#cod').value = room; $('#nome').value = box.getItem('domino-nome') || localStorage.getItem('caveau-nome') || localStorage.getItem('gi-name') || ''; if (/^[A-Z]{4}$/.test(room)) $('#codeRow').hidden = true;
$('#joinForm').onsubmit = (e) => {
  e.preventDefault(); unlockAudio(); const nome = $('#nome').value.trim(); const c = $('#cod').value.trim().toUpperCase();
  if (!nome) { $('#err').textContent = 'Scrivi il tuo nome.'; $('#nome').focus(); return; } if (!/^[A-Z]{4}$/.test(c)) { $('#codeRow').hidden = false; $('#err').textContent = 'Il codice è di 4 lettere: lo vedi sulla TV.'; return; }
  box.setItem('domino-nome', nome); if (net && c !== room) { cambiaStanza(c); return; } box.setItem('domino-auto', c); room = c; rememberGame('domino', room, nome); const p = new URLSearchParams(location.search); p.set('room', room); history.replaceState(null, '', location.pathname + '?' + p); collega(nome); sveglio();
};
async function sveglio() { try { await navigator.wakeLock?.request('screen'); } catch { /* ignora */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && net) sveglio(); });
function collega(nome) {
  $('#join').hidden = true; $('#gioco').hidden = false; guarda('🔌', 'Mi collego…', 'Cerco la stanza sulla TV.'); if (net) { net.send({ type: 'join', id, name: nome }); return; }
  net = new Client(room, { prefix: PREFIX,
    onStatus: (s) => { if (s === 'open') net.send({ type: 'join', id, name: nome }); if (s === 'notfound' && !M) guarda('🔎', `Stanza ${esc(room)} non trovata`, 'Controlla il codice sulla TV. Intanto riprovo.', true); if (s === 'error' && !M) guarda('📶', 'Niente collegamento', 'Controlla Internet sul telefono. Intanto riprovo.', true); const giu = s === 'lost'; $('#stato').textContent = giu ? 'Collegamento perso, mi ricollego…' : ''; $('#stato').className = giu ? 'stato su' : 'stato'; },
    onMessage: (m) => { if (m.type === 'io') { $('#join').hidden = true; $('#gioco').hidden = false; M = m.io; pausa = m.pausa; arrivo = Date.now(); disegna(); } if (m.type === 'rejected') { forgetGame(); box.removeItem('domino-auto'); M = null; chiave = ''; $('#codeRow').hidden = false; $('#gioco').hidden = true; $('#join').hidden = false; $('#err').textContent = m.text; } } });
}
const manda = (a) => { if (M) net.send({ type: 'act', action: { ...a, scena: M.scena } }); };
function corpo(h, c = '') { if (document.activeElement?.id === 'ponte') $('#ponte').blur(); $('#scrivi').hidden = true; $('#corpo').hidden = false; $('#corpo').className = c; $('#corpo').innerHTML = h; }
function guarda(ico, t, s = '', cambia = false) { corpo(`<div class="guarda"><div class="i">${ico}</div><h2>${t}</h2><p class="so">${s}</p>${cambia ? '<button class="tasto" data-cambia type="button">Cambia codice</button>' : ''}</div>`); }
const b = (a, t, c = 'tasto', x = '') => `<button type="button" class="${c}" data-a='${JSON.stringify(a)}' ${x}>${t}</button>`;

function disegna() {
  const { u } = M; document.documentElement.style.setProperty('--c', COLORI[M.q]); $('#io').innerHTML = `<span>${esc(M.nome)}<small>${esc(M.squadra)}</small></span><span class="s">${M.fase === 'lobby' ? '' : euro(M.soldi)}</span>`;
  if (M.scena !== scenaT) { scenaT = M.scena; durata = Math.max(1, M.resta || 1); } const mio = !!u.mio; if (mio && !eraMio) { navigator.vibrate?.([60, 40, 90]); sfx.turn(); } eraMio = mio;
  if (pausa) { chiave = ''; guarda('⏸', 'Partita in pausa', 'Si riprende dalla TV.'); return; }
  if (u.tipo === 'scrivi') { scrivi(u); chiave = ''; return; }
  const k = JSON.stringify([u, M.fase, M.scena]); if (k === chiave) return;
  chiave = k; if (!$('#scrivi').hidden) { $('#sIn').blur(); $('#sIn').value = ''; }
  const testa = (t, s = '') => `<h2>${esc(t)}</h2><p class="so">${esc(s)}</p>`;
  if (u.tipo === 'guarda') guarda(u.ico, esc(u.titolo), esc(u.sotto));
  if (u.tipo === 'intro') guarda('📺', GIOCHI[u.gioco].titolo, GIOCHI[u.gioco].spiega);
  if (u.tipo === 'lobby') {
    // il modulo del nome resta sempre lo stesso: così gli aggiornamenti della TV non cancellano quello che si sta scrivendo
    if (!$('#fsq')) corpo(`<div id="lTesta"></div><div class="riquadro"><label for="nsq">Nuovo nome della squadra</label><form id="fsq"><input id="nsq" maxlength="20" autocomplete="off" enterkeyhint="done" placeholder="Scrivi qui il nome"><button class="tasto" type="submit">Cambia nome</button></form></div><div class="riquadro">Quando ci siete tutti, si parte dalla TV. Tenete il telefono acceso su questa pagina.</div>${b({ esci: 1 }, 'Esci')}`);
    $('#lTesta').innerHTML = `${testa(`Sei con ${u.noi}`, u.compagni.length ? `Insieme a ${u.compagni.join(', ')}.` : 'Per ora sei da solo: aspettiamo gli altri.')}${b({ tipo: 'squadra' }, `Passa con ${esc(u.loro)}`)}`;
  }
  if (u.tipo === 'prenota') corpo(`${testa(u.titolo)}${b({ tipo: 'prenota' }, 'LA SO!', 'bottone')}`);
  if (u.tipo === 'scelte') corpo(`${testa(u.titolo, u.sotto)}<div class="scelte">${u.opz.map((o) => b({ o: o.o }, esc(o.t), '')).join('')}</div>`);
  if (u.tipo === 'lati') corpo(`${testa(u.titolo, u.sotto)}<div class="scelte">${b({ lato: 'su' }, `Dall'alto, dopo ${esc(u.su)}`, '')}${b({ lato: 'giu' }, `Dal basso, prima di ${esc(u.giu)}`, '')}</div>`);
  if (u.tipo === 'prepara') corpo(u.solo ? `${testa('Giochi da solo', 'Vedrai degli aiuti: scrivi più parole che puoi.')}${b({ tipo: 'pronti' }, 'Via!', 'grosso')}` : `${testa(u.chi ? 'Indovini tu!' : `Indovina ${u.nomeChi}`, u.chi ? 'Girati: non guardare i telefoni degli altri. Quando hai capito premi il pulsante e dì la parola.' : 'Voi fate una domanda a voce, una parola a testa. Vietato dire la parola o una sua parente.')}${u.chi ? '' : b({ tipo: 'indovino' }, 'Voglio indovinare io')}${b({ tipo: 'pronti' }, 'Siamo pronti, via!', 'grosso')}`);
  if (u.tipo === 'stop') corpo(`${testa('Ascolta la domanda', 'Premi, e poi dì la parola ad alta voce.')}${b({ tipo: 'stop' }, 'STOP!', 'bottone')}${b({ tipo: 'passo' }, `Passo (${u.passi} rimasti)`, 'tasto', `style="margin-top:44px" ${u.passi ? '' : 'disabled'}`)}`);
  if (u.tipo === 'parola') corpo(`${testa(u.mia ? 'Fatela indovinare!' : 'La parola è', u.mia ? 'Una parola a testa, a turno, per fare una domanda.' : 'Controllate che non barino.')}<div class="parola">${esc(u.parola)}</div>`);
  if (u.tipo === 'giudice') corpo(`${testa(u.puo ? 'Ha detto giusto?' : 'Sei l\'arbitro', u.puo ? 'Decidi subito: il tempo è fermo.' : 'Se dicono la parola, o una parente, fischia il fallo.')}<div class="parola">${esc(u.parola)}</div>${u.puo ? `<div class="due">${b({ tipo: 'giusta' }, 'GIUSTA', '')}${b({ tipo: 'errore' }, 'ERRORE', '')}</div>` : b({ tipo: 'errore' }, 'Fallo!', 'tasto', 'style="margin-top:150px"')}`);
  if (u.tipo === 'fine') guarda(u.vince ? '🏆' : '🎬', u.vince ? 'Avete vinto!' : 'Fine della partita', `${u.soldi ? euro(u.soldi) + '<br>' : ''}La parola era ${esc(u.parola)}.<br>Per un'altra partita guardate la TV.`);
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-cambia]')) { cambiaStanza(); return; } const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const a = JSON.parse(el.dataset.a); navigator.vibrate?.(25);
  if (a.esci) { net.send({ type: 'leave' }); forgetGame(); box.removeItem('domino-auto'); setTimeout(() => { location.href = '../index.html'; }, 200); return; }
  // comprare la terza parola costa metà montepremi: ci vogliono due tocchi
  if (a.tipo === 'terzo' && !el.dataset.sicuri) { el.dataset.sicuri = '1'; el.textContent = 'Sicuri? Tocca ancora: perdete metà montepremi'; el.classList.add('sicuri'); setTimeout(() => { const x = $('#sExtra'); if (el.isConnected) { x._h = null; if (M?.u.tipo === 'scrivi') scrivi(M.u); } }, 4000); return; }
  // la tastiera si apre solo durante il tocco, ma la casella arriva un attimo dopo dalla TV: questo campo invisibile la tiene aperta
  if ((a.tipo === 'prenota' && M.fase !== 'musica') || a.lato || (a.tipo === 'pronti' && M.u.solo)) { $('#ponte').value = ''; $('#ponte').focus({ preventScroll: true }); }
  manda(a); if (a.t && M.u.ultima) $('#sIn').value = a.t;
  // se la mossa si perde per strada, dopo un attimo si può riprovare
  if (!$('#corpo').hidden && a.tipo !== 'squadra') { const k = chiave; document.querySelectorAll('#corpo [data-a]').forEach((x) => { x.disabled = true; }); el.classList.add('sel'); setTimeout(() => { if (k === chiave) { chiave = ''; disegna(); } }, 1800); }
});
document.addEventListener('submit', (e) => { if (e.target.id !== 'fsq') return; e.preventDefault(); const t = $('#nsq').value.trim(); if (!t) { $('#nsq').focus(); return; } manda({ tipo: 'nomeSquadra', t }); $('#nsq').value = ''; $('#nsq').blur(); });
function scrivi(u) {
  const f = $('#scrivi'); const c = $('#sIn'); const nuova = f.hidden || scenaS !== M.scena; f.hidden = false; $('#corpo').hidden = true; $('#sTitolo').textContent = u.titolo; $('#sSotto').textContent = u.sotto || '';
  const ponte = document.activeElement?.id === 'ponte' ? $('#ponte').value : ''; $('#sAiuti').innerHTML = (u.aiuti || []).map((x) => `<span>${esc(x)}</span>`).join('');
  const x = (u.terzo ? b({ tipo: 'terzo' }, 'Compra la terza parola (metà montepremi)') : '') + (u.altri?.length ? `<div class="voti"><b>Proposte della squadra</b>${u.altri.map((a) => b({ t: a.t }, `<span>${esc(a.t)}</span><span>${a.n} ${a.n === 1 ? 'voto' : 'voti'}</span>`, a.t === u.mia ? 'mia' : '')).join('')}</div>` : '') + (u.passi !== undefined ? b({ tipo: 'passo' }, `Passo (${u.passi})`, 'tasto', u.passi ? '' : 'disabled') : ''); if ($('#sExtra')._h !== x) { $('#sExtra')._h = x; $('#sExtra').innerHTML = x; }
  $('#sOk').textContent = u.ultima ? 'Proponi' : 'Invia'; if (scenaS !== M.scena) { scenaS = M.scena; c.value = ponte || u.mia || ''; avvisa(); } if (nuova) { c.focus(); $('#scrivi').scrollIntoView?.({ block: 'start' }); } caselle();
}
const lettereDi = (t) => [...t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '')];
// le caselle si riempiono mentre si scrive: si vede subito se la parola ci sta
function caselle() { const l = M?.u.lettere || []; const t = lettereDi($('#sIn').value); const h = l.map((x, i) => `<i class="${x ? 'c' : t[i] ? 'm' : ''} ${x && t[i] && t[i] !== x ? 'no' : ''}">${esc(x || t[i] || '')}</i>`).join(''); const e = $('#sLettere'); if (e._h !== h) { e._h = h; e.innerHTML = h; } }
let avvisata = ''; function avvisa(t = '', parola = '') { $('#sAvviso').textContent = t; avvisata = parola; }
$('#sIn').oninput = () => { if (avvisata) avvisa(); caselle(); if (M?.u.subito) manda({ t: $('#sIn').value }); };
$('#scrivi').onsubmit = (e) => { e.preventDefault(); const t = $('#sIn').value.trim(); if (!t || !M) { $('#sIn').focus(); return; } const n = M.u.lettere?.length || 0; const senza = t.replace(/^(?:(?:il|lo|la|i|gli|le|un|uno|una)\s+|(?:l|un)['’]\s*)/i, '');
  // una risposta sbagliata costa cara: se le lettere non tornano, prima si avvisa
  if (n && t !== avvisata && lettereDi(t).length !== n && lettereDi(senza).length !== n) { avvisa(`Servono ${n} lettere, ne hai scritte ${lettereDi(t).length}. Invia ancora se va bene così.`, t); $('#sIn').focus(); return; } avvisa();
  manda({ t }); navigator.vibrate?.(25); if (M.u.ultima) $('#sIn').blur(); };
if (/^[A-Z]{4}$/.test(room) && box.getItem('domino-auto') === room && $('#nome').value) $('#joinForm').requestSubmit();
setInterval(() => { const x = $('#barra'); if (!M || M.resta === null) { x.style.transform = 'scaleX(0)'; return; } if (pausa) return; const fermo = M.fase === 'giudizio'; const r = Math.max(0, M.resta - (Date.now() - arrivo)); x.style.transform = `scaleX(${Math.min(1, r / (M.fase === 'intesa' ? 65000 : durata))})`; x.style.background = r < 4000 && !fermo ? '#ff4f5e' : ''; }, 100);
