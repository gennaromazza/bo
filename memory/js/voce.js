// Voce del Professor Gufo: legge le carte e le curiosità ad alta voce.
// Le parole inglesi le pronuncia con una voce inglese.
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let attiva = true;
const voci = { it: null, en: null };

function scegli() {
  if (!synth) return;
  const tutte = synth.getVoices();
  const pref = [/google/i, /natural|neural|online/i, /alice|federica|elsa|paola|isabella|giulia|serena|kate|daniel|libby|sonia/i];
  for (const [k, re] of [['it', /^it/i], ['en', /^en[-_]GB/i]]) {
    let lista = tutte.filter((v) => re.test(v.lang));
    if (k === 'en' && !lista.length) lista = tutte.filter((v) => /^en/i.test(v.lang));
    let v = null;
    for (const r of pref) { v = lista.find((x) => r.test(x.name)); if (v) break; }
    voci[k] = v || lista[0] || null;
  }
}
if (synth) { scegli(); synth.addEventListener?.('voiceschanged', scegli); }

export function setVoce(on) { attiva = on; if (!on) zitto(); }
export function zitto() { try { synth?.cancel(); } catch { /* ignora */ } }

// testo: frase, oppure elenco di frasi; una frase può essere {t, lang:'en'}
export function parla(testo, { subito = false, forza = false } = {}) {
  if (!synth || (!attiva && !forza)) return;
  if (subito) zitto();
  const frasi = Array.isArray(testo) ? testo : [testo];
  for (const f of frasi) {
    if (!f) continue;
    const t = typeof f === 'string' ? f : f.t;
    const en = typeof f === 'object' && f.lang === 'en';
    const u = new SpeechSynthesisUtterance(t);
    u.lang = en ? 'en-GB' : 'it-IT';
    const v = en ? voci.en : voci.it;
    if (v) u.voice = v;
    u.rate = en ? 0.85 : 1;
    u.pitch = 1.05;
    synth.speak(u);
  }
}

// come si legge una faccia
export const leggi = (f) => (f ? (f.lang === 'en' || f.k === 'en' ? { t: f.say, lang: 'en' } : f.say) : '');

export const REGOLE = {
  turno: [
    'Benvenuti a Coppie Geniali! Io sono il Professor Gufo.',
    'Sul tavolo ci sono tante carte coperte. Ogni carta ha una compagna: insieme fanno una coppia.',
    'Quando è il tuo turno, gira due carte toccandole sul telefono. Se vanno insieme, la coppia è tua, ti racconto una curiosità e giochi ancora!',
    'Se non vanno insieme, si girano di nuovo e tocca al prossimo. Guardate bene dove sono!',
    'Mentre gioca un altro, potete fare i Furbetti: dopo la sua prima carta, toccate sul vostro telefono dove pensate che sia la compagna. Se lui sbaglia e voi avete ragione, la coppia la rubate voi!',
    'Attenzione alle carte speciali: il Mescolino scambia due carte, e l\'Occhiolino vi fa sbirciare due carte di nascosto.',
    'Vince chi ha più punti. Buon divertimento!',
  ],
  lampo: [
    'Benvenuti a Coppie Geniali, modalità Lampo! Io sono il Professor Gufo.',
    'All\'inizio tutte le carte restano scoperte per qualche secondo: guardatele bene e cercate di ricordare dove sono!',
    'Poi si coprono. Io scopro una carta, e voi dovete toccare sul telefono la sua compagna, più in fretta che potete.',
    'Tutti giocano insieme: chi risponde giusto prende punti, e il più veloce ne prende di più.',
    'Ogni tanto il tavolo si riscopre per un ripasso. Buon divertimento!',
  ],
};

// la curiosità ad alta voce: nel mazzo di inglese le parole "tra virgolette" le dice in inglese
export function curiosita(pair, prima = 'Lo sapevi? ') {
  if (!pair?.fatto) return [];
  if (pair.deck !== 'inglese') return [prima + pair.fatto];
  return (prima + pair.fatto).split(/"([^"]+)"/).map((t, i) => (i % 2 ? { t, lang: 'en' } : t.replace(/^[\s.,;:]+/, '').trim())).filter((x) => x && (x.t || x));
}
