// Tutti i contenuti di Effetto Domino: una riga per scheda. I test controllano che siano ben fatte.
const righe = (t, s = '|') => t.trim().split('\n').map((r) => r.split(s).map((x) => x.trim()));

// Lettere in caduta: parola | tema
export const CACCIA = righe(`
COCOMERO|Sulla tavola d'estate
GONDOLIERE|A Venezia
TRAMPOLINO|In piscina
LAMPADARIO|In casa
SCIARPA|D'inverno
CHITARRA|In un concerto
FENICOTTERO|Allo zoo
PANETTONE|A Natale
SEMAFORO|In città
GIRAFFA|Nella savana
MOZZARELLA|In frigorifero
PARRUCCHIERE|Mestieri
ASTRONAVE|Nello spazio
CALENDARIO|In ufficio
MARGHERITA|In un prato
AUTOSTRADA|In viaggio
PIGIAMA|Di notte
FORBICI|Nell'astuccio
ACCAPPATOIO|In bagno
DINOSAURO|Nella preistoria
GELATERIA|A passeggio
VALIGIA|In partenza
SCACCHIERA|Giochi
TOSTAPANE|In cucina
TROMBONE|In orchestra
PESCATORE|In riva al mare
ZANZARIERA|Alla finestra
CAMPEGGIO|In vacanza
BOTTIGLIA|Sul tavolo
FOTOGRAFO|A un matrimonio
MATERASSO|In camera da letto
CONCHIGLIA|Sulla spiaggia
PROSCIUTTO|In salumeria
ELICOTTERO|In cielo
BORSELLINO|In borsa
RAVIOLI|La domenica a pranzo
TARTUFO|Nel bosco
CASCATA|In montagna
BICCHIERE|Al bar
MAGGIORDOMO|In una villa
CORIANDOLI|A Carnevale
DIPLOMA|Dopo gli esami
SPAZZOLINO|In bagno
TRATTORE|In campagna
GHIRLANDA|Sulla porta
CAVATAPPI|In un cassetto
PARACADUTE|In aereo
FAGIOLINI|Nell'orto
MERENDA|A metà pomeriggio
BARZELLETTA|Tra amici
GIOSTRA|Al luna park
POLTRONA|In salotto
LAVANDERIA|In città
VENTAGLIO|Quando fa caldo
MUSICISTA|Mestieri
CASTAGNA|In autunno
SFOGLIATELLA|In pasticceria
TAPPARELLA|Alla finestra
ARMADILLO|Animali
CERCHIETTO|Tra i capelli
`);

// Catene di sette parole: ogni parola si lega a quella vicina
export const CATENE = righe(`
LUNA-MIELE-APE-REGINA-SCACCHI-TORRE-PISA
CANE-GATTO-TOPO-FORMAGGIO-PIZZA-NAPOLI-VESUVIO
SOLE-MARE-ONDA-SURF-TAVOLA-CENA-NATALE
SCARPA-TACCO-STIVALE-ITALIA-PASTA-FORNO-PANE
NEVE-PALLA-CALCIO-RIGORE-PORTIERE-PALAZZO-SCALE
FOTO-ALBUM-FIGURINE-SCAMBIO-BINARIO-TRENO-STAZIONE
CAFFÈ-LATTE-MUCCA-PAZZA-GIOIA-LACRIME-COCCODRILLO
LIBRO-GIALLO-SOLE-OMBRELLONE-SPIAGGIA-SABBIA-CASTELLO
FUOCO-ARTIFICIO-FESTA-COMPLEANNO-TORTA-CANDELINA-SOFFIO
CHIAVE-VIOLINO-ARCO-FRECCIA-AUTO-MULTA-VIGILE
CUORE-BATTITO-ALI-FARFALLA-STOMACO-FAME-LUPO
OCCHIO-CICLONE-VENTO-VELA-BARCA-REMO-ROMOLO
RE-CORONA-ALLORO-ARROSTO-PATATA-SACCO-PELO
PESCE-APRILE-PRIMAVERA-RONDINE-NIDO-UOVO-PASQUA
TELEFONO-SQUILLO-TROMBA-ARIA-POLMONE-RESPIRO-SOSPIRO
DENTE-LEONE-SAVANA-SAFARI-FOTO-RICORDO-MEMORIA
PONTE-NAVE-CAPITANO-SQUADRA-MAGLIA-LANA-PECORA
MATRIMONIO-ANELLO-SATURNO-PIANETA-TERRA-TERREMOTO-SCOSSA
VINO-BOTTE-MOGLIE-MARITO-SUOCERA-LINGUA-SPAGNOLO
CARTA-FORBICI-PARRUCCHIERE-CAPELLI-VENTO-MULINO-FARINA
`, '-');

