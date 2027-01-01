# Gira & Indovina

Gioco di famiglia con la ruota e le frasi da indovinare. **La TV fa da tabellone e ogni giocatore usa il proprio telefono.**

## Come si gioca

1. Sulla TV (o su un PC collegato alla TV) apri il sito: si apre la **sala giochi**. Su "Gira & Indovina" scegli **"Apri sulla TV"**.
2. Compaiono un **QR code** e un **codice stanza** di 4 lettere.
3. Ogni giocatore inquadra il QR col telefono (oppure apre il sito, sceglie "Sono un giocatore" e scrive il codice) e mette il proprio nome.
4. Quando ci sono tutti (da 2 a 4 concorrenti o squadre), premi **"Inizia la partita"** sulla TV.

L'app fa da conduttore: conosce la frase, rivela le lettere, calcola i premi e passa il turno.

## Regole implementate

- **3 round**, ognuno con tante manche quanti sono i concorrenti. Il primo di turno ruota a ogni manche.
- **Round 1 (veloce)**: si sceglie il numero di una casella e si scopre la lettera, poi si può dare la soluzione. Ogni soluzione giusta vale **1000 €**. Ci sono 25 secondi per decidere, che diventano 40 se si sta scrivendo.
- **Round 2 e 3 (classici)**: al tuo turno puoi girare la ruota, comprare una vocale o dare la soluzione.
  - Su uno spicchio in € si chiama una consonante (J, K, W, X e Y comprese) e si prende valore × numero di volte che compare.
  - Si cede la mano se la consonante non c'è, se è già stata chiamata, se esce PASSA o BANCAROTTA (che azzera anche il montepremi manche) o se si sbaglia la soluzione.
  - Una vocale costa 250 € e si può comprare solo con almeno 250 € nel montepremi manche.
  - Chi indovina sposta il montepremi manche nel montepremi gioco, con un minimo di 500 €. Gli altri azzerano il montepremi manche.
  - Quando le consonanti sono finite si possono solo comprare vocali o dare la soluzione. Se nessuno può più comprare vocali e tutti sbagliano, la manche finisce e tutti perdono il montepremi manche.
- **Spicchi MISTERO** (solo nel round 3): se la consonante c'è, puoi prendere 500 € a lettera oppure scoprire una carta, che vale 5000 € oppure BANCAROTTA. Dopo la prima carta scoperta gli spicchi tornano normali.
- Le lettere accentate valgono come quelle senza accento. Nella soluzione non contano maiuscole, accenti e spazi.
- Se una soluzione viene rifiutata per un errore di battitura, sulla TV compare il pulsante **"Era giusta: accetta"**.
- **Vince** chi alla fine ha il montepremi gioco più alto.

## Frasi e difficoltà

Il gioco include 283 frasi originali (`js/phrases.js`), ognuna con un **livello di difficoltà da 1 a 5**.

- **Difficoltà automatica** (predefinita): quando qualcuno indovina, l'app guarda quante lettere erano già scoperte. Se avete indovinato con poche lettere la frase era troppo facile e il livello sale. Se ne servivano quasi tutte, o nessuno ha indovinato, scende. Il livello raggiunto viene ricordato dalla TV per le partite successive.
- In sala d'attesa potete scegliere anche un **livello fisso** (da ★ a ★★★★★) oppure "ricomincia da facile".
- Le frasi già uscite non si ripetono finché non sono quasi finite.
- A fine partita, per ogni giocatore, si vedono le frasi indovinate e la percentuale media di lettere scoperte.

Dalla sala d'attesa della TV, con **"✎ Le nostre frasi"**, potete aggiungerne di vostre (formato `CATEGORIA: FRASE`). La loro difficoltà viene stimata in automatico.

I valori della ruota si cambiano in `js/wheel.js`.

### Musica, suoni e voce

Tutto l'audio è generato dal browser (nessun file da scaricare) ed è originale.

