// Tutti i contenuti de Il Caveau. Per aggiungerne basta una riga nello stesso formato: i test controllano che sia ben fatta.
const righe = (t) => t.trim().split('\n').map((r) => r.split('|').map((x) => x.trim()));

// ---------- ENIGMI DEL CAVEAU ----------
// parola | indizio giusto/indizio sbagliato | … (cinque coppie)
export const ENIGMI = righe(`
PONTE|levatoio/scorrevole|dentista/oculista|sospiri/lacrime|Messina/Trapani|comando/consiglio
CHIAVE|inglese/francese|volta/colonna|sol/si|serratura/maniglia|parola/frase
CORONA|Svezia/Finlandia|dente/unghia|spine/petali|alloro/basilico|regina/cuoca
LUNA|park/garden|marea/corrente|lupo/orso|mezza/doppia|miele/zucchero
PESCE|palla/cubo|aprile/maggio|spada/pugnale|rosso/viola|acquario/voliera
TAVOLA|elementi/ingredienti|surf/sci|calda/tiepida|rotonda/quadrata|apparecchiare/parcheggiare
CAMPO|santo/beato|fiori/foglie|minato/esplosivo|calcio/nuoto|grano/farina
CARTA|forbici/martello|credito/prestito|identità/personalità|geografica/algebrica|igienica/sanitaria
PUNTO|croce/stella|nero/grigio|fuga/rincorsa|vista/udito|interrogativo/curioso
TESTA|moro/biondo|coda/zampa|serie/puntata|croce/cuore|emicrania/febbre
MANO|vernice/tappezzeria|poker/scacchi|seconda/terza|bagaglio/biglietto|stretta/larga
BANCO|blackjack/tombola|nebbia/pioggia|prova/sfida|pesci/uccelli|scuola/ufficio
LETTO|castello/palazzo|fiume/lago|divano/sedia|matrimoniale/sentimentale|camera/cucina
OCCHIO|bue/toro|ciclone/terremoto|cuore/fegato|dente/naso|lince/volpe
PIEDE|porco/mucca|guerra/pace|pollice/ditale|libero/occupato|atleta/pilota
CANE|caldo/freddo|sciolto/legato|guardia/soldato|pastore/contadino|gatto/criceto
ACQUA|cheta/muta|santa/martire|rose/viole|bocca/naso|frizzante/pungente
FERRO|polso/gomito|golf/tennis|battuto/picchiato|cavallo/asino|stiro/piega
VENTO|rosa/giglio|favore/cortesia|via/strada|poppa/coppa|mulino/frantoio
NOTTE|mille/cento|consiglio/suggerimento|bianca/grigia|camicia/giacca|buona/cattiva
SCALA|reale/nobile|Milano/Torino|Richter/Newton|antincendio/antifurto|mobile/fissa
PALLA|lardo/burro|vetro/specchio|cannone/fucile|neve/grandine|canestro/tappeto
STELLA|cinema/ufficio|alpina/collinare|sceriffo/cowboy|mare/fiume|cometa/meteora
CUORE|carciofo/finocchio|De Amicis/Collodi|solitario/affollato|picche/bastoni|battito/ronzio
PANE|azzimo/amaro|zucchero/cannella|denti/gengive|vino/birra|burro/senape
FUOCO|amico/cugino|paglia/cotone|Sant'Antonio/San Giuseppe|artificio/inganno|vigile/guardia
TEMPO|denaro/gioiello|supplementare/complementare|libero/prigioniero|macchina/bicicletta|perso/smarrito
MARE|morto/malato|goccia/briciola|lupo/volpe|frutti/ortaggi|mosso/spostato
PORTA|Portese/Genovese|santa/beata|fortuna/sventura|calcio/pallavolo|blindata/corazzata
LATTE|ginocchia/caviglie|via/piazza|dente/osso|mandorla/castagna|cioccolato/caramello
RETE|letto/armadio|ragno/formica|pesca/caccia|Internet/fax|gol/fallo
LIBRO|paga/stipendio|giungla/foresta|aperto/spalancato|testo/pretesto|giallo/arancione
CAPPELLO|fungo/tartufo|Borsalino/Ferrari|mago/giocoliere|cilindro/cubo|paglia/fieno
OMBRA|dubbio/certezza|cinese/giapponese|Peter Pan/Pinocchio|luce/rumore|ombrellone/sdraio
NASO|Cleopatra/Nefertiti|clown/domatore|Cyrano/D'Artagnan|raffreddore/mal di schiena|Pinocchio/Geppetto
RE|nudo/vestito|scacchi/dama|Magi/Maghi|leone/tigre|Artù/Lancillotto
SALE|statua/quadro|zucca/melone|Trapani/Cuneo|pizzico/morso|pepe/cumino
DOLCE|acqua/aria|metà/quarto|vita/nascita|compagnia/solitudine|casa/villa
NEVE|albume/tuorlo|gatto/topo|bianca/candida|valanga/frana|pupazzo/burattino
`).map(([parola, ...c]) => ({ parola, coppie: c.map((x) => x.split('/')) }));

