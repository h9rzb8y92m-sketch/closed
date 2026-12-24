# CLOSED! – Fuga dall'Iperarredo: registro degli aggiornamenti

La versione in uso si legge in piccolo nella schermata iniziale, in basso a destra. Per cambiarla: `src/version.ts` e `package.json`.

## 4.2 — 24/12/2026

- **Dettagli ridotti automatici:** il gioco misura il dispositivo al caricamento e lo tiene d'occhio in partita. Se non regge, toglie il rilievo dalle texture, i coni di luce e parte dello sfondo, alleggerisce le ombre, abbassa la risoluzione e punta a 60 fotogrammi regolari. Nel punto più pesante un fotogramma costa meno della metà.
- **Il verdetto si ricorda:** prima ogni reparto ripartiva dalla qualità massima e la riabbassava a scatti.
- **Scelta a mano** nel menu, scheda Pausa e audio: *Dettagli grafici* automatici, completi o ridotti. Sostituisce «Grafica leggera».
- Chi ha uno schermo a 120 Hz ma non li regge si ferma a 60 regolari.

## 4.1 — 24/12/2026

**INSANE rifatta**

- **Via i palloni a caso**, quelli dal soffitto compresi. I pochi previsti dalle zone sono la metà, più lenti e molto meno rumorosi.
- **Ostacoli della zona più tosti:** più veloci, con più portata, ricarica breve e qualche collega in più.
- **Troll insistenti:** chi ti elimina resta cattivo, chi viene schivato chiama un vicino, gli innocenti cambiano idea prima.
- **Ora di punta:** per sei secondi e mezzo accelera tutto. Si alterna con un guasto tipico del reparto.
- **Equilibrio più giusto:** un salto normale o strusciare un muro non fa più cadere quasi subito, e non si resta più a terra palleggiati all'infinito.
- La difficoltà si allenta se si resta bloccati a lungo nello stesso tratto.

**Correzioni**

- **La fila dell'Ufficio Reclami:** il cordone ora ferma chi cammina e chi viene spinto. Il braccio riporta indietro solo chi lo salta.
- **Tappeti che sfarfallano:** erano strati sovrapposti a 2-4 millimetri, o stesi uno dentro l'altro. Ora sono un solo strato. Corrette anche le lastre di pietra doppie, e la profondità dell'immagine è più precisa ovunque.
- **Rulli di tappeto:** partono anche passandoci accanto.
- **Botole:** quelle mimetizzate hanno una fessura sottile lungo il bordo e ogni tanto si assestano di un soffio.
- Un pallone «innocente» non resta più sospeso a mezz'aria.

## 4.0.1 — 23/12/2026

- **Personaggio inclinato:** in modalità normale ogni atterraggio aggiungeva un po' di sbandamento che non andava mai via, fino a camminare sdraiati. Lo sbandamento ora esiste solo in INSANE, dove si smaltisce.
- **Testa e mani nei muri:** il corpo disegnato è più largo dell'ingombro con cui si urta. Ora si scosta da pareti e mobili alti, anche quando è steso a terra.
- **Camera oltre il muro:** spingendo contro una parete l'inquadratura andava avanti da sola e il muro copriva il protagonista. Ora segue la velocità vera.
- **Personaggio doppio:** il sosia che rifà la vita precedente era identico al protagonista e gli nasceva addosso. Ora è di cartone, porta il cartello SOSIA e aspetta che il posto sia libero. In modalità normale il corpo dell'ultimo reso sparisce prima.
- **Solo in orizzontale:** con telefono o tablet in verticale il gioco si ferma, audio compreso, e un foglio di istruzioni invita a girarlo.
- **Schermo non centrato su iPhone e iPad:** l'app aperta dalla Home chiede subito tutta l'altezza e si rimisura più volte dopo ogni rotazione.
- Nuovi controlli: `tools/muri.mjs` (testa nei muri e inclinazione), `tools/gira.mjs` (verticale e avvio iOS).

## 4.0 — 23/12/2026

**Gioco nuovo**