- **Musica di sottofondo** (`js/musica.js`) che segue la partita: allegra in sala d'attesa, un tappeto leggero mentre si gioca, più incalzante nell'ultimo round.
- **Effetti** (`js/sound.js`): scatti della ruota, un suono diverso a seconda di dove si ferma, una nota sempre più acuta per ogni lettera che si gira, tonfo per la lettera che non c'è, conto alla rovescia che si fa urgente, fanfara e applausi per la frase indovinata, sigla finale per il vincitore.
- **Voce che conduce** (`js/voce.js`): la TV annuncia round, categoria, turno, premio della ruota e risultato. Mentre parla la musica si abbassa. Dipende dalla sintesi vocale del browser: su alcune TV non c'è, e allora il pulsante non compare.
- Sulla TV, in sala d'attesa e in alto durante la partita, ci sono i pulsanti **🔊 effetti**, **🎵 musica** (alta, media, bassa, spenta) e **🗣 voce**. I browser fanno partire l'audio solo dopo un tocco o un tasto del telecomando: finché non succede, in basso c'è un invito.
- Sul telefono, quando tocca a te, oltre alla vibrazione si sente un suono.

## Il Castello delle Ombre

Il secondo gioco della sala: un gioco di inganni e deduzione per 4–10 giocatori, con atmosfera gotica. Si apre da `traditori/tv.html` (TV) e `traditori/play.html` (telefoni); le regole complete sono in `traditori/regole.html`.

- Ruoli segreti Leale/Traditore sul telefono (la carta si scopre tenendola premuta).
- Ogni giorno: missione a quiz (montepremi e scudo segreto), Tavola Rotonda, voto con rivelazione a effetto.
- Ogni notte: tutti hanno qualcosa da fare sul telefono (sospetti, accuse anonime, presentimenti; i Traditori scelgono la vittima), poi la colazione con la scoperta della vittima.
- Reclutamento dopo il primo Traditore bandito, fantasmi che scommettono, finale con "Fine dei giochi" o "Bandiamo ancora".
- Si può giocare a distanza: chi è lontano usa il telefono come tutti e può aprire lo **schermo spettatore** (`traditori/tv.html?room=CODICE&spettatore=1`).
- Durata della Tavola Rotonda e della notte si scelgono nella sala d'ingresso. Le domande sono in `traditori/js/domande.js`.

## Mastro Mattoncino

Il terzo gioco della sala, adatto a grandi e piccoli perché non serve leggere: **sulla TV gira un modello 3D fatto di mattoncini e ognuno lo ricostruisce sul proprio telefono**. Da 2 a 8 giocatori. Si apre da `mattoncini/tv.html` (TV) e `mattoncini/play.html` (telefoni).