// ---------- ALTA TENSIONE ----------
// consegna | risposte buone | risposte elettriche (ne esce una sola)
export const TENSIONE = righe(`
Tocca solo capoluoghi di regione|Ancona, Campobasso, Potenza, Perugia, L'Aquila, Trieste, Cagliari, Catanzaro, Aosta, Bari, Genova|Pescara, Salerno, Rimini, Verona
Tocca solo paesi dell'Unione Europea|Malta, Cipro, Estonia, Irlanda, Croazia, Romania, Portogallo, Svezia, Austria, Lussemburgo|Norvegia, Svizzera, Islanda, Serbia
Tocca solo film d'animazione Disney o Pixar|Aladdin, Bambi, Cenerentola, Dumbo, Frozen, Ratatouille, Mulan, Up, Hercules, Coco|Shrek, Madagascar, Anastasia, Kung Fu Panda
Tocca solo mammiferi|Balena, Pipistrello, Ornitorinco, Delfino, Riccio, Foca, Canguro, Koala, Talpa, Lontra|Pinguino, Squalo, Coccodrillo, Struzzo
Tocca solo opere di Giuseppe Verdi|Aida, Nabucco, La traviata, Rigoletto, Il trovatore, Otello, Falstaff, Macbeth, Ernani, Don Carlo|Tosca, Carmen, Norma, Turandot
Tocca solo formaggi italiani|Asiago, Taleggio, Fontina, Gorgonzola, Provolone, Montasio, Castelmagno, Scamorza, Robiola, Bitto|Brie, Feta, Gruyère, Cheddar
Tocca solo formati di pasta|Paccheri, Orecchiette, Fusilli, Trofie, Bucatini, Rigatoni, Farfalle, Ziti, Pici, Strozzapreti|Panzerotti, Arancini, Cantucci, Friselle
Tocca solo elementi chimici|Elio, Neon, Ferro, Zolfo, Calcio, Iodio, Litio, Zinco, Argento, Carbonio|Ottone, Bronzo, Acciaio, Ghisa
Tocca solo strumenti a corda|Violino, Arpa, Chitarra, Mandolino, Liuto, Contrabbasso, Ukulele, Banjo, Viola, Cetra|Oboe, Fagotto, Ocarina, Tuba
Tocca solo personaggi dei Promessi sposi|Renzo, Lucia, Don Abbondio, Perpetua, Agnese, Don Rodrigo, L'Innominato, Fra Cristoforo, Azzeccagarbugli, Gertrude|Beatrice, Angelica, Mirandolina, Mazzarò
Tocca solo città che si affacciano sul mare|Napoli, Genova, Bari, Ancona, Trieste, Livorno, Taranto, Palermo, Rimini, La Spezia|Bologna, Perugia, Caserta, Padova
Tocca solo canzoni di Lucio Battisti|Emozioni, Il mio canto libero, I giardini di marzo, La canzone del sole, Ancora tu, Una donna per amico, Un'avventura, Con il nastro rosa, Dieci ragazze, Balla Linda|Azzurro, Caruso, Napule è, Albachiara
Tocca solo canzoni napoletane|'O sole mio, Funiculì funiculà, Torna a Surriento, 'O surdato 'nnammurato, Malafemmena, Reginella, Era de maggio, Santa Lucia, Maruzzella, Tammurriata nera|Nel blu dipinto di blu, Romagna mia, Arrivederci Roma, O mia bela Madunina
Tocca solo film con Totò|Miseria e nobiltà, I soliti ignoti, La banda degli onesti, Uccellacci e uccellini, Guardie e ladri, Totòtruffa 62, L'oro di Napoli, Signori si nasce, I due marescialli, Totò a colori|Ricomincio da tre, Il sorpasso, La dolce vita, Amici miei
Tocca solo ossa del corpo umano|Femore, Tibia, Perone, Omero, Ulna, Radio, Scapola, Clavicola, Sterno, Rotula|Tricipite, Aorta, Trachea, Milza
Tocca solo monumenti di Roma|Colosseo, Pantheon, Fontana di Trevi, Ara Pacis, Castel Sant'Angelo, Bocca della Verità, Altare della Patria, Arco di Costantino, Colonna Traiana, Terme di Caracalla|Mole Antonelliana, Maschio Angioino, Ponte Vecchio, Palazzo Te
Tocca solo isole italiane|Ischia, Capri, Procida, Lipari, Ustica, Pantelleria, Giglio, Elba, Burano, Stromboli|Corfù, Minorca, Gozo, Mykonos
Tocca solo fiumi che scorrono in Italia|Po, Adige, Tevere, Arno, Volturno, Piave, Ticino, Garigliano, Ofanto, Tagliamento|Senna, Loira, Tago, Tamigi
Tocca solo capitali di Stato|Lima, Oslo, Nairobi, Ottawa, Canberra, Ankara, Brasilia, Rabat, Hanoi, Vienna|Sydney, Istanbul, Toronto, Zurigo
Tocca solo divinità greche|Zeus, Era, Atena, Apollo, Artemide, Ermes, Ares, Afrodite, Efesto, Dioniso|Thor, Anubi, Odino, Iside
Tocca solo balli|Tango, Valzer, Salsa, Mazurka, Rumba, Polka, Tarantella, Samba, Bachata, Charleston|Judo, Karaoke, Origami, Sumo
Tocca solo frutti|Mango, Papaya, Litchi, Nespola, Melagrana, Fico, Cachi, Ribes, Kiwi, Cedro|Topinambur, Zenzero, Rapanello, Scalogno
Tocca solo parole della fotografia|Obiettivo, Otturatore, Diaframma, Mirino, Sensore, Esposimetro, Flash, Treppiede, Messa a fuoco, Pellicola|Carburatore, Pistone, Spinterogeno, Frizione
Tocca solo pittori|Caravaggio, Giotto, Botticelli, Raffaello, Tiziano, Modigliani, Monet, Van Gogh, Picasso, Klimt|Puccini, Leopardi, Palladio, Verga
Tocca solo segni zodiacali|Ariete, Toro, Gemelli, Cancro, Leone, Vergine, Bilancia, Scorpione, Sagittario, Acquario, Pesci|Aquila, Delfino, Orsa, Lupo
Tocca solo imperatori romani|Augusto, Nerone, Tiberio, Caligola, Claudio, Vespasiano, Tito, Traiano, Adriano, Marco Aurelio|Cicerone, Spartaco, Annibale, Virgilio
Tocca solo dolci campani|Babà, Pastiera, Sfogliatella, Struffoli, Roccocò, Zeppola, Mustacciuolo, Migliaccio, Delizia al limone, Torta caprese|Cannolo, Pandoro, Tiramisù, Panforte
Tocca solo parole che si leggono uguali al contrario|Anna, Otto, Osso, Radar, Ingegni, Kayak, Ossesso, Ala, Oro, Esose|Casa, Treno, Ruota, Sasso
`).map(([titolo, buone, male]) => ({ titolo, buone: buone.split(', '), male: male.split(', ') }));