- **Sei ammezzati**, uno fra un reparto e l'altro, ognuno con un modo di giocare diverso: l'Ufficio Reclami, la Rampa carrelli, i Materassi di notte, l'Appartamento tipo, Il manuale, L'ascensore.
- **Otto cunicoli e otto zone fuori strada.** Non li indica nessuno: si trovano solo esplorando.
- **Otto commissioni** da clienti smarriti e **quattro minigiochi**.
- **Tessera del cliente curioso:** 28 timbri e un cappello per chi li prende tutti. Si consulta nel menu, scheda Segreti.
- **Modalità INSANE**, con una partita sua: cadute da burattino senza fili, palloni che lanciano via, equilibrio precario, resi che restano per terra e ci si inciampa, regole che cambiano senza preavviso.

**Caricamento e prestazioni**

- **Schermate di caricamento** all'avvio e prima di ogni reparto: preparano tutto in anticipo, così durante il gioco il dispositivo ha meno lavoro.
- **Il gioco misura il dispositivo** e sceglie da solo risoluzione, ombre e fotogrammi al secondo; il tempo di attesa si adatta.

**Suono**

- **Un tema per il prologo** e uno per il buio che lo chiude, diversi da quelli dei reparti. Sei brani nuovi per gli ammezzati e nove effetti per la modalità INSANE.

**Difetti corretti**

- **Pavimenti fermi anche in movimento.** Il tremolio misurato nel reparto della piscina è sceso a un terzo: trame più stabili in lontananza, bordi delle ombre che non camminano con la camera, aperture nelle pareti con un taglio netto al posto della retinatura.
- **Piscina:** le piattaforme affondano molto più lentamente e dopo un reso sono sempre visibili. Prima restavano solide ma invisibili.
- Cadute lunghe: non si attraversa più il pavimento quando si arriva molto veloci.

## 3.1 — 23/12/2026

**Difetti corretti**

- **Non si cade più nello sfondo.** Un esploratore automatico ha provato oltre un milione e mezzo di passi e salti: c'erano 466 zone, quasi tutte ai lati delle scale, da cui si attraversava il terreno. Ora sono zero. Dove si vede il negozio ma non c'è pavimento c'è un confine invisibile; ogni scala ha un corrimano vero.
- **Le botole uccidono davvero.** In tutto il gioco si aprivano senza far cadere nessuno, perché sotto restava il pavimento. Valeva anche per lo Specchio sincero e per lo zerbino traditore.
- **Letti ribaltabili:** colpivano solo chi ci saliva sopra. Adesso danno una spinta anche a chi passa ai loro piedi.
- **Pareti in comune fra due stanze** e arena finale: tolto lo sfarfallio. Tolte anche le fessure sulle soglie, in cui si poteva scivolare camminando piano.
- Nel Reparto 7 una stanza passava sotto quella accanto e ne tagliava via una striscia.
- **Chi resta incastrato** in un angolo chiuso dai mobili viene riportato al numeretto, senza contare un reso.

**Novità**

- **Otto passaggi segreti**, uno per reparto, ognuno con una regola diversa. Dietro c'è una stanza nascosta con una vite d'oro. Indizi nel menu, scheda Viti.
- **Reparto 0**, che si apre con tutte le viti, e un **finale vero** che chiude la storia della lampadina. Premio compreso.
- **Cinque numeri nuovi:** Questo lato su (Reparto 3), il pulsante congelato (4), Chi è lei? (5), l'asta del pavimento (6), due orsi e un muro (7).
- **Due segreti nella schermata iniziale.**
- I bagni del Reparto 1 sono un poco più clementi.

## 3.0.3 — 23/12/2026

