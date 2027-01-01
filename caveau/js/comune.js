// Piccole cose usate sia dalla TV sia dai telefoni.
export const PREFIX = 'il-caveau-v1-';
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const euro = (n) => `${String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}\u00a0€`;
export const TINTE = ['#ff7a59', '#4fc3ff', '#ffd25a', '#7be08a', '#d59bff', '#ff9ccc'];
export const tinta = (i) => TINTE[i % TINTE.length];

export const GIOCHI = {
  indizi: { titolo: 'Tre Indizi', spiega: 'Prima capisci di che cosa si parla, più guadagni. Un solo tentativo per oggetto.', voce: 'Tre Indizi. Prima capite di che cosa si parla, più guadagnate. Avete un solo tentativo.' },
  porte: { titolo: 'Le Quattro Porte', spiega: 'Le porte sono sempre quelle: scegli la giusta. Al più veloce va un premio.', voce: 'Le Quattro Porte. Le porte restano sempre quelle. Scegliete quella giusta, e in fretta.' },
  tensione: { titolo: 'Alta Tensione', spiega: 'A turno toccate una piastra. Una sola è elettrica: chi la tocca finisce alla Scalata.', voce: 'Alta Tensione. A turno toccate una piastra. Una sola è elettrica: chi la tocca, finisce alla scalata.' },
  duello: { titolo: 'La Scalata', spiega: 'Scrivi la parola nascosta prima che finisca il tuo tempo. Appena è giusta, tocca all\'altro.', voce: 'La Scalata. Scrivete la parola sul telefono: appena è giusta, tocca all\'altro. Chi finisce il tempo, perde.' },
  cassette: { titolo: 'Le Sei Cassette', spiega: 'Dentro ci sono soldi oppure un grimaldello, per svuotare il bottino di un avversario.', voce: 'Le Sei Cassette. Dentro ci sono soldi, oppure un grimaldello, per rubare tutto a un avversario.' },
  miccia: { titolo: 'La Miccia', spiega: 'Rispondi bene e passi la bomba. Se scoppia in mano a te, sei fuori.', voce: 'La Miccia. Rispondete bene, e la bomba passa all\'altro. Chi ce l\'ha quando scoppia, è fuori.' },
  caveau: { titolo: 'Il Caveau', spiega: 'Cinque serrature, poi una parola sola. Ogni errore dimezza il tesoro.', voce: 'Siamo davanti al caveau. Cinque serrature, e poi una sola parola. Ogni errore, dimezza il tesoro.' },
};