// ---------- LE QUATTRO PORTE ----------
// domanda | quattro porte | voce=numero della porta giusta (da 1 a 4)
export const PORTE = righe(`
In quale stagione cade?|Primavera, Estate, Autunno, Inverno|Ferragosto=2; Il giorno più corto dell'anno=4; Halloween=3; San Valentino=4; La notte di San Lorenzo=2; La festa della mamma=1; La vendemmia=3; Il primo maggio=1
Chi l'ha scritto?|Dante, Leopardi, Pascoli, Ungaretti|L'infinito=2; La cavallina storna=3; Vita nova=1; Soldati=4; A Silvia=2; X agosto=3; San Martino del Carso=4; De vulgari eloquentia=1
In quale regione si trova?|Campania, Sicilia, Toscana, Veneto|La Reggia di Caserta=1; La Valle dei Templi=2; Siena=3; Burano=4; Amalfi=1; L'Etna=2; L'Arena di Verona=4; La Galleria degli Uffizi=3
Chi è l'autore?|Leonardo, Michelangelo, Raffaello, Caravaggio|La Scuola di Atene=3; Il Cenacolo=1; Canestra di frutta=4; Il Giudizio universale=2; La dama con l'ermellino=1; La vocazione di san Matteo=4; Il David di marmo a Firenze, Galleria dell'Accademia=2; La Madonna Sistina=3
In quale continente si trova?|Africa, Asia, America, Oceania|Il Nepal=2; Le Fiji=4; Il Madagascar=1; Il Perù=3; La Mongolia=2; Cuba=3; La Nuova Zelanda=4; Il Kenya=1
Chi la canta?|Battisti, De André, Dalla, Pino Daniele|Bocca di rosa=2; Caruso=3; Quanno chiove=4; Emozioni=1; Il pescatore=2; 4 marzo 1943=3; Napule è=4; La canzone del sole=1
Di quale pianeta si parla?|Mercurio, Marte, Giove, Saturno|Il più grande=3; Ha gli anelli più vistosi=4; Il più vicino al Sole=1; Il pianeta rosso=2; Ha la Grande Macchia Rossa=3; Il suo anno dura 88 giorni=1; Le sue lune sono Fobos e Deimos=2; La sua luna più grande è Titano=4
In quale secolo è successo?|Nel '400, Nel '500, Nel '700, Nel '900|La Rivoluzione francese=3; Colombo arriva in America=1; L'affondamento del Titanic=4; Michelangelo dipinge la volta della Sistina=2; La caduta di Costantinopoli=1; L'uomo sulla Luna=4; L'indipendenza degli Stati Uniti=3; La riforma di Lutero=2
Chi è il protagonista?|Totò, Massimo Troisi, Alberto Sordi, Roberto Benigni|La vita è bella=4; Il postino=2; Un americano a Roma=3; Miseria e nobiltà=1; Ricomincio da tre=2; Il marchese del Grillo=3; Johnny Stecchino=4; La banda degli onesti=1
Che animale è?|Mammifero, Uccello, Rettile, Pesce|Il cavalluccio marino=4; Il pinguino=2; L'orca=1; L'iguana=3; Il pipistrello=1; Lo squalo=4; La tartaruga=3; Lo struzzo=2
Che lingua è?|Spagnolo, Francese, Tedesco, Portoghese|Obrigado=4; Danke=3; Mariposa=1; Fenêtre=2; Saudade=4; Milch=3; Merci=2; Gracias=1
Di chi è il mestiere?|Cuoco, Falegname, Sarto, Fotografo|La pialla=2; Il ditale=3; Il mestolo=1; Il diaframma=4; L'imbastitura=3; La frusta=1; Il tornio per il legno=2; L'esposimetro=4
A chi lo colleghi?|Galileo, Newton, Einstein, Marconi|La mela che cade=2; La relatività=3; La radio=4; «Eppur si muove»=1; E = mc²=3; I satelliti di Giove=1; La gravitazione universale=2; Il telegrafo senza fili=4
Da quale fiaba arriva?|Cenerentola, Biancaneve, Cappuccetto Rosso, Pinocchio|Mangiafuoco=4; I sette nani=2; La scarpetta=1; Il cestino per la nonna=3; Il Paese dei Balocchi=4; Lo specchio delle brame=2; La zucca diventa carrozza=1; «Che bocca grande che hai!»=3
Quanti sono?|4, 7, 11, 12|I mesi dell'anno=4; I calciatori in campo per squadra=3; I re di Roma nella tradizione=2; Gli evangelisti=1; 5 più 6=3; Le uova in una dozzina=4; Le meraviglie del mondo antico=2; I punti cardinali=1
Di quale città è tipico?|Napoli, Milano, Roma, Genova|Il pesto=4; Il panettone=2; I saltimbocca=3; La sfogliatella=1; La cassoeula=2; I pansoti=4; La cacio e pepe=3; Il casatiello=1
`).map(([titolo, porte, voci]) => ({ titolo, porte: porte.split(', '), voci: voci.split('; ').map((v) => { const k = v.lastIndexOf('='); return [v.slice(0, k), Number(v.slice(k + 1)) - 1]; }) }));

