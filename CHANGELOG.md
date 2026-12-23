# CLOSED! – Fuga dall'Iperarredo: registro degli aggiornamenti

La versione in uso si legge in piccolo nella schermata iniziale, in basso a destra. Per cambiarla: `src/version.ts` e `package.json`.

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