- **120 Hz veri, e oltre.** Prima solo la posizione del personaggio e la camera seguivano gli schermi veloci: mobili, trappole, braccia e gambe, particelle e acqua andavano a 60 scatti al secondo anche su un monitor a 144 Hz. Ora si muove tutto alla frequenza dello schermo. Salti, tempi e trappole restano identici su ogni dispositivo (`src/core/Smooth.ts`).
- **ProMotion su iPhone e iPad.** Safari tiene le pagine web a 60 Hz: il gioco disegna un fotogramma in più a metà di ogni intervallo e lo consegna senza aspettare la pagina (`src/core/Turbo.ts`). Si spegne da *Pausa e audio* → *Modalità 120 Hz*; se il dispositivo non lo regge, torna a 60 da solo.
- **Qualità adattata allo schermo.** Se la scheda video non arriva alla frequenza dello schermo il gioco abbassa un po' la risoluzione invece di perdere fluidità, e la rimette se non serve.
- **Fotogrammi al secondo** in *Pausa e audio*. Le app per iPhone create con Capacitor dichiarano il supporto ai 120 Hz.

## 3.0.2 — 23/12/2026

- **Il titolo non si traduce.** La serranda fra un reparto e l'altro dice CLOSED! in tutte le lingue; anche l'altro lato del cartello resta in inglese (OPEN).
- **Pronto per GitHub.** `dist/` è il sito finito (un solo `index.html`, più icone e file per l'uso offline), la pagina principale rimanda lì, i campioni audio stanno in un file solo.
- **Versione per Windows** nella cartella `desktop/`: stessa partita, interfaccia ingrandita in proporzione al monitor, schermo intero, controller.

## 3.0.1 — 23/12/2026

- **Colonna sonora più morbida.** Stesse note, stessi accordi, stesso tempo; cambia il suono. Attacchi più lenti e code più lunghe, vibrafono con tremolo, piano elettrico a due voci, corde di nylon, fiati con la sordina, basso quasi tutto fondamentale. Batteria più bassa, filtrata e mai identica da un colpo all'altro; gli accordi respirano con la cassa. Tutta la musica passa da un nastro caldo con chorus lento, eco in ottavi puntati e una stanza lunga e scura.
- **Pavimenti fermi.** Risolto lo sfarfallio delle superfici in movimento, più evidente sulla moquette, e le strisce scure in mezzo ad alcune stanze.
- **Gli armadi non si tradiscono più:** da quelli cattivi spuntava un pezzo di guanto.
- **Controller** (Xbox, PlayStation e simili) con vibrazione, e frecce della tastiera nei menu.

## 3.0 — 23/12/2026

- **Dentro il negozio, non sopra.** Inquadratura più bassa e vicina (da 55 a 41 gradi): il personaggio occupa quasi il doppio dello schermo. Le pareti sono alte più di due metri, superano il bordo dell'immagine e si abbassano da sole quando coprirebbero il giocatore.
- **Niente più stanze sospese nel vuoto.** Attorno a ogni stanza il reparto continua a gradoni, arredato; il vuoto resta solo sotto i salti. Lampade appese, coni e pozze di luce, ombre più lunghe, bordi dell'immagine più scuri.
- **Dodici numeri scritti a mano**, uno diverso dall'altro, ognuno con la sua preparazione e il suo ribaltamento (`src/levels/Gags.ts`). Nessuno è obbligatorio due volte e tutti hanno una strada onesta.
- **Un compagno di viaggio.** Si incontra nel Reparto 1 e la sua storia arriva fino ai titoli di coda (`src/entities/Gnuffo.ts`).
- **Contromosse.** Il gioco osserva come si gioca e risponde: pausa, passi indietro, salti a raffica, giri in tondo, soste al numeretto, schivate di fila, sempre la stessa trappola, ora del giorno, giorni di assenza, batteria, audio spento e altro (`src/core/Wits.ts`).
- **I mobili prendono appunti.** Quando si riparte, quasi una volta su due scelgono di essere cattivi quelli vicini alla strada fatta nella vita precedente.
- **Coro dei nani e corridoio dell'ombra** un poco più clementi. Risolto un caso in cui un arredo su cui si cammina poteva diventare cattivo a metà vita e chiudere l'unico passaggio.
- **Prestazioni.** Mappe divise in blocchi più piccoli, così si disegna solo ciò che si vede; sui telefoni in affanno le ombre si aggiornano meno spesso.

## 2.1 — 23/12/2026

- **Prologo.** Quindici secondi di animazione 3D a ogni nuova partita: la lampadina, il divano, l'orario di chiusura, i mobili che si svegliano. Si salta con un pulsante (o Esc, Spazio, Invio) e si rivede da Menu → Opzioni. In italiano e in inglese.
- **Inizio più morbido.** Fino al primo numeretto del Reparto 1 nessuno attacca di sorpresa: i mobili si girano a guardarti, una libreria ti cade davanti e non addosso, un suggerimento alla volta spiega come camminare e saltare. La cattiveria sale tratto per tratto e arriva al massimo dal quinto numeretto in poi.
- **Mappe più ampie.** Le piante degli otto reparti sono più larghe del 22% in entrambe le direzioni, circa metà superficie in più. I mobili restano della stessa taglia e quelli in mezzo alla stanza lasciano più spazio attorno al percorso. L'inquadratura si allontana un poco.
- **Pulsante casetta.** Sempre visibile durante il gioco, riporta al menu principale da qualunque punto. Chiede conferma una volta sola e la partita resta salvata.
- **Interfaccia rifatta con i materiali del gioco.** Pulsanti come sedute di sgabello, joystick con tappeto e pomello, cartellino del prezzo, cartelli appesi per gli annunci, menu dentro un armadio con i cassetti, sondaggio sullo schermo del totem. Le superfici usano le stesse texture dei mobili; via i riquadri neri e i contorni scuri.
- **Versione nella schermata iniziale** e questo registro.
- **Ritocchi.** Un numeretto in più nel Reparto 7, prima della scala di cubi; cubi più larghi; dal Reparto 3 in poi i mobili sono un po' più spesso cattivi, per compensare lo spazio in più; il doppio del Reparto 5 insegue con un attimo di ritardo in più. Risolto uno schermo che poteva restare nero uscendo dal gioco durante una morte.

## 2.0 — 23/12/2026

- **Niente più segnali.** Tolti gli indicatori sulle trappole: arredi innocui e arredi cattivi sono identici, e a ogni vita si rimescola chi è chi.
- **La Direzione.** Una voce che commenta, sfotte, lancia cuscini, copre lo schermo con finti avvisi e fa scappare i pulsanti.
- **Morti chiamate resi.** Timbro con il motivo, valore del cliente che scende a ogni morte, foto ricordo in bacheca, dissolvenza veloce e ripartenza immediata.
- **Mappe rifatte.** Otto reparti nuovi su più livelli, con scale, ponti, salti e percorsi in tutte le direzioni, e il resto del megastore in 3D sullo sfondo.
- **Texture dettagliate** su pavimenti, pareti e mobili.
- **Sondaggio** al totem, con conseguenze.
- **Finale nuovo.** Il Reclamo, un boss montato con i mobili che ti hanno ucciso di più, poi la Svendita totale giocabile con i crediti.
- **Schermata ORENSO** all'avvio, **italiano e inglese**, **vibrazione** dove il telefono la permette.
- I salvataggi della 1.x non sono compatibili: si conservano solo le preferenze.

## 1.1 — 23/12/2026

- **Modalità sviluppatore.** Le trappole colpiscono ma non si muore; mappa intera dall'alto, vista da lontano, nomi delle trappole, riarmo, conteggio dei colpi per reparto. Il salvataggio vero non viene toccato.

## 1.0 — dicembre 2026

- Prima versione completa: otto reparti, trappole a forma di mobile, brugola e travestimento da mobile, otto cappelli nascosti, boss finale e crediti giocabili.
- Comandi touch con joystick e pulsanti, tastiera su computer, orientamento orizzontale e verticale.
- Musica sintetizzata dal gioco ed effetti dai pacchetti KSHMR Vol. 3 (elenco in `CREDITI_AUDIO.md`).
- App installabile dal browser (PWA) e progetto pronto per Android e iPhone con Capacitor.
