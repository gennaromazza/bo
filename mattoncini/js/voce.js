// Voce narrante: la TV (e il telefono, su richiesta) spiegano il gioco ad alta voce,
// così anche i più piccoli che non sanno leggere capiscono cosa fare.
// Usa la sintesi vocale del browser: niente file audio da scaricare.
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let attiva = true;
let voce = null;

function scegliVoce() {
  if (!synth) return;
  const tutte = synth.getVoices().filter((v) => /^it/i.test(v.lang));
  // preferenze: voci più naturali prima
  const pref = [/google/i, /natural|neural|online/i, /alice|federica|elsa|paola|isabella|giulia/i];
  voce = null;
  for (const re of pref) { voce = tutte.find((v) => re.test(v.name)); if (voce) break; }
  voce = voce || tutte[0] || null;
}
if (synth) { scegliVoce(); synth.addEventListener?.('voiceschanged', scegliVoce); }

export const disponibile = () => !!synth;
export function setVoce(on) { attiva = on; if (!on) zitto(); }
export const voceAttiva = () => attiva;
export function zitto() { try { synth?.cancel(); } catch { /* ignora */ } }

// testo: una frase o un elenco di frasi. subito: interrompe quello che si stava dicendo.
export function parla(testo, { subito = false, forza = false } = {}) {
  if (!synth || (!attiva && !forza)) return;
  if (subito) zitto();
  const frasi = Array.isArray(testo) ? testo : [testo];
  for (const f of frasi) {
    if (!f) continue;
    const u = new SpeechSynthesisUtterance(f);
    u.lang = 'it-IT';
    if (voce) u.voice = voce;
    u.rate = 0.98;
    u.pitch = 1.08;
    synth.speak(u);
  }
}

// le spiegazioni, uguali per TV e telefono
export const REGOLE = [
  'Benvenuti a Mastro Mattoncino!',
  'Sulla televisione gira un modello fatto di mattoncini colorati. Il vostro compito è costruirlo uguale sul telefono.',
  'Sul telefono avete una tavoletta verde. Toccatela per mettere un mattoncino. Toccate un mattoncino per metterne un altro sopra, oppure di fianco.',
  'Prima scegliete il colore giusto, in basso. Trascinate il dito per girare la tavoletta. Tenete premuto un mattoncino per toglierlo.',
  'Quando avete finito, tenete premuto il pulsante giallo: Fatto!',
  'Vince chi costruisce il modello più uguale, e più in fretta. Buon divertimento!',
];
export const AIUTO_COSTRUZIONE = [
  'Guarda il modello sulla televisione.',
  'Scegli il colore in basso, poi tocca la tavoletta verde per mettere il mattoncino.',
  'Tocca un mattoncino per metterne un altro sopra o di fianco. Tieni premuto per toglierlo. Trascina il dito per girare.',
  'Quando hai finito, tieni premuto il pulsante giallo: Fatto!',
];
export const TIPI_VOCE = {
  copia: 'Copia! Il modello resta sulla televisione: rifatelo uguale, più in fretta che potete.',
  memoria: 'A memoria! Guardate bene il modello: tra poco sparisce, e dovrete ricostruirlo a memoria.',
  finale: 'Finale! Ultimo round, e i punti valgono doppio!',
};