// ---------- TRE INDIZI ----------
// indizio difficile | medio | facile | soluzione | tre alternative
export const INDIZI = righe(`
Ha quattro facce|Attira turisti da tutto il mondo|È la tomba di un faraone|La piramide|Il dado|L'obelisco|La Sfinge
Ha le lancette ma non cuce|Suona anche se non è uno strumento|Ti butta giù dal letto|La sveglia|La bussola|Il metronomo|Il campanello
Si apre quando gli altri si chiudono in casa|Ha le stecche|Si dimentica sempre nei locali|L'ombrello|Il ventaglio|La tenda|Il biliardo
Ha i denti ma non morde|Sta spesso in bagno|Serve ai capelli|Il pettine|La sega|La cerniera|Lo spazzolino
Ha un collo ma non ha la testa|Spesso finisce in cantina|Contiene il vino|La bottiglia|La camicia|Il violino|La giraffa
È nera quando è pulita|Sta in classe|Ci si scrive col gesso|La lavagna|La cattedra|La seppia|L'inchiostro
Ha radici ma non è una pianta|Il dentista lo conosce bene|Quando cade porta la monetina|Il dente|Il capello|Il numero|L'osso
Gira tutto il giorno senza stancarsi|Ha due poli|Ci abitiamo sopra|La Terra|Il Sole|La giostra|La calamita
Nacque a Vinci|Scriveva al contrario|Dipinse la Gioconda|Leonardo|Galileo|Michelangelo|Donatello
Ha otto braccia|Cambia colore|Ha l'inchiostro ma non scrive|Il polpo|Il ragno|Il camaleonte|La medusa
Era regina|Fece innamorare Cesare e Antonio|Regnò in Egitto|Cleopatra|Didone|Nefertiti|Elena di Troia
Ha il becco ma non è un uccello|Borbotta ogni mattina|Fa il caffè|La moka|La teiera|L'ornitorinco|La gru
È alta 330 metri|Doveva essere smontata dopo vent'anni|Sta a Parigi|La Torre Eiffel|Il Big Ben|La Mole Antonelliana|L'Arco di Trionfo
Ha sette vite, dicono|Fa le fusa|Insegue i topi|Il gatto|Il leone|La civetta|Il cane
Si rompe anche solo nominandolo|È d'oro, secondo un proverbio|In biblioteca è obbligatorio|Il silenzio|Il vetro|Il record|Il segreto
Ha un letto ma non dorme|Ha una foce|Attraversa Roma|Il Tevere|Il Po|L'albergo|Il Tirreno
È nata a Napoli|È tonda|Una porta il nome della regina Margherita|La pizza|La pastiera|La luna|La sfogliatella
Naviga nel deserto|Ha le gobbe|Può stare giorni senza bere|Il cammello|Lo struzzo|Lo scorpione|Il serpente
Si alza senza gambe|Lo fanno gli uccelli e i piloti|Si prenota in aeroporto|Il volo|Il vento|Il sipario|Il sole
Ha i tasti ma non ha serrature|Ne ha 88|È a coda o verticale|Il pianoforte|Il computer|La fisarmonica|Il telecomando
Era di legno|Diceva le bugie|Gli cresceva il naso|Pinocchio|Geppetto|Il cavallo di Troia|Cyrano
Ha le ali ma vola di notte|Dorme a testa in giù|È il mammifero dei vampiri|Il pipistrello|Il gufo|La falena|La civetta
È sempre in mezzo al mare|Ha le coste intorno|Robinson Crusoe ne sa qualcosa|L'isola|La nave|Il faro|La balena
Scoppia senza fare danni|Si gonfia|Vola alle feste dei bambini|Il palloncino|La risata|La bolla di sapone|La mongolfiera
Ha le foglie ma non è un albero|Fa piangere chi la taglia|Si mette nel soffritto|La cipolla|Il carciofo|Il libro|Il prezzemolo
Porta la corona ma non regna|Canta presto|Sveglia il pollaio|Il gallo|Il pavone|Il dente|L'usignolo
Ti imita senza parlare|Romperlo porterebbe sette anni di guai|Ci guardi la tua faccia|Lo specchio|Il pappagallo|Il mimo|L'ombra
Più è grande e meno si vede|Arriva quando salta la corrente|Fa paura ai bambini|Il buio|La nebbia|Il fantasma|Il silenzio
Ha i gradi ma non è un militare|Si usa quando stai male|Misura la febbre|Il termometro|Il goniometro|Il capitano|Il vino
Ha le ruote ma cammina in cielo… per gioco|Si vede da lontano al luna park|Gira lenta con le cabine|La ruota panoramica|L'aereo|Le montagne russe|La giostra dei cavalli
Ha perso un braccio, anzi due|È una dea di marmo|Abita al Louvre|La Venere di Milo|La Pietà|La Gioconda|Il David
Si mangia con il dito nell'occhio… o quasi|Ha un buco in mezzo|È il dolce preferito di Homer Simpson|La ciambella|Il krapfen|Il babà|Il cannolo
Ha un cuore tenero e le spine|È un ortaggio|A Roma si fa alla giudia|Il carciofo|L'asparago|Il cactus|La rosa
Cammina con la casa sulle spalle|Lascia una scia|È famosa per la lentezza|La lumaca|La tartaruga|Il paguro|Il campeggiatore
Arriva una volta l'anno di notte|Vola su una scopa|Porta dolci o carbone|La Befana|Babbo Natale|La strega di Biancaneve|Il topolino dei denti
Corre ma non ha gambe|Esce dal rubinetto|È fatta di idrogeno e ossigeno|L'acqua|La voce|Il treno|Il gas
`).map(([a, b, c, ok, ...no]) => ({ indizi: [a, b, c], ok, no }));

