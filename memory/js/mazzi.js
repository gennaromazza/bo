// Coppie Geniali — i mazzi di carte.
// Una coppia è fatta di due facce che "vanno insieme" e di una curiosità ("Lo sapevi?").
// Livello 1: due figure uguali (per chi non sa leggere).
// Livello 2: figura ↔ figura associata.
// Livello 3: figura ↔ parola o informazione (per i grandi).
//
// Tipi di faccia:
//   E(emoji, nome)     una figura; il nome lo legge la voce
//   T(testo, dire)     una scritta in italiano
//   EN(parola, it)     una parola inglese (la voce la pronuncia in inglese)
//   F(codice, paese)   una bandiera disegnata dal gioco
//   N(numero)          un numero grande
//   C(emoji, n, nome)  n figure da contare
//   X(testo, dire)     un'operazione o un simbolo (scritto grande, letto con "dire")

export const E = (v, say) => ({ k: 'e', v, say });
export const T = (v, say = v) => ({ k: 't', v, say });
export const EN = (v, it) => ({ k: 'en', v, say: v, it });
export const F = (v, say) => ({ k: 'f', v, say });
export const N = (v) => ({ k: 'n', v: String(v), say: String(v) });
export const C = (v, n, say) => ({ k: 'c', v, n, say: `${n} ${say}` });
export const X = (v, say = v) => ({ k: 'x', v, say });

const uguale = (f) => [f, f];

export const MAZZI = {
  animali: { nome: 'Animali', ico: '🐾' },
  bandiere: { nome: 'Bandiere e paesi', ico: '🌍' },
  inglese: { nome: 'Inglese', ico: '🇬🇧' },
  numeri: { nome: 'Numeri', ico: '🔢' },
  scienza: { nome: 'Scienza e spazio', ico: '🔬' },
};