// Quando, dove, come, perché: parola | quando | dove | come | perché
export const QUATTRO = righe(`
OMBRELLO|Quando il cielo si fa grigio|In un portaombrelli, o dimenticato al bar|Aperto sopra la testa|Per non bagnarsi
POPCORN|Durante il primo tempo|Al cinema|A manciate|Perché un film senza non è lo stesso
SVEGLIA|Ogni mattina, tranne la domenica|Sul comodino|Rumorosa e antipatica|Per non fare tardi
VALIGIA|Prima di partire|Sul nastro dell'aeroporto|Strapiena|Perché non si sa mai che tempo fa
OCCHIALI DA SOLE|Nelle giornate luminose|Sul naso|Scuri|Per non strizzare gli occhi
TORTA|A fine festa|In mezzo al tavolo|A fette|Per spegnerci sopra le candeline
SPECCHIO|Prima di uscire|In bagno|Riflettendoci bene|Per vedere come stiamo
NINNA NANNA|La sera|Vicino alla culla|A bassa voce|Per far addormentare il bambino
CINTURA|Appena si sale in auto|Intorno alla vita|Ben allacciata|Per sicurezza, o per reggere i pantaloni
PRESEPE|A dicembre|In salotto|Con muschio e statuine|Per ricordare la nascita di Gesù
SCALA|Quando non ci si arriva|Appoggiata al muro|Un gradino alla volta|Per cambiare una lampadina
RETE|Durante la partita|In fondo alla porta|Gonfiandola con un tiro|Per esultare
CANDELA|Quando va via la corrente|Su un candeliere|Con un fiammifero|Per fare un po' di luce
ZAINO|La mattina presto|Sulle spalle|Pesante di libri|Per andare a scuola
FISCHIETTO|Per novanta minuti|In bocca all'arbitro|Soffiando forte|Per fermare il gioco
GELATO|D'estate|In gelateria|Nel cono o nella coppetta|Per rinfrescarsi
BUGIA|Quando l'abbiamo combinata grossa|Con le gambe corte, dice il proverbio|Senza diventare rossi|Per non farci scoprire
MASCHERA|A febbraio|Sul viso|Legata con l'elastico|Per non farsi riconoscere a Carnevale
BUSSOLA|Quando ci si perde|In mano all'esploratore|Con l'ago che gira|Per trovare il nord
VELO|Il giorno del sì|Sulla testa della sposa|Lungo e di tulle|Per tradizione
SEMAFORO|Sempre, giorno e notte|All'incrocio|Cambiando colore|Per far passare tutti, a turno
CEROTTO|Dopo una caduta|Sul ginocchio|Appiccicato|Per proteggere un taglietto
AQUILONE|Quando c'è vento|Alto, sopra la spiaggia|Tenendo bene il filo|Per giocare col cielo
CAFFÈ|Appena svegli|Nella tazzina|Bollente|Per aprire gli occhi
CARICABATTERIA|Quando resta l'uno per cento|Attaccato alla presa|Con il filo sempre troppo corto|Per far tornare vivo il telefono
FOTOGRAFIA|Nei momenti da ricordare|In una cornice|Mettendosi in posa|Per fermare il tempo
`);

// La canzone misteriosa: file | titolo (melodie di pubblico dominio, suonate da strumenti/musica-domino.py)
export const CANZONI = righe(`
martino|Fra Martino campanaro
jingle|Jingle Bells
gioia|Inno alla gioia
elisa|Per Elisa
primavera|La primavera di Vivaldi
toreador|La marcia del Toreador
mobile|La donna è mobile
astro|Astro del ciel
saints|When the Saints Go Marching In
auguri|Tanti auguri a te
danubio|Sul bel Danubio blu
cancan|Can can
fattoria|Nella vecchia fattoria
cucaracha|La cucaracha
turca|Marcia turca di Mozart
serenata|Piccola serenata notturna
tell|Guglielmo Tell
ninna|Ninna nanna di Brahms
`);