// ---------- LE SEI CASSETTE ----------
// categoria | domanda | risposta giusta | tre sbagliate
export const CASSETTE = righe(`
Geografia|Qual è la capitale della Nuova Zelanda?|Wellington|Auckland|Christchurch|Canberra
Geografia|Quale fiume bagna Vienna e Budapest?|Danubio|Reno|Elba|Vistola
Geografia|Quale Stato confina con la Spagna sui Pirenei, oltre alla Francia?|Andorra|Monaco|San Marino|Lussemburgo
Geografia|Qual è il lago più profondo del mondo?|Bajkal|Tanganica|Superiore|Vittoria
Geografia|In quale Paese si trova Machu Picchu?|Perù|Bolivia|Messico|Cile
Geografia|Quale stretto separa l'Europa dall'Africa?|Gibilterra|Bering|Bosforo|Magellano
Geografia|Qual è la regione italiana con meno abitanti?|Valle d'Aosta|Molise|Basilicata|Umbria
Geografia|Di quale Stato è capitale Reykjavík?|Islanda|Finlandia|Groenlandia|Estonia
Geografia|Quale mare bagna la costa di Rimini?|Adriatico|Tirreno|Ionio|Ligure
Storia|In che anno fu proclamato il Regno d'Italia?|1861|1848|1870|1815
Storia|In quale isola morì Napoleone?|Sant'Elena|Elba|Corsica|Malta
Storia|Chi guidò la spedizione dei Mille?|Garibaldi|Cavour|Mazzini|Vittorio Emanuele II
Storia|In che anno gli italiani votarono tra monarchia e repubblica?|1946|1943|1948|1950
Storia|Quale eruzione distrusse Pompei?|Quella del Vesuvio, nel 79 d.C.|Quella dell'Etna, nel 79 d.C.|Quella del Vesuvio, nel 410 d.C.|Quella dello Stromboli, nel 27 a.C.
Storia|Quale città fu divisa da un muro dal 1961 al 1989?|Berlino|Vienna|Praga|Varsavia
Storia|Con quali animali Annibale attraversò le Alpi?|Elefanti|Cammelli|Leoni|Bufali
Storia|Chi era il sovrano francese detto «Re Sole»?|Luigi XIV|Luigi XVI|Enrico IV|Carlo Magno
Storia|Quale antico popolo fondò Cartagine?|I Fenici|I Greci|Gli Egizi|Gli Etruschi
Scienza|Quale vitamina produciamo grazie al sole?|Vitamina D|Vitamina C|Vitamina A|Vitamina K
Scienza|Qual è il simbolo chimico del ferro?|Fe|Fr|Ir|F
Scienza|Quale gas è il più abbondante nell'aria?|Azoto|Ossigeno|Anidride carbonica|Argon
Scienza|Qual è l'osso più lungo del corpo umano?|Femore|Tibia|Omero|Colonna vertebrale
Scienza|Quanto impiega circa la luce del Sole ad arrivare sulla Terra?|8 minuti|8 secondi|8 ore|1 giorno
Scienza|Quale scala misura l'acidità?|pH|Richter|Mohs|Beaufort
Scienza|Quanti denti permanenti ha di solito un adulto, compresi quelli del giudizio?|32|28|30|36
Scienza|Qual è il materiale naturale più duro?|Diamante|Quarzo|Granito|Rubino
Scienza|Come si chiama la scienza che studia i terremoti?|Sismologia|Geometria|Speleologia|Meteorologia
Arte e libri|Chi ha dipinto «La notte stellata»?|Vincent van Gogh|Claude Monet|Paul Gauguin|Salvador Dalí
Arte e libri|Chi ha scritto «Il nome della rosa»?|Umberto Eco|Italo Calvino|Alberto Moravia|Primo Levi
Arte e libri|In quale città si trova «Guernica» di Picasso?|Madrid|Barcellona|Parigi|New York
Arte e libri|Chi ha creato il commissario Montalbano?|Andrea Camilleri|Leonardo Sciascia|Gianrico Carofiglio|Maurizio de Giovanni
Arte e libri|Chi accompagna Dante nell'Inferno?|Virgilio|Beatrice|Omero|San Bernardo
Arte e libri|Chi ha scolpito «Apollo e Dafne»?|Gian Lorenzo Bernini|Michelangelo|Antonio Canova|Donatello
Arte e libri|Chi ha scritto «Moby Dick»?|Herman Melville|Ernest Hemingway|Jules Verne|Robert Louis Stevenson
Arte e libri|Chi ha progettato la cupola del Duomo di Firenze?|Brunelleschi|Bramante|Giotto|Palladio
Arte e libri|Dove si trova il «Cristo velato»?|Napoli|Roma|Firenze|Venezia
Cinema e TV|Chi ha diretto «La dolce vita»?|Federico Fellini|Vittorio De Sica|Luchino Visconti|Sergio Leone
Cinema e TV|Chi ha composto le musiche di «Il buono, il brutto, il cattivo»?|Ennio Morricone|Nino Rota|Nicola Piovani|Ludovico Einaudi
Cinema e TV|In «Titanic», chi interpreta Jack?|Leonardo DiCaprio|Brad Pitt|Johnny Depp|Matt Damon
Cinema e TV|Qual è il vero nome di Batman?|Bruce Wayne|Clark Kent|Peter Parker|Tony Stark
Cinema e TV|In quale saga compare Darth Vader?|Star Wars|Star Trek|Matrix|Dune
Cinema e TV|Chi è il regista di «Nuovo Cinema Paradiso»?|Giuseppe Tornatore|Gabriele Salvatores|Paolo Sorrentino|Nanni Moretti
Cinema e TV|Chi recita in «La ciociara», premiata con l'Oscar?|Sophia Loren|Anna Magnani|Gina Lollobrigida|Claudia Cardinale
Cinema e TV|In «Jurassic Park» da dove ricavano il DNA dei dinosauri?|Da zanzare nell'ambra|Da uova congelate|Da ossa fossili|Da lucertole giganti
Cinema e TV|Di che colore è la pillola che Neo sceglie in «Matrix»?|Rossa|Blu|Verde|Bianca
Musica|Chi cantava nei Queen?|Freddie Mercury|David Bowie|Mick Jagger|Elton John
Musica|Chi ha composto il «Guglielmo Tell»?|Gioachino Rossini|Gaetano Donizetti|Giacomo Puccini|Vincenzo Bellini
Musica|Quante corde ha un violino?|4|5|6|3
Musica|Da quale città venivano i Beatles?|Liverpool|Londra|Manchester|Dublino
Musica|Quale compositore continuò a scrivere musica da sordo?|Beethoven|Mozart|Bach|Chopin
Musica|Chi ha cantato «Nel blu dipinto di blu»?|Domenico Modugno|Adriano Celentano|Claudio Villa|Renato Carosone
Musica|Quale nota viene dopo il fa?|Sol|Mi|La|Re
Musica|A quale famiglia di strumenti appartiene il sassofono?|Fiati|Archi|Percussioni|Corde pizzicate
Musica|Chi è l'autore di «Azzurro», cantata da Celentano?|Paolo Conte|Gino Paoli|Lucio Dalla|Luigi Tenco
Sport|In quale sport si usa il volano?|Badminton|Squash|Cricket|Tennis
Sport|Quanto è lunga una maratona?|42,195 km|40 km|50 km|21,097 km
Sport|Di che colore è la maglia del primo al Giro d'Italia?|Rosa|Gialla|Azzurra|Verde
Sport|In quale città si giocano gli Internazionali d'Italia di tennis?|Roma|Milano|Torino|Napoli
Sport|Quanti punti vale una meta nel rugby a 15?|5|3|7|6
Sport|Con quale squadra Maradona vinse lo scudetto in Italia?|Napoli|Juventus|Inter|Roma
Sport|Ogni quanti anni si tengono le Olimpiadi estive?|4|2|3|5
Sport|Chi detiene il record mondiale dei 100 metri con 9 secondi e 58?|Usain Bolt|Carl Lewis|Marcell Jacobs|Tyson Gay
Sport|In quale disciplina è stata campionessa Federica Pellegrini?|Nuoto|Scherma|Sci|Atletica
Cucina|Quale spezia dà il giallo al risotto alla milanese?|Zafferano|Curcuma|Curry|Paprica
Cucina|Con quale latte si fa la mozzarella di bufala campana?|Di bufala|Di mucca|Di capra|Di pecora
Cucina|Qual è l'ingrediente base dell'hummus?|Ceci|Lenticchie|Fave|Fagioli
Cucina|Quale salume si usa nella vera carbonara?|Guanciale|Prosciutto cotto|Speck|Salame
Cucina|Da quale regione viene la 'nduja?|Calabria|Puglia|Sicilia|Abruzzo
Cucina|Con che cosa si prepara il fumetto?|Lische e teste di pesce|Ossa di manzo|Bucce di verdura|Gusci d'uovo
Cucina|Con quale frutto si fa il sidro?|Mela|Uva|Pesca|Ciliegia
Cucina|Quale frutto secco c'è nel pesto alla genovese?|Pinoli|Nocciole|Arachidi|Mandorle
Cucina|Di quale Paese è tipica la paella?|Spagna|Messico|Portogallo|Argentina
Natura|Qual è l'animale terrestre più veloce?|Ghepardo|Leone|Antilope|Cavallo
Natura|Come si chiama il piccolo del cervo?|Cerbiatto|Puledro|Agnello|Leprotto
Natura|Quale insetto produce la seta?|Baco da seta|Ape|Libellula|Cicala
Natura|Da quale albero vengono le ghiande?|Quercia|Castagno|Faggio|Pino
Natura|Qual è l'uccello più grande del mondo?|Struzzo|Condor|Aquila reale|Albatro
Natura|Quale animale ha le impronte simili a quelle umane e mangia eucalipto?|Koala|Panda|Bradipo|Scimmia ragno
Natura|Quante zampe hanno gli insetti?|6|8|4|10
Natura|Come si chiama il letargo degli animali in inverno, in termini scientifici?|Ibernazione|Migrazione|Metamorfosi|Fotosintesi
Natura|Quale di questi animali dorme spesso in piedi?|Cavallo|Cane|Orso|Coniglio
Parole|Qual è il plurale di «uovo»?|Uova|Uovi|Uove|Ovi
Parole|Che cosa significa «effimero»?|Che dura poco|Che pesa molto|Che brilla|Che non si rompe
Parole|Qual è il contrario di «prolisso»?|Conciso|Lento|Allegro|Noioso
Parole|Come si chiama chi colleziona francobolli?|Filatelico|Numismatico|Bibliofilo|Enologo
Parole|Che cosa studia l'enologia?|Il vino|Le api|Le epoche storiche|Le rocce
Parole|Quale di queste parole è scritta correttamente?|Accelerare|Accellerare|Acelerare|Accelerrare
Parole|«Chi dorme non piglia…» che cosa?|Pesci|Sonno|Mosche|Freddo
Parole|Che cosa vuol dire «ubiquo»?|Presente ovunque|Molto antico|Inclinato|Silenzioso
Parole|Da quale lingua arriva la parola «spaghetti» usata in inglese?|Italiano|Francese|Spagnolo|Latino
`).map(([cat, q, ok, ...no]) => ({ cat, q, ok, no }));