// [livello, facciaA, facciaB, curiosità]
const ANIMALI = [
  [1, ...uguale(E('🐶', 'cane')), 'Il cane ha un olfatto molto più fine del nostro: riconosce le persone anche dall\'odore.'],
  [1, ...uguale(E('🐱', 'gatto')), 'I gatti passano gran parte della giornata a dormire.'],
  [1, ...uguale(E('🐮', 'mucca')), 'Lo stomaco della mucca è diviso in quattro parti.'],
  [1, ...uguale(E('🐷', 'maiale')), 'I maiali si rotolano nel fango per rinfrescarsi, perché sudano pochissimo.'],
  [1, ...uguale(E('🐸', 'rana')), 'La rana nasce girino: ha la coda e vive nell\'acqua, poi le spuntano le zampe.'],
  [1, ...uguale(E('🦁', 'leone')), 'Il ruggito del leone si sente anche a chilometri di distanza.'],
  [1, ...uguale(E('🐘', 'elefante')), 'Con la proboscide l\'elefante beve, annusa e prende il cibo.'],
  [1, ...uguale(E('🦒', 'giraffa')), 'La giraffa è l\'animale più alto del mondo.'],
  [1, ...uguale(E('🐧', 'pinguino')), 'Il pinguino non vola, ma sott\'acqua è un nuotatore velocissimo.'],
  [1, ...uguale(E('🐢', 'tartaruga')), 'Alcune tartarughe possono vivere più di cento anni.'],
  [1, ...uguale(E('🦋', 'farfalla')), 'Le farfalle sentono il sapore con le zampe.'],
  [1, ...uguale(E('🐙', 'polpo')), 'Il polpo cambia colore per mimetizzarsi.'],
  [1, ...uguale(E('🦉', 'gufo')), 'Il gufo caccia di notte e vola quasi senza fare rumore.'],
  [2, E('🐔', 'gallina'), E('🐣', 'pulcino'), 'Per uscire dall\'uovo il pulcino usa un dentino sul becco, che poi perde.'],
  [2, E('🐛', 'bruco'), E('🦋', 'farfalla'), 'Il bruco si chiude in una crisalide e ne esce farfalla: si chiama metamorfosi.'],
  [2, E('🐝', 'ape'), E('🍯', 'miele'), 'Le api fanno il miele con il nettare dei fiori.'],
  [2, E('🐄', 'mucca'), E('🥛', 'latte'), 'Dal latte si fanno anche formaggio, burro e yogurt.'],
  [2, E('🐑', 'pecora'), E('🧶', 'lana'), 'Ogni anno la pecora viene tosata, e la lana le ricresce.'],
  [2, E('🐿️', 'scoiattolo'), E('🌰', 'castagna'), 'Lo scoiattolo nasconde il cibo per l\'inverno, e a volte si dimentica dove: così nascono nuovi alberi!'],
  [2, E('🐼', 'panda'), E('🎋', 'bambù'), 'Il panda passa più di dieci ore al giorno a mangiare bambù.'],
  [2, E('🕷️', 'ragno'), E('🕸️', 'ragnatela'), 'A parità di spessore, il filo della ragnatela è più resistente dell\'acciaio.'],
  [2, E('🐫', 'cammello'), E('🏜️', 'deserto'), 'Il cammello può restare molti giorni senza bere.'],
  [2, E('🐰', 'coniglio'), E('🥕', 'carota'), 'Ai conigli fanno bene soprattutto fieno ed erba: la carota è solo un premio ogni tanto.'],
  [3, E('🐙', 'polpo'), T('Ha 3 cuori', 'ha tre cuori'), 'Il polpo ha tre cuori e il sangue blu.'],
  [3, E('🦒', 'giraffa'), T('7 vertebre nel collo', 'sette vertebre nel collo'), 'Il collo lunghissimo della giraffa ha 7 vertebre: proprio come il nostro.'],
  [3, E('🦈', 'squalo'), T('Scheletro senza ossa', 'scheletro senza ossa'), 'Lo scheletro dello squalo è fatto di cartilagine, come la punta del nostro naso.'],
  [3, E('🦇', 'pipistrello'), T('Unico mammifero che vola', 'unico mammifero che vola'), 'I pipistrelli sono gli unici mammiferi capaci di volare davvero.'],
  [3, E('🐬', 'delfino'), T('Dorme con metà cervello', 'dorme con metà cervello'), 'Il delfino dorme con una metà del cervello alla volta, così resta sempre un po\' sveglio.'],
  [3, E('🦉', 'gufo'), T('Gira la testa di 270°', 'gira la testa di duecentosettanta gradi'), 'I gufi non possono muovere gli occhi, e per guardarsi intorno girano la testa.'],
  [3, E('🐨', 'koala'), T('Mangia eucalipto', 'mangia eucalipto'), 'Il koala mangia quasi solo foglie di eucalipto e dorme gran parte del giorno.'],
  [3, E('🐪', 'cammello'), T('Nella gobba c\'è grasso', 'nella gobba c\'è grasso'), 'La gobba del cammello è una riserva di grasso, non di acqua.'],
  [3, E('🦩', 'fenicottero'), T('Rosa per quello che mangia', 'rosa per quello che mangia'), 'Il fenicottero è rosa grazie ai gamberetti e alle alghe che mangia.'],
  [3, E('🐝', 'ape'), T('Balla per indicare i fiori', 'balla per indicare i fiori'), 'Le api fanno una danza per indicare alle compagne dove trovare i fiori.'],
];