- **Sul telefono** c'è una tavoletta 3D: si tocca per mettere un mattoncino (sulla tavoletta o su un lato di un altro mattoncino), si trascina per girare la vista, si allarga con due dita per ingrandire, si tiene premuto un mattoncino per toglierlo. Ci sono anche la gomma, "annulla", i pulsanti per girare di 90° e per guardare dall'alto. Quando hai finito tieni premuto **"Fatto!"**.
- **Livelli**: in sala d'ingresso ognuno sceglie il suo livello sul telefono (da Apprendista ★ ad Architetto ★★★★★). Durante la partita il livello si aggiusta da solo: se costruisci perfetto e in fretta (o molto bene due volte di fila) sali, se sbagli molto scendi. Il telefono ricorda il livello per la partita successiva.
- **Ognuno al suo livello** (predefinito): i giocatori vengono divisi in al massimo 3 gruppi di livello e ogni gruppo ha il suo modello e il suo tempo. Con **"Tutti lo stesso"** si costruisce un solo modello di livello medio.
- **Tipi di round**: i primi due sono "Copia" (il modello resta sulla TV), poi a round alterni c'è "A memoria" (il modello si vede per qualche secondo, poi cala il sipario; sul telefono si può **sbirciare** per 3 secondi, ma costa il 15% dei punti del round). L'ultimo round è la **Finale** a punti doppi.
- **Punteggio**: si confronta la costruzione con il modello provando tutte le posizioni sulla tavoletta e tutte le rotazioni di 90° (non conta dove hai costruito né da che lato). Colore giusto = 1, colore sbagliato = ½, i mattoncini in più tolgono precisione. Punti = 1000 × precisione, più fino a 500 di bonus velocità (solo con almeno il 75% di precisione), più 250 per un modello perfetto e 100 al più veloce tra i perfetti.
- Ai livelli alti la tavolozza contiene anche **colori trabocchetto** che nel modello non ci sono.
- **Prova guidata** per chi non ha mai giocato: in sala d'ingresso, sul telefono, «🧱 Prova a costruire» apre il cantiere con 7 passi spiegati a voce e per scritto (scegli il colore, metti un mattoncino, mettine uno sopra, gira la tavoletta, togli un mattoncino, copia un modellino, tieni premuto «Fatto!»). Ogni passo si può riascoltare o saltare. Sulla TV, accanto al nome, si vede chi «sta provando» e chi è «✅ pronto»; quando sono tutti pronti la voce lo annuncia. La partita si può comunque avviare quando si vuole.
- **Voce narrante** per chi non sa ancora leggere: sulla TV il pulsante «🔊 Come si gioca» spiega le regole ad alta voce, e durante la partita la voce annuncia i round, il via, gli ultimi dieci secondi, i risultati e il vincitore. Sul telefono ci sono «🔊 Ascolta come si gioca» e il pulsante 🔊 nel cantiere. Si spegne con «Voce» nei comandi della TV. Usa la sintesi vocale del browser: la qualità della voce dipende dal dispositivo.
- **Rientro facile**: se un telefono si scollega (pagina chiusa per sbaglio, schermo spento), sulla TV compare un avviso con il QR code e il codice della stanza. Chi rientra ritrova la sua costruzione e i suoi punti.
- I 56 modelli (con 6 dinosauri e tanti animali) sono in `mattoncini/js/modelli.js`, disegnati a strati con una lettera per colore. La difficoltà si calcola da sola da pezzi, colori e altezza. I test controllano che ogni modello si possa costruire (nessun mattoncino sospeso nel vuoto).
- La grafica 3D usa [three.js](https://threejs.org/) (`vendor/three.module.min.js`, licenza MIT in `vendor/LICENSE-three.txt`).

## Coppie Geniali

Il quarto gioco: **un memory che insegna qualcosa anche ai grandi**. Ogni coppia trovata nasconde una curiosità che il Professor Gufo 🦉 legge ad alta voce. Da 1 a 8 giocatori. Si apre da `memory/tv.html` (TV) e `memory/play.html` (telefoni).

- **Cinque mazzi**: Animali, Bandiere e paesi, Inglese, Numeri, Scienza e spazio. In sala d'ingresso la TV sceglie quali usare, la grandezza del tavolo (16, 24 o 36 carte) e la modalità.
- **Tre livelli**, scelti da ognuno sul telefono: 🐣 Pulcino (figure uguali, per chi non sa leggere), 🦊 Volpe (coppie che vanno insieme: gallina e pulcino, bandiera e pizza, 7 stelline e il numero 7) e 🦉 Gufo (bandiera e capitale, Oro e Au, 7 × 8 e 56, polpo e «ha 3 cuori», parole inglesi più difficili). Le carte in tavola sono un po' di ogni livello dei presenti, così piccoli e grandi giocano insieme.
- **🦊 A turno**: chi è di turno gira due carte dal telefono (25 secondi per carta). Se sono compagne prende la coppia, ascolta la curiosità e rigioca, con bonus per le serie. Gli altri intanto possono fare i **Furbetti**: dopo la prima carta toccano di nascosto dove pensano sia la compagna. Se chi gioca sbaglia, il Furbetto più veloce ruba la coppia; se la trova, chi aveva indovinato prende comunque 3 punti.
- **Carte speciali** (solo a turno): 🌀 **Mescolino** scambia di posto due carte coperte, con l'animazione sulla TV; 👀 **Occhiolino** fa vedere due carte coperte, solo sul telefono di chi l'ha trovato.
- **⚡ Lampo**: tutte le carte restano scoperte per qualche secondo, poi si coprono. La TV ne scopre una e tutti cercano la compagna sul telefono: 10 punti a chi la trova, più 5, 3 e 1 ai più veloci. Ogni 4 domande c'è un breve ripasso a carte scoperte.
- **Il quaderno della serata**: alla fine, sulla TV e sui telefoni, ci sono tutte le curiosità scoperte, oltre al podio e ai premi (cacciatore di coppie, serie più lunga, il più furbetto, fulmine).
- **Voce**: legge le carte girate, le domande, le curiosità e le regole («🔊 Come si gioca»). Le parole inglesi sono pronunciate con una voce inglese.
- **Rientro facile** come negli altri giochi: QR sulla TV se qualcuno si scollega. Intanto il suo turno viene saltato e i punti restano.
- Le 179 coppie sono in `memory/js/mazzi.js`. Le bandiere sono disegnate in SVG da `memory/js/carte.js`, perché le bandiere-emoji non si vedono su Windows.

## Il Caveau

Il quinto gioco: **un quiz a eliminazione con il gran finale davanti a una porta blindata in 3D**. Da 2 a 6 giocatori. Si apre da `caveau/tv.html` (TV) e `caveau/play.html` (telefoni).

- **Le manche**: *Tre Indizi* (prima capisci, più guadagni), *Le Quattro Porte* (porte fisse, al più veloce un premio) e *Alta Tensione* (a turno si toccano le piastre: una sola è elettrica).
- **La Scalata**: chi va peggio sceglie un avversario e lo sfida a scrivere parole, ognuno col suo tempo. Finché si è più di tre chi perde è fuori e il suo bottino va al vincitore; altrimenti in palio ci sono 5.000 €.
- **Le Sei Cassette**: 20, 30, 30 e 50 mila euro e due grimaldelli, per svuotare il bottino di un avversario. Restano in due (sei risposte su sei al primo colpo: dritti al caveau).
- **La Miccia**: chi risponde bene passa la bomba. Chi ce l'ha in mano quando scoppia è fuori.
- **Il Caveau**: cinque coppie di parole, ogni errore dimezza il tesoro. Poi 60 secondi per scrivere la parola che lega i cinque indizi.
- **La tribuna**: chi è fuori continua dal telefono, raccoglie stelle e scrive anche lui la parola finale. Se il finalista sbaglia, il più veloce della tribuna prende metà del tesoro.
- **Durata**: completa (circa 15 minuti) o veloce (circa 10). In sala si sceglie col pulsante.
- **Fire TV Stick**: la scena 3D non usa luci né ombre calcolate, parte a 720p e 30 fotogrammi regolari e abbassa da sola la risoluzione se il dispositivo fatica (`caveau/js/scena3d.js`). Nel menu c'è «Grafica»: automatica, alta o leggera. Col telecomando si usano le frecce e OK; Play/Pausa mette in pausa.
- **Musica ed effetti** sono composti da `strumenti/musica-caveau.py` e salvati in `caveau/suoni`, così la TV deve solo riprodurli.
- Domande, parole ed enigmi sono in `caveau/js/contenuti.js`, una riga per scheda. Quelli già usciti non si ripetono finché non sono finiti.
- Font: Limelight e Josefin Sans (licenza OFL, in `caveau/fonts`).

## Effetto Domino

Il sesto gioco: **parole a squadre, e ogni risposta fa cadere le tessere**. Due squadre, da 2 a 12 giocatori, ognuno con la sua mascotte in 3D. Si apre da `domino/tv.html` (TV) e `domino/play.html` (telefoni).

- **Squadre**: chi entra va nella meno numerosa; dal telefono si cambia squadra e nome, dalla TV si mescola. Si può entrare anche a partita iniziata.
- **Lettere in caduta**, **Quando dove come perché** e **La banda misteriosa** sono a prenotazione: chi sa la risposta tocca il pulsante, il tempo si ferma e risponde. Se sbaglia, può rispondere solo l'altra squadra. Nella banda gli strumenti entrano uno alla volta.
- **Una tira l'altra**: catena di sette parole legate tra loro. Si sceglie da che parte tirare; chi sbaglia fa scoprire una lettera e passa la mano.
- **L'Intesa**: 60 secondi (65 per chi è in vantaggio) e 3 passi. I compagni vedono la parola sul telefono e fanno una domanda a voce, una parola a testa; uno indovina premendo STOP; un avversario fa l'arbitro. Chi ne prende di più va in finale. In una squadra da uno si gioca con aiuti scritti.
- **L'ultima tessera**: cinque parole da trovare tra altre due, ogni errore dimezza il montepremi. Poi l'ultima parola, con la terza parola in vendita a metà montepremi. Vale la proposta con più voti; se è sbagliata, gli avversari che l'hanno trovata ne rubano metà.
- Un errore di battitura si perdona, ma solo nelle parole di almeno 7 lettere.
- **Musica**: i brani sono composti da `strumenti/musica-domino.py`, che suona anche le 18 melodie di pubblico dominio della banda. Parole e catene sono in `domino/js/contenuti.js`.
- Font: Titan One e Lexend (licenza OFL, in `domino/fonts`).

## La sala giochi (pagina iniziale)

`index.html` è una pagina autonoma. In alto si dice se lo schermo è **la TV** o **un telefono** (lo capisce da sola, ma si può cambiare): le copertine aprono direttamente la pagina giusta. «In quanti siete?» mostra solo i giochi adatti. Per aggiungere un gioco basta una voce nell'elenco `GIOCHI` in fondo alla pagina e una copertina 720×405 in `copertine/`.

## Tecnica

- Sito statico (HTML, CSS e JavaScript), senza installazioni.
- **Smart TV**: i browser di molte TV non capiscono il JavaScript e il CSS recenti. `js/avvio-tv.js` se ne accorge e carica i file `*.vecchie-tv.js` e `*.vecchie-tv.css`, che funzionano da Chromium 53 in su (LG dal 2018, webOS 4; Samsung dal 2018, Tizen 4; e tutte le TV più recenti, Android/Google TV comprese). Sulle TV ancora più vecchie compare un avviso che spiega come giocare lo stesso mandando alla TV lo schermo di un altro dispositivo. Se all'avvio qualcosa va storto, in basso compare una riga rossa con l'errore e la versione del browser: basta fotografarla. Dopo ogni modifica alla parte TV i file vanno rigenerati con `npm install` e `npm run build:tv` (`npm test` avvisa se non sono aggiornati).
- Sulle TV senza grafica 3D (WebGL 2) Mastro Mattoncino disegna i modelli in modo più semplice (`mattoncini/js/mattoni2d.js`).
- **Collegamento TV ↔ telefoni** (`js/net.js`): si provano più vie insieme e si usa la prima che funziona. La preferita è il collegamento diretto con WebRTC tramite [PeerJS](https://peerjs.com/), che usa il suo server pubblico gratuito solo per far "incontrare" i dispositivi. La riserva, per le TV senza WebRTC o quando quel server non risponde, sono tre server pubblici gratuiti di smistamento MQTT (EMQX, HiveMQ, Mosquitto; `js/mqtt.js`): lì i messaggi della partita passano dal server, quindi non vanno considerati privati. Serve una connessione internet, ma non c'è bisogno di stare sulla stessa rete Wi-Fi.
- La partita è salvata nel browser della TV: se ricarichi la pagina riprende da dove era.
- Per provare tutto su un solo computer aggiungi `&local=1` all'indirizzo (es. `tv.html?room=PROVA&local=1` e `play.html?room=PROVA&local=1` in altre schede).
- Test delle regole: `npm test`.

## Pubblicazione (GitHub Pages)

Nel repository su GitHub: **Settings → Pages → Build and deployment → Source: "Deploy from a branch"**. Scegli il branch e la cartella `/ (root)`, poi salva. Dopo un minuto il gioco è disponibile su `https://<utente>.github.io/<repository>/`.