// ---------- LA MICCIA: domande lampo (oltre a quelle qui sopra in versione facile) ----------
export const LAMPO = righe(`
Di che colore è lo zaffiro più comune?|Blu|Rosso|Verde|Giallo
Quanti minuti ci sono in due ore?|120|100|200|90
Quale mese viene prima di agosto?|Luglio|Giugno|Settembre|Maggio
Il maschio della pecora è…|L'ariete|Il caprone|Il bue|Il vitello
Quanto fa 7 per 8?|56|54|48|63
Quanto fa 9 per 6?|54|56|45|63
La metà di 90?|45|40|50|35
Il doppio di 35?|70|65|75|60
Quante corde ha il basso elettrico classico?|4|6|5|3
Chi è il fratello di Romolo?|Remo|Numa|Enea|Ascanio
Qual è la capitale della Francia?|Parigi|Lione|Marsiglia|Nizza
Qual è la capitale del Portogallo?|Lisbona|Porto|Madrid|Faro
Qual è la capitale della Grecia?|Atene|Sparta|Salonicco|Creta
Qual è la capitale della Polonia?|Varsavia|Cracovia|Praga|Danzica
Il contrario di «sempre»?|Mai|Spesso|Forse|Ancora
Quante lettere ha l'alfabeto italiano?|21|26|24|20
Il latte diventa formaggio grazie al…|Caglio|Lievito|Miele|Limone
Chi vive nell'alveare?|Le api|Le formiche|Le cicale|Le talpe
Come si chiama la casa degli eschimesi fatta di neve?|Igloo|Tepee|Trullo|Yurta
Che cosa misura il barometro?|La pressione|La velocità|Il peso|La luce
Di che nazionalità era Mozart?|Austriaco|Italiano|Francese|Polacco
In quale città c'è la Mole Antonelliana?|Torino|Milano|Genova|Bergamo
In quale città c'è il Maschio Angioino?|Napoli|Palermo|Bari|Salerno
Quanti giorni ha settembre?|30|31|28|29
Quale animale è detto «il re della savana»?|Leone|Elefante|Tigre|Giraffa
Chi dipinse la «Nascita di Venere»?|Botticelli|Tiziano|Giotto|Raffaello
Con che cosa si fa il vino?|Uva|Mele|Orzo|Riso
Quante ruote ha un triciclo?|3|2|4|1
Come si chiama la moglie di Ulisse?|Penelope|Circe|Elena|Calipso
Quale pianeta viene dopo la Terra?|Marte|Venere|Giove|Mercurio
Quanti anni ha un lustro?|5|10|25|3
Chi inventò la pila?|Alessandro Volta|Galileo Galilei|Guglielmo Marconi|Enrico Fermi
Dove batte il cuore di chi vive a Partenope?|Napoli|Messina|Cagliari|Livorno
Quale mare bagna Amalfi?|Tirreno|Adriatico|Ionio|Ligure
Quale frutto cadde in testa a Newton, secondo la leggenda?|Una mela|Una pera|Un fico|Una noce
Come si dice «gatto» in inglese?|Cat|Dog|Cow|Bat
Come si dice «casa» in francese?|Maison|Chaise|Rue|Porte
Quanti sono i nani di Biancaneve?|7|6|8|5
Quanti moschettieri ci sono nel titolo di Dumas?|3|4|2|5
Il triangolo con tre lati uguali si dice…|Equilatero|Isoscele|Scaleno|Rettangolo
Come si chiama il piccolo della mucca?|Vitello|Puledro|Agnello|Cerbiatto
Di che colore sono le scatole nere degli aerei?|Arancione|Nere|Blu|Bianche
`).map(([q, ok, ...no]) => ({ q, ok, no }));

