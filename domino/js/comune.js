// Piccole cose usate sia dalla TV sia dai telefoni.
export const PREFIX = 'effetto-domino-v1-';
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const euro = (n) => `${String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}\u00a0€`;
export const COLORI = ['#ff4f5e', '#2b6bff']; // corallo e cobalto
export const CHIARI = ['#ffd3d2', '#cfdcff'];
export const GIOCHI = {
  caccia: { titolo: 'Lettere in caduta', spiega: 'Le lettere piovono una alla volta. Chi ha capito la parola si prenota dal telefono.', voce: 'Lettere in caduta. Le lettere arrivano una alla volta: chi ha capito la parola, si prenota.' },
  catena: { titolo: 'Una tira l\'altra', spiega: 'Ogni parola si lega a quella vicina. Scegliete da che parte tirare la catena: chi sbaglia passa la mano.', voce: 'Una tira l\'altra. Ogni parola si lega a quella vicina. Chi sbaglia, passa la mano.' },
  quattro: { titolo: 'Quando, dove, come, perché', spiega: 'Quattro indizi per una parola. Prima vi prenotate, più vale.', voce: 'Quando, dove, come, perché. Quattro indizi, una parola. Prima la indovinate, e più vale.' },
  musica: { titolo: 'La banda misteriosa', spiega: 'Gli strumenti entrano uno alla volta. Che musica è?', voce: 'La banda misteriosa. Gli strumenti entrano uno alla volta. Che musica è?' },
  intesa: { titolo: 'L\'Intesa', spiega: 'I compagni fanno una domanda dicendo una parola a testa. Uno solo indovina. Gli avversari controllano.', voce: 'L\'Intesa! I compagni costruiscono una domanda, dicendo una parola a testa. Uno solo deve indovinare. E gli avversari controllano.' },
  finale: { titolo: 'L\'ultima tessera', spiega: 'Trovate l\'anello che unisce due parole. Ogni errore dimezza il montepremi.', voce: 'L\'ultima tessera. Trovate la parola che unisce le altre due. Ogni errore, dimezza il montepremi.' },
};