// L'Intesa: le parole da far indovinare. Dopo la barra, tre aiuti per chi gioca da solo in squadra.
export const INTESA = righe(`
PIZZA|Napoli|Margherita|Forno
ELEFANTE|Proboscide|Memoria|Africa
OMBRELLO|Pioggia|Aprire|Dimenticare
CHITARRA|Corde|Falò|Accordi
NATALE|Dicembre|Regali|Albero
SPECCHIO|Riflesso|Bagno|Sette anni
TRENO|Binario|Ritardo|Stazione
DENTISTA|Trapano|Bocca|Paura
CASTELLO|Re|Torre|Sabbia
LAVATRICE|Calzini|Centrifuga|Oblò
PINOCCHIO|Legno|Naso|Geppetto
PASSAPORTO|Viaggio|Timbro|Dogana
TARTARUGA|Lenta|Guscio|Cento anni
CAMINO|Fuoco|Legna|Befana
SPAGHETTI|Forchetta|Lunghi|Pomodoro
AEREO|Ali|Hostess|Decollo
CUSCINO|Testa|Letto|Morbido
FORMICA|Piccola|Briciole|Cicala
ARBITRO|Fischio|Cartellino|Partita
LIBRO|Pagine|Leggere|Copertina
MATRIMONIO|Anelli|Sposi|Sì
SCARPE|Lacci|Piedi|Paio
VAMPIRO|Aglio|Notte|Sangue
LAMPADINA|Idea|Avvitare|Edison
PAGLIACCIO|Circo|Naso rosso|Ridere
VULCANO|Lava|Cratere|Vesuvio
GELOSIA|Amore|Sospetto|Otello
BARBIERE|Rasoio|Siviglia|Capelli
TESORO|Mappa|Pirati|Forziere
CAMMELLO|Gobbe|Deserto|Sete
PRESEPE|Muschio|Pastori|Bue
TELECOMANDO|Divano|Canali|Pile
VALIGIA|Partenza|Ruote|Vestiti
SCIMMIA|Banana|Albero|Dispetti
MARTELLO|Chiodo|Dito|Thor
POLIZIOTTO|Divisa|Manette|Ladro
GALLINA|Uovo|Pollaio|Domani
SIRENA|Coda|Canto|Ulisse
TATUAGGIO|Pelle|Ago|Per sempre
NUOTARE|Piscina|Bracciate|Cuffia
RUSSARE
SOLLETICO
AUTOVELOX
COMPLEANNO
SUOCERA
PARMIGIANO
ASCENSORE
GIRASOLE
DIETA
PARCHEGGIO
MAESTRA
ZANZARA
SBADIGLIO
CUGINO
SEGRETO
PIGIAMA
FOTOCOPIATRICE
TRAFFICO
STARNUTO
MERENDA
ALLENATORE
PENSIONE
CAPITANO
COLLANA
TRUCCO
RICETTA
GHIACCIO
CARNEVALE
SCONTO
TRASLOCO
CONDOMINIO
GIARDINO
VICINO
PAROLACCIA
FERRAGOSTO
COLAZIONE
SCHERZO
CORNICE
FISCHIARE
MILIONARIO
ECLISSI
LUCERTOLA
CAPRICCIO
TOMBOLA
CONCERTO
PASTICCERIA
MAGO
SUDORE
TERREMOTO
INFERMIERA
PANCHINA
CINGHIALE
AUTOGRAFO
BOSCO
CERNIERA
DOCCIA
FANTASMA
NOSTALGIA
GOMITOLO
ESAME
PALESTRA
VACANZA
APPLAUSO
MUTANDE
CONCHIGLIA
FIDANZATO
TROMBA
GRATTACIELO
SCOPA
INVIDIA
RAFFREDDORE
TACCHINO
CRUCIVERBA
ZUCCA
FARMACIA
PENNELLO
ROTONDA
ABBRONZATURA
BUGIARDO
TIFOSO
CANTINA
OROSCOPO
GUANTI
SPOSA
FURTO
DADO
STREGA
ORECCHINO
BARZELLETTA
SILENZIO
LABIRINTO
MULTA
PANINO
CAPELLI
TEATRO
GIGANTE
SCIOPERO
PENTOLA
FULMINE
COCCINELLA
RUBINETTO
`).map(([parola, ...aiuti]) => ({ parola, aiuti }));