// ---------- LA SCALATA ----------
// parola | definizione
export const SCALATA = righe(`
OROLOGIO|Segna le ore
OMBRELLO|Ripara dalla pioggia
BICICLETTA|Ha due ruote e i pedali
MARTELLO|Batte i chiodi
CUSCINO|Ci appoggi la testa per dormire
FARFALLA|Prima era un bruco
ELEFANTE|Ha la proboscide
CANDELA|Si spegne soffiando
FORCHETTA|Arrotola gli spaghetti
VALIGIA|Si riempie prima di partire
SPECCHIO|Riflette la tua immagine
TARTARUGA|Lenta, con il guscio
CIOCCOLATO|Fondente, al latte o bianco
PIRATA|Predone dei mari
CASTELLO|Ha torri, mura e fossato
PINGUINO|Uccello in frac che non vola
GIRASOLE|Fiore giallo che segue il sole
TEMPORALE|Tuoni, lampi e pioggia
ASTRONAUTA|Lavora nello spazio
BIBLIOTECA|Presta i libri
VULCANO|Erutta lava
TELESCOPIO|Avvicina le stelle
LABIRINTO|È difficile trovarne l'uscita
ANCORA|Tiene ferma la nave
MATRIMONIO|Si celebra con gli anelli
FOTOGRAFIA|Uno scatto che resta
MASCHERA|Si porta a Carnevale
TROMBA|Strumento di ottone
SEMAFORO|Rosso, giallo e verde
CAMINO|Da lì scende Babbo Natale
FORMICA|Insetto che lavora tutta l'estate
LENZUOLO|Copre il materasso… e il fantasma
ZUCCHERO|Addolcisce il caffè
PARMIGIANO|Si grattugia sulla pasta
CORIANDOLI|Dischetti di carta a Carnevale
AQUILONE|Vola legato a un filo
DENTIFRICIO|Si spreme sullo spazzolino
SCOIATTOLO|Raccoglie ghiande e nocciole
CAMPANILE|La torre della chiesa
MARMELLATA|Frutta da spalmare
SCARPA|Si allaccia al piede
GHIACCIO|Acqua solida
COCCODRILLO|Le sue lacrime sono finte
OCCHIALI|Hanno due lenti
PRESEPE|Ci sono il bue e l'asinello
TAPPETO|Quello di Aladino vola
CACCIAVITE|Stringe e allenta le viti
PASTICCERE|Prepara torte e bignè
FINESTRA|Si apre per cambiare aria
DIAMANTE|È per sempre, dicono
MONGOLFIERA|Vola con l'aria calda
MERCATO|Bancarelle e offerte
TESORO|I pirati lo seppelliscono
ARCOBALENO|Sette colori dopo la pioggia
NUVOLA|Batuffolo nel cielo
PASSAPORTO|Serve per andare oltreconfine
CALAMITA|Attira il ferro
SPAVENTAPASSERI|Fa la guardia nel campo di grano
CUCCHIAIO|Serve per la minestra
TAMBURO|Si suona con le bacchette
FARO|Guida le navi di notte
ROSMARINO|Erba aromatica per l'arrosto
DETECTIVE|Risolve i casi
ASCENSORE|Evita le scale
COMETA|Stella con la coda
PALCOSCENICO|Ci recitano gli attori
TERRAZZO|Un grande balcone
GELATO|Cono o coppetta?
MEDUSA|Brucia chi la tocca in mare
TRENO|Viaggia sui binari
POMODORO|Rosso, per il sugo
SIRENA|Metà donna e metà pesce
LEOPARDO|Felino a macchie
BUSSOLA|Indica il nord
AUTOGRAFO|La firma della persona famosa
RASOIO|Serve per la barba
CARNEVALE|Ogni scherzo vale
GIARDINIERE|Cura piante e fiori
CANGURO|Ha il marsupio
SAPONE|Fa la schiuma
SCACCHIERA|Ha 64 caselle
TOVAGLIA|Si stende sul tavolo
CERNIERA|La chiusura lampo
TELECOMANDO|Tutti lo cercano sul divano
ALBICOCCA|Frutto arancione con il nocciolo
CASCATA|Il Niagara ne ha di famose
FANTASMA|Abita i castelli infestati
GIORNALE|Si compra in edicola
LAMPADINA|Si accende quando arriva un'idea
PIPISTRELLO|Dorme a testa in giù
MOSAICO|Si compone di tessere
NAUFRAGO|Sopravvissuto su un'isola
ORCHESTRA|La dirige il maestro
PANTERA|Quella famosa è rosa
QUADERNO|A righe o a quadretti
RICETTA|La seguono i cuochi
SALVADANAIO|Porcellino pieno di monete
TORCIA|Fa luce nel buio
UNICORNO|Cavallo con un corno solo
VENDEMMIA|La raccolta dell'uva
ZANZARA|Ronza e punge d'estate
GONDOLA|Barca veneziana
CALZINO|Ne sparisce sempre uno in lavatrice
CAPPUCCINO|Caffè con la schiuma
FISCHIETTO|Lo usa l'arbitro
ALVEARE|La casa delle api
CRAVATTA|Si annoda al collo
TULIPANO|Fiore simbolo dell'Olanda
PARACADUTE|Si apre quando ti lanci
`);