const BANDIERE_DATI = [
  // codice, paese, capitale, simbolo, nome simbolo, curiosità
  ['it', 'Italia', 'Roma', '🍕', 'pizza', 'Roma è chiamata la Città Eterna, e dentro c\'è un altro Stato: la Città del Vaticano.'],
  ['fr', 'Francia', 'Parigi', '🥐', 'croissant', 'La Torre Eiffel fu costruita per l\'Esposizione Universale del 1889.'],
  ['de', 'Germania', 'Berlino', '🥨', 'brezel', 'Il Muro di Berlino divise la città in due dal 1961 al 1989.'],
  ['jp', 'Giappone', 'Tokyo', '🗻', 'monte Fuji', 'Il Giappone è formato da migliaia di isole.'],
  ['es', 'Spagna', 'Madrid', '💃', 'flamenco', 'In Spagna, oltre allo spagnolo, si parlano anche catalano, basco e galiziano.'],
  ['us', 'Stati Uniti', 'Washington', '🗽', 'Statua della Libertà', 'La Statua della Libertà fu un regalo della Francia agli Stati Uniti.'],
  ['ie', 'Irlanda', 'Dublino', '☘️', 'trifoglio', 'Il trifoglio è il simbolo dell\'Irlanda e del suo patrono, San Patrizio.'],
  ['nl', 'Paesi Bassi', 'Amsterdam', '🌷', 'tulipano', 'Circa un quarto dei Paesi Bassi si trova sotto il livello del mare.'],
  ['ch', 'Svizzera', 'Berna', '🏔️', 'montagne', 'La Svizzera ha quattro lingue nazionali, e una è l\'italiano.'],
  ['gr', 'Grecia', 'Atene', '🏛️', 'tempio greco', 'Le prime Olimpiadi moderne si tennero ad Atene nel 1896.'],
  ['cn', 'Cina', 'Pechino', '🐼', 'panda', 'La Grande Muraglia cinese è lunga migliaia di chilometri.'],
  ['br', 'Brasile', 'Brasilia', '⚽', 'pallone', 'La capitale del Brasile non è Rio de Janeiro ma Brasilia, costruita apposta e inaugurata nel 1960.'],
  ['in', 'India', 'Nuova Delhi', '🐅', 'tigre', 'La tigre del Bengala è l\'animale nazionale dell\'India.'],
  ['ca', 'Canada', 'Ottawa', '🍁', 'foglia d\'acero', 'La capitale del Canada è Ottawa, non Toronto.'],
  ['eg', 'Egitto', 'Il Cairo', '🐫', 'cammello', 'Le piramidi di Giza si trovano proprio vicino al Cairo.'],
  ['tr', 'Turchia', 'Ankara', '🧿', 'occhio portafortuna', 'La capitale della Turchia è Ankara, non Istanbul.'],
  ['be', 'Belgio', 'Bruxelles', '🍫', 'cioccolato', 'A Bruxelles hanno sede molte istituzioni dell\'Unione Europea.'],
  ['at', 'Austria', 'Vienna', '🎻', 'violino', 'Mozart nacque a Salisburgo, in Austria.'],
  ['se', 'Svezia', 'Stoccolma', '🫎', 'alce', 'Stoccolma è costruita su quattordici isole.'],
  ['no', 'Norvegia', 'Oslo', '🌞', 'sole di mezzanotte', 'D\'estate, nel nord della Norvegia, per settimane il sole non tramonta mai.'],
  ['dk', 'Danimarca', 'Copenaghen', '🧜', 'sirenetta', 'La bandiera danese è considerata la più antica ancora in uso.'],
  ['fi', 'Finlandia', 'Helsinki', '🧖', 'sauna', 'In Finlandia ci sono milioni di saune: sono quasi una per famiglia.'],
  ['pl', 'Polonia', 'Varsavia', '🎹', 'pianoforte', 'Marie Curie, due volte premio Nobel, nacque a Varsavia.'],
  ['hu', 'Ungheria', 'Budapest', '🌉', 'ponte', 'Budapest è nata dall\'unione delle città di Buda e Pest, sulle due rive del Danubio.'],
  ['ua', 'Ucraina', 'Kiev', '🌻', 'girasole', 'Il blu e il giallo della bandiera ucraina ricordano il cielo e i campi di grano.'],
];
// livello 1: bandiere uguali (solo le più facili); livello 2: bandiera ↔ simbolo; livello 3: bandiera ↔ capitale
const FACILI = ['it', 'fr', 'de', 'jp', 'us', 'br', 'ca', 'ch', 'gr', 'se'];
const BANDIERE = [
  ...BANDIERE_DATI.filter((b) => FACILI.includes(b[0])).map(([c, p, , , , f]) => [1, ...uguale(F(c, p)), `Questa è la bandiera: ${p}. ${f}`]),
  // l'alce (🫎) è una figura recente: non la usiamo dove serve una figura
  ...BANDIERE_DATI.filter((b) => !['se', 'dk', 'fi'].includes(b[0])).map(([c, p, , s, sn, f]) => [2, F(c, p), E(s, sn), f]),
  ...BANDIERE_DATI.map(([c, p, cap, , , f]) => [3, F(c, p), T(cap), f]),
];