// Gli anelli della catena finale: una parola che si lega a tutte e due le altre
export const ANELLI = righe(`
SOLE-OCCHIALI-VISTA
SPADA-PESCE-ROSSO
CASA-DOLCE-VITA
FILO-FERRO-STIRO
MEZZA-LUNA-PARK
COPPA-MONDO-NUOVO
COLPO-SCENA-MADRE
BUCO-NERO-SEPPIA
MANO-BORSA-VALORI
GATTO-STIVALI-PIOGGIA
TAPPETO-ROSSO-SEMAFORO
CASSA-FORTE-MILITARE
PUNTO-FUGA-GAS
CARTA-MUSICA-CLASSICA
TESTA-SERIE-TELEVISIVA
ACQUA-FRIZZANTE-VINO
CAMPO-CALCIO-ANGOLO
PAROLA-ONORE-GUARDIA
LETTO-CASTELLO-SABBIA
ORA-LEGALE-STUDIO
BANCO-PROVA-COSTUME
TRENO-NOTTE-BIANCA
FESTA-BALLO-MASCHERA
GIRO-ITALIA-STIVALE
PESO-PIUMA-CUSCINO
SALTO-QUALITÀ-CONTROLLO
BRACCIO-FERRO-CAVALLO
PIEDE-LIBERO-PROFESSIONISTA
SCALA-MOBILE-CUCINA
STRADA-MAESTRA-SCUOLA
CANE-GUARDIA-FORESTALE
CORPO-BALLO-LISCIO
TORTA-MELE-SIDRO
ABITO-COMPLETO-GIACCA
COLLO-BOTTIGLIA-VINO
PORTA-CHIAVI-AUTO
LAVORO-NERO-GATTO
SEDIA-ROTELLE-PATTINI
VETRO-SPECCHIO-BIANCANEVE
VIGILE-FUOCO-CAMINO
TELEFONO-AZZURRO-PRINCIPE
SACCO-PATATE-FRITTE
ALTA-MODA-SFILATA
GUANTO-SFIDA-DUELLO
LINEA-VERDE-PRATO
LIBRO-SOGNI-CASSETTO
MALE-MARE-STELLA
TIRO-FUNE-EQUILIBRISTA
POSTA-ELETTRONICA-MUSICA
PRIMO-AMORE-CUPIDO
`, '-');

// L'ultima parola: elemento | parola da trovare | terzo elemento (si compra)
export const ULTIME = righe(`
SCUOLA-GUIDA-TURISTICA
CENTRO-TAVOLA-APPARECCHIARE
MONDO-MAPPA-TESORO
FIORE-OCCHIELLO-GIACCA
CAMBIO-STAGIONE-AUTUNNO
ULTIMO-GRIDO-GUERRA
SPALLE-MURO-BERLINO
TEMPO-RECORD-OLIMPIADI
FAMIGLIA-ALBERO-NATALE
MEMORIA-ELEFANTE-PROBOSCIDE
PAUSA-CAFFÈ-MACINATO
CAVALLO-BATTAGLIA-NAVALE
SEGRETO-PULCINELLA-MASCHERA
CARICA-BATTERIA-TAMBURI
GIOCO-PAZIENZA-GIOBBE
MERCATO-PULCI-CANE
NODO-CRAVATTA-SETA
LAMPO-GENIO-LAMPADA
FARE-CENTRO-BERSAGLIO
CACCIA-GROSSA-TAGLIA
`, '-');

export const NOMI_SQUADRE = ['Le Tessere Matte', 'I Doppi Sei', 'Gli Scivoloni', 'I Pezzi Grossi', 'Le Mine Vaganti', 'Gli Incastrati', 'I Tasselli Mancanti', 'Le Spinte Giuste', 'Gli Effetti Speciali', 'I Crolli Nervosi', 'Le Ultime Parole', 'I Senza Freni'];