const EN_DATI = [
  // livello, emoji, italiano, inglese, curiosità facoltativa
  [1, '🍎', 'mela', 'apple', ''],
  [1, '🐶', 'cane', 'dog', ''],
  [1, '🐱', 'gatto', 'cat', ''],
  [1, '☀️', 'sole', 'sun', ''],
  [1, '🌙', 'luna', 'moon', ''],
  [1, '🏠', 'casa', 'house', ''],
  [1, '🚗', 'macchina', 'car', ''],
  [1, '⭐', 'stella', 'star', ''],
  [1, '🐟', 'pesce', 'fish', 'Fish vuol dire sia "pesce" sia "pescare".'],
  [1, '🌳', 'albero', 'tree', ''],
  [1, '📚', 'libri', 'books', ''],
  [1, '⚽', 'pallone', 'ball', ''],
  [2, '🐦', 'uccellino', 'bird', ''],
  [2, '🍞', 'pane', 'bread', ''],
  [2, '💧', 'acqua', 'water', ''],
  [2, '🔑', 'chiave', 'key', 'Key vuol dire anche "tasto": i tasti della tastiera sono keys.'],
  [2, '🥛', 'latte', 'milk', ''],
  [2, '🌸', 'fiore', 'flower', ''],
  [2, '👟', 'scarpa', 'shoe', ''],
  [2, '🐴', 'cavallo', 'horse', ''],
  [2, '🧀', 'formaggio', 'cheese', 'Quando si fa una foto in inglese si dice "cheese", come noi diciamo "sorridi".'],
  [2, '🍰', 'torta', 'cake', ''],
  [2, '☂️', 'ombrello', 'umbrella', ''],
  [2, '🚲', 'bicicletta', 'bicycle', 'Gli inglesi la chiamano spesso anche bike.'],
  [3, '🦉', 'gufo', 'owl', ''],
  [3, '🐿️', 'scoiattolo', 'squirrel', 'Squirrel è una delle parole inglesi più difficili da pronunciare per noi italiani.'],
  [3, '🍑', 'pesca', 'peach', ''],
  [3, '🕯️', 'candela', 'candle', ''],
  [3, '🧤', 'guanti', 'gloves', ''],
  [3, '🐌', 'lumaca', 'snail', ''],
  [3, '⏰', 'sveglia', 'alarm clock', ''],
  [3, '🧲', 'calamita', 'magnet', ''],
  [3, '🐢', 'tartaruga', 'turtle', 'Turtle è la tartaruga di mare; quella di terra si chiama tortoise.'],
  [3, '🌈', 'arcobaleno', 'rainbow', 'Rainbow viene da rain, pioggia, e bow, arco: l\'arco della pioggia.'],
  [3, '🦔', 'riccio', 'hedgehog', ''],
  [3, '🍄', 'fungo', 'mushroom', ''],
  [3, '🦇', 'pipistrello', 'bat', 'Bat vuol dire sia pipistrello sia mazza da baseball.'],
];
// livello 1: due figure uguali, ma la voce dice la parola in inglese
const INGLESE = EN_DATI.map(([lv, e, it, en, extra]) => {
  const fatto = `In inglese ${it} si dice "${en}".${extra ? ' ' + extra : ''}`;
  const fig = { ...E(e, en), lang: 'en' };
  return lv === 1 ? [1, fig, fig, fatto] : [lv, E(e, it), EN(en, it), fatto];
});

const NUMERI = [
  [1, C('⭐', 1, 'stella'), N(1), 'Uno: il numero da cui partono tutti gli altri.'],
  [1, C('🍓', 2, 'fragole'), N(2), 'Abbiamo due occhi, due orecchie, due mani e due piedi.'],
  [1, C('🎈', 3, 'palloncini'), N(3), 'Il triangolo ha tre lati.'],
  [1, C('🐞', 4, 'coccinelle'), N(4), 'Cani, gatti e cavalli camminano su quattro zampe.'],
  [1, C('🍪', 5, 'biscotti'), N(5), 'Su ogni mano abbiamo cinque dita.'],
  [1, C('🐟', 6, 'pesciolini'), N(6), 'Gli insetti hanno sei zampe.'],
  [2, C('🌟', 7, 'stelline'), N(7), 'I colori dell\'arcobaleno sono sette, come i giorni della settimana.'],
  [2, C('🍒', 8, 'ciliegie'), N(8), 'Il ragno ha otto zampe, e anche il polpo ha otto braccia.'],
  [2, C('🦆', 9, 'paperelle'), N(9), 'Nove è l\'ultimo numero con una sola cifra.'],
  [2, X('2 + 3', 'due più tre'), N(5), 'Due più tre fa cinque, e anche tre più due: in un\'addizione l\'ordine non conta.'],
  [2, X('6 + 4', 'sei più quattro'), N(10), 'Le coppie di numeri che fanno dieci aiutano tantissimo nei calcoli a mente.'],
  [2, X('10 − 3', 'dieci meno tre'), N(7), 'Per fare dieci meno tre si può contare all\'indietro: nove, otto, sette.'],
  [2, X('2 × 4', 'due per quattro'), N(8), 'Moltiplicare per due vuol dire raddoppiare.'],
  [2, X('5 + 5 + 5', 'cinque più cinque più cinque'), N(15), 'Cinque più cinque più cinque è come tre per cinque.'],
  [3, X('7 × 8', 'sette per otto'), N(56), 'Trucco: 5, 6, 7, 8. Cioè 56 = 7 × 8!'],
  [3, X('9 × 6', 'nove per sei'), N(54), 'Nella tabellina del nove le cifre del risultato sommate fanno sempre nove: 5 + 4 = 9.'],
  [3, X('12 × 12', 'dodici per dodici'), N(144), 'Una dozzina di dozzine, cioè 144, si chiama "grossa".'],
  [3, X('13²', 'tredici al quadrato'), N(169), 'Il quadrato di un numero è il numero moltiplicato per sé stesso.'],
  [3, X('√81', 'radice quadrata di ottantuno'), N(9), 'La radice quadrata è il contrario del quadrato: nove per nove fa ottantuno.'],
  [3, X('XIV', 'quattordici in numeri romani'), N(14), 'I Romani non avevano un simbolo per lo zero.'],
  [3, X('MCM', 'millenovecento in numeri romani'), N(1900), 'M vale mille, C cento: CM vuol dire cento tolto a mille, cioè novecento.'],
  [3, X('2¹⁰', 'due alla decima'), N(1024), 'Per questo in informatica un kilobyte viene spesso contato come 1024 byte.'],
  [3, X('25% di 80', 'il venticinque per cento di ottanta'), N(20), 'Il 25 per cento è un quarto: un quarto di 80 fa 20.'],
  [3, X('1 + 2 + … + 10', 'la somma dei numeri da uno a dieci'), N(55), 'Si racconta che il matematico Gauss, da bambino, sommò i numeri da 1 a 100 in un attimo, formando coppie che fanno 101.'],
  [3, X('0,5', 'zero virgola cinque'), X('½', 'un mezzo'), 'Zero virgola cinque e un mezzo sono lo stesso numero scritto in due modi.'],
];

const SCIENZA = [
  [1, ...uguale(E('🌍', 'Terra')), 'La Terra è l\'unico pianeta che conosciamo dove c\'è la vita.'],
  [1, ...uguale(E('🌙', 'Luna')), 'Sulla Luna non c\'è vento: le impronte degli astronauti sono ancora lì.'],
  [1, ...uguale(E('🚀', 'razzo')), 'Il primo uomo a camminare sulla Luna fu Neil Armstrong, nel 1969.'],
  [1, ...uguale(E('🌋', 'vulcano')), 'Dentro i vulcani c\'è roccia fusa, chiamata magma.'],
  [1, ...uguale(E('🪐', 'Saturno')), 'Saturno è così leggero che, in una vasca gigantesca piena d\'acqua, galleggerebbe!'],
  [1, ...uguale(E('🔭', 'telescopio')), 'Galileo Galilei fu uno dei primi a guardare il cielo con il cannocchiale.'],
  [2, E('❄️', 'fiocco di neve'), E('⛄', 'pupazzo di neve'), 'I fiocchi di neve hanno quasi sempre sei punte.'],
  [2, E('⚡', 'elettricità'), E('💡', 'lampadina'), 'Thomas Edison rese la lampadina elettrica pratica e duratura.'],
  [2, E('🌋', 'vulcano'), E('🔥', 'fuoco'), 'La lava può superare i mille gradi.'],
  [2, E('🐝', 'ape'), E('🌸', 'fiore'), 'Le api portano il polline da un fiore all\'altro, e così nascono i frutti.'],
  [2, E('🌙', 'Luna'), E('🌊', 'mare'), 'Le maree sono causate soprattutto dall\'attrazione della Luna.'],
  [2, E('🌱', 'germoglio'), E('☀️', 'sole'), 'Le piante crescono grazie alla luce del Sole: si chiama fotosintesi.'],
  [2, E('👁️', 'occhio'), E('👓', 'occhiali'), 'Gli occhiali furono inventati in Italia, più di settecento anni fa.'],
  [3, T('Oro'), X('Au', 'A U'), 'Il simbolo dell\'oro, Au, viene dal latino aurum.'],
  [3, T('Argento'), X('Ag', 'A G'), 'Il simbolo dell\'argento, Ag, viene dal latino argentum.'],
  [3, T('Ferro'), X('Fe', 'F E'), 'Il simbolo del ferro, Fe, viene dal latino ferrum.'],
  [3, T('Sodio'), X('Na', 'N A'), 'Il sale da cucina è fatto di sodio e cloro.'],
  [3, T('Piombo'), X('Pb', 'P B'), 'Pb viene dal latino plumbum: da qui anche l\'inglese plumber, idraulico, perché i tubi erano di piombo.'],
  [3, T('Acqua'), X('H₂O', 'H 2 O'), 'Ogni molecola d\'acqua ha due atomi di idrogeno e uno di ossigeno.'],
  [3, T('Elio'), X('He', 'H E'), 'L\'elio è più leggero dell\'aria: per questo i palloncini volano.'],
  [3, T('Marte'), T('Il pianeta rosso'), 'Marte è rosso per la ruggine, cioè l\'ossido di ferro, che ricopre il suolo.'],
  [3, T('Giove'), T('Il pianeta più grande'), 'Dentro Giove ci starebbero più di mille pianeti come la Terra.'],
  [3, T('Mercurio'), T('Il più vicino al Sole'), 'Mercurio è il pianeta più vicino al Sole, e anche il più piccolo.'],
  [3, N(206), T('Le ossa di un adulto', 'le ossa di un adulto'), 'Un neonato ha circa 300 ossa: crescendo, alcune si saldano insieme.'],
  [3, T('Femore'), T('L\'osso più lungo', 'l\'osso più lungo'), 'Il femore, nella coscia, è l\'osso più lungo e robusto del corpo umano.'],
  [3, E('☀️', 'luce del sole'), T('8 minuti per arrivare', 'otto minuti per arrivare'), 'La luce del Sole impiega circa otto minuti per arrivare sulla Terra.'],
  [3, X('100 °C', 'cento gradi'), T('L\'acqua bolle', 'l\'acqua bolle'), 'In montagna l\'acqua bolle a meno di cento gradi, perché la pressione dell\'aria è più bassa.'],
];

// carte speciali (solo nella modalità a turno)
export const SPECIALI = [
  { id: 'sp-mescola', deck: 'speciali', lv: 0, special: 'mescola', a: E('🌀', 'mescolino'), b: E('🌀', 'mescolino'),
    fatto: 'Mescolino! Due carte coperte si scambiano di posto: occhi aperti!' },
  { id: 'sp-occhio', deck: 'speciali', lv: 0, special: 'occhio', a: E('👀', 'occhiolino'), b: E('👀', 'occhiolino'),
    fatto: 'Occhiolino! Chi l\'ha trovato può sbirciare due carte coperte sul suo telefono.' },
];

function prepara(deck, list) {
  return list.map(([lv, a, b, fatto], i) => ({ id: `${deck}-${i}`, deck, lv, a, b, fatto }));
}

export const COPPIE = [
  ...prepara('animali', ANIMALI),
  ...prepara('bandiere', BANDIERE),
  ...prepara('inglese', INGLESE),
  ...prepara('numeri', NUMERI),
  ...prepara('scienza', SCIENZA),
];

// chiave di una faccia: due coppie con una faccia uguale non vanno sullo stesso tavolo
export const chiave = (f) => `${f.k}:${f.v}:${f.n || ''}`;
