# CLOSED! – Fuga dall'Iperarredo

Gioco 3D low-poly per telefono, versione 4.2.0: ti addormenti su un divano in esposizione, il megastore ha chiuso e i mobili ti odiano. Otto reparti su più livelli che cambiano a ogni morte, sei ammezzati in cui il gioco diventa un altro gioco, cunicoli e stanze da scovare, otto commissioni, quattro minigiochi, una modalità INSANE, una Direzione che commenta ogni figuraccia, un boss montato con gli arredi che ti hanno ucciso di più e una svendita finale. In italiano e in inglese.

Three.js, TypeScript, Vite. Nessun modello o texture esterna: ogni mobile e ogni materiale (legno, stoffa, mattoni, moquette) è costruito dal codice. La musica è sintetizzata in tempo reale, gli effetti mescolano sintesi e campioni.

An ORENSO ® Production.

Le novità di ogni versione sono in [CHANGELOG.md](CHANGELOG.md); il numero mostrato nella schermata iniziale si cambia in `src/version.ts`.

## Giocare

- **Dal browser, telefono o computer:** `dist/` è il sito già pronto. Con GitHub Pages attivo sul ramo `main`, cartella `/ (root)`, l'indirizzo del repository porta da solo al gioco.
- **Su Windows:** il pacchetto `CLOSED Windows` contiene `CLOSED.exe` e un `LEGGIMI.txt`. Supera i limiti di GitHub per i file del repository: va allegato a una **Release**.

## Avvio rapido sul computer

Serve Node 22 o superiore ([nodejs.org](https://nodejs.org), versione LTS).

```bash
npm install
npm run dev
```

Apri l'indirizzo che compare (di solito `http://localhost:5173`).

| Azione | Telefono | Tastiera |
| --- | --- | --- |
| Muoversi | trascina un dito sulla metà sinistra | WASD o frecce |
| Azione vicino a cartelli, bauli, totem | pulsante giallo | E |
| Salto | pulsante verde | Spazio |
| Smonta (brugola, reparto 3) | pulsante rosso | F |
| Diventa un mobile (sgabello, reparto 5) | pulsante legno | Q |
| Cappelli, bacheca, reparti, opzioni | gruccia in alto a destra | Esc |
| Torna al menu principale | casetta sotto la gruccia | clic sulla casetta |

## Provarlo sul telefono, stessa rete Wi-Fi

1. Collega computer e telefono alla **stessa rete Wi-Fi**. Le reti "ospiti" e quelle universitarie spesso isolano i dispositivi: se non funziona, usa l'hotspot del telefono e collega il computer a quello.
2. Sul computer, nella cartella del progetto:
   ```bash
   npm install
   npm run lan
   ```
   Il comando crea la versione definitiva e la pubblica sulla rete locale.
3. Nel terminale leggi la riga **Network**, per esempio `http://192.168.1.23:4173/`.
4. Se il computer chiede se accettare connessioni in entrata per Node, scegli **Consenti**.
5. Sul telefono apri quell'indirizzo con Safari (iPhone) o Chrome (Android), ruota in orizzontale e tocca per iniziare.

**Solo in orizzontale:** se il telefono o il tablet è in verticale il gioco si ferma e chiede di girarlo. Se girandolo non cambia niente, togli il blocco rotazione.

**A schermo intero:** su iPhone Condividi → Aggiungi alla schermata Home; su Android menu ⋮ → Aggiungi a schermata Home. Si apre senza le barre del browser.

**Se qualcosa non va**

- *Una striscia nera in basso, app aperta dalla Home di iPhone o iPad*: è un difetto di iOS, che fa partire l'app più bassa dello schermo. Il gioco chiede subito l'altezza piena; se iOS non la concede, si centra nello spazio visibile.
- *La pagina non si apre*: controlla il Wi-Fi, spegni eventuali VPN, verifica che il firewall non blocchi Node. Il numero dopo i due punti deve essere 4173.
- *120 Hz*: il gioco segue da solo la frequenza dello schermo (90, 120, 144, 165, 240). In *Pausa e audio* la riga «Fotogrammi al secondo» dice quanti ne disegna. Su iPhone e iPad con ProMotion Safari tiene le pagine web a 60 Hz: il gioco aggira il limite con la «Modalità 120 Hz», già attiva. Se resta a 60, l'interruttore vero è in Impostazioni → App → Safari → Avanzate → Feature Flags → *Prefer Page Rendering Updates near 60fps*, da spegnere. Con il Risparmio energetico acceso iOS non supera comunque i 60.
- *Nessun suono su iPhone*: togli la modalità silenziosa. Safari azzera l'audio delle pagine web quando l'interruttore è su muto.
- *Va a scatti*: Menu (gruccia) → Pausa e audio → *Dettagli grafici*. Di norma è su «Automatici»: il gioco passa da solo a quelli ridotti se il dispositivo non regge 60 fotogrammi al secondo. Si possono anche fissare «Completi» o «Ridotti».
- *Non vibra*: vedi il capitolo Vibrazione qui sotto.
- *Mentre modifichi il codice*: usa `npm run dev`, che pubblica anche lui sulla rete e ricarica la pagina a ogni salvataggio.

La modalità offline richiede HTTPS: su `http://192.168…` non si attiva, su GitHub Pages sì.

## Vibrazione

Ogni evento ha la sua sequenza (`src/core/Haptics.ts`): schiacciato, lanciato, caduto, bruciato, stordito, numeretto, baule, boss.

| Dove giochi | Cosa senti |
| --- | --- |
| Android, browser o app | tutto |
| iPhone, app nativa (Xcode) | tutto, con il motore aptico |
| iPhone nel browser, iOS 26.5 o successivo | solo un colpetto quando premi i pulsanti di gioco: Apple non permette altro alle pagine web |
| iPhone nel browser, da iOS 17.4 a 26.4 | tutto, in forma semplificata |
| iPad e computer | niente, non hanno il motore |

## Lingue

Italiano e inglese: pulsanti nella schermata del titolo o Menu → Opzioni → Lingua. Alla prima apertura si sceglie da sola in base al dispositivo. I testi italiani sono nel codice, le traduzioni in `src/core/en.ts`. Per aggiungere una lingua: copia `en.ts`, traduci i valori e registrala in `src/core/i18n.ts`. `node tools/lingua.mjs` elenca i testi senza traduzione.

## App per Android e iPhone (Capacitor 9)

Requisiti di Capacitor 9:

- **Node 24 o superiore** (Capacitor si rifiuta di partire con versioni precedenti)
- Android: **Android Studio 2026.1.1 o superiore**, su Mac, Windows o Linux
- iPhone: **un Mac con Xcode 27 o superiore**; l'app richiede iOS 16+

L'identificativo dell'app è in `capacitor.config.json` (`com.orenso.closed`). Se vuoi cambiarlo, fallo **prima** del primo comando: dopo la pubblicazione non si può più modificare.

### Android

```bash
npm install
npm run native:android
npx cap open android
```

`native:android` crea la cartella `android/` e imposta orizzontale, schermo intero, vibrazione, icone e splash.

1. In Android Studio attendi la fine di *Gradle Sync*.
2. Sul telefono attiva le opzioni sviluppatore (Impostazioni → Info telefono → 7 tocchi su *Numero build*) e poi *Debug USB*.
3. Collega il telefono via USB, selezionalo in alto e premi **Run ▶**.
4. **APK da passare agli amici:** menu Build → Generate App Bundles or APKs → Generate APKs. Il file è in `android/app/build/outputs/apk/debug/`.
5. **Play Store:** Build → Generate Signed App Bundle or APK → Android App Bundle. Android Studio ti fa creare una chiave di firma: conservala con la sua password, serve per ogni aggiornamento.

### iPhone

```bash
npm install
npm run native:ios
npx cap open ios
```

1. In Xcode seleziona **App** nella colonna di sinistra → *Signing & Capabilities* → spunta *Automatically manage signing* e scegli il tuo Team. Basta un Apple ID gratuito per provarlo sul tuo telefono (l'app scade dopo 7 giorni).
2. Sull'iPhone: Impostazioni → Privacy e sicurezza → *Modalità sviluppatore*, poi riavvia.
3. Collega l'iPhone, selezionalo in alto e premi **Run ▶**. Al primo avvio autorizza il profilo in Impostazioni → Generali → VPN e gestione dispositivi.
4. **TestFlight o App Store:** serve l'Apple Developer Program a pagamento. Seleziona *Any iOS Device* → Product → Archive → *Distribute App*.

### Dopo ogni modifica al gioco

```bash
npm run android   # oppure: npm run ios
```

Ricostruisce, copia i file nel progetto nativo e apre l'ambiente di sviluppo.

## Modalità sviluppatore

Gruccia (o Menu nel titolo) → Opzioni → **Modalità sviluppatore**. Le trappole attaccano come sempre, ma i colpi si contano invece di uccidere; chi cade torna sull'ultimo punto stabile, con le trappole rimescolate. Tutti i reparti sono aperti e i progressi veri restano intatti: all'uscita si ritrovano com'erano.

| Pulsante | Cosa fa |
| --- | --- |
| Mappa | mette in pausa e mostra il reparto dall'alto; tocca un numeretto o un punto del pavimento per andarci |
| Vista 1× 2× 3× | allontana la camera mentre giochi |
| Nomi | mostra il nome di ogni trappola vicina |
| Riarma | ricarica le trappole a colpo singolo, che di solito tornano pronte solo dopo una morte |

In basso a sinistra ci sono reparto, numeretto e coordinate; in alto compare il nome di chi ti ha colpito. Nel menu, *Colpi in questo reparto* riporta la classifica. Il codice è in `src/ui/DevMode.ts`.

## Passaggi segreti (soluzioni)

Uno per reparto, ognuno con una regola diversa. Dentro c'è una vite d'oro; con otto viti compare il **Reparto 0**, che porta al finale vero. Nel gioco gli indizi sono in Menu → **Segreti**.

| Reparto | Dove | Come si apre |
|---|---|---|
| 1 | sala da pranzo, armadio da cui esce neve | si entra nell'armadio |
| 2 | vivaio, in fondo a destra | si attraversa la siepe che cinque nani stanno fissando |
| 3 | viteria, parete di mattoni | tre colpi di brugola sulla «parete portante» |
| 4 | ristorante, in alto a destra | fermi tre secondi sul montavivande |
| 5 | stanza buia, espositore | trasformarsi in mobile sull'espositore vuoto |
| 6 | casse, in alto a sinistra | farsi portare dal nastro dei resi |
| 7 | cuscini nel vuoto, pedana di lato | buttarsi dove il cartello dice di non buttarsi |
| 8 | open space, porta rosa | mettere in pausa davanti alla porta, poi riprendere |

Altri due segreti stanno nella schermata iniziale: bussare più volte sull'insegna, e il codice ↑ ↑ ↓ ↓ ← → ← → B A (sul telefono: le stesse strisciate col dito, poi due tocchi). Le stanze sono in `src/levels/Secrets.ts`, il Reparto 0 in `src/levels/Floor0_Kind.ts`.

### Cunicoli, zone fuori strada, commissioni e minigiochi

Non sono segnalati e non servono per finire. Contano per la **Tessera del cliente curioso** (28 timbri, premio un cappello).

- **Cunicoli** (8): in ogni reparto due punti ai piedi di una parete sbuffano polvere. Si entra strisciando da uno e si esce dall'altro; il timbro sta a metà strada.
- **Zone fuori strada** (8): un terzo punto per reparto, stesso segnale, porta a una stanza sola. Nei reparti 3, 6 e 7 dentro c'è un minigioco.
- **Commissioni** (8): le danno i clienti con un punto interrogativo sopra la testa.
- **Minigiochi** (4): montaggio rapido (reparto 1), schiaccia il comodino (3), le tre scatole (6), bowling dei nani (7). Alla terza mano delle tre scatole la pallina è sotto il cappello del nano; al bowling i birilli si scansano dalla palla, non dal cliente che ci corre addosso.

Le coordinate di ogni ingresso sono in `src/levels/Extras.ts`; il codice è in `src/levels/Explore.ts`, `Minis.ts`, `Quests.ts`.

## Ammezzati

Uno fra un reparto e l'altro, ognuno con regole sue. `src/levels/index.ts` decide l'ordine (`ORDER`).

| N. | Nome | Che cosa cambia |
|---|---|---|
| 21 | Ufficio Reclami | code, numeretti, moduli, timbri che appiattiscono |
| 22 | Rampa carrelli | discesa in carrello, si sterza e si salta |
| 23 | Materassi, di notte | silenzio: si cammina in punta di piedi |
| 24 | Appartamento tipo | sempre la stessa stanza, finché qualcosa non torna |
| 25 | Il manuale | due dimensioni, dentro le istruzioni di montaggio |
| 26 | L'ascensore | una cabina, sette fermate |

Ogni ammezzato contiene il suo autopilota (`L.pilot`): `node tools/pilota.mjs 22` lo gioca e misura tempo e morti; `INSANE=1` davanti per l'altra modalità.

## Modalità INSANE

Dalla schermata iniziale, con una partita salvata a parte. Gli ostacoli sono quelli della zona, solo molto più tosti:

- **Di turno doppio:** i mobili del reparto sono più svelti, colpiscono da più lontano, si ricaricano subito e ce ne sono di più.
- **Insistenti:** chi ti ha appena fatto fuori resta cattivo anche nella vita dopo, e se schivi un mobile ne parte un altro vicino.
- **Ora di punta:** ogni 9-15 secondi tutto ciò che hai intorno accelera per sei secondi e mezzo. Si alterna con un guasto tipico del reparto (vento in giardino, pavimento unto in cucina, buio in ufficio).
- **Un numeretto su due è esaurito** (dopo dodici resi nello stesso tratto vengono riforniti: `MERCY` in `src/entities/Interactables.ts`), ogni urto è una caduta scomposta e i corpi restano per terra.
- **Presa che si allenta:** dopo una ventina di resi nello stesso tratto il reparto torna a velocità normale.

Gli ammezzati tengono i loro tempi. I valori stanno in `src/core/Insane.ts`, `Regia.cast` e `Kit.mad`.

## Dettagli ridotti

`src/core/Detail.ts` decide se il dispositivo regge la grafica piena. Lo fa al caricamento, se un fotogramma costa più di 6,5 ms (`Prep.ts`), e in partita, se si scende sotto i 53 fotogrammi al secondo o se uno su sei arriva in ritardo (`Game.adapt`). Il verdetto resta nel dispositivo fino alla versione successiva.

Con i dettagli ridotti si gioca a 60 fotogrammi al secondo, con risoluzione fino a 1,5×, texture senza rilievo, ombre a un campione ridisegnate un fotogramma sì e uno no, niente coni di luce, metà delle particelle e sfondo più corto. Trappole, tempi e percorsi non cambiano. `node tools/dettagli.mjs foto` misura il risparmio e controlla le scelte automatiche.

## Caricamento

Prima del titolo e prima di ogni reparto il gioco prepara materiali, forme e texture dietro la serranda, poi misura quanto corre il dispositivo e sceglie da solo risoluzione, ombre e frequenza (`src/core/Prep.ts`). Dura quanto serve: sui dispositivi veloci un paio di secondi, sui lenti di più. Il foglio di montaggio è in `src/ui/Loading.ts`.

## Ritmo e ampiezza dei reparti

- `WIDE` in `src/levels/Kit.ts` allarga o stringe la pianta di tutti i reparti senza cambiare la taglia dei mobili (ora 1,22).
- `b.L.pace` all'inizio di un reparto dosa la cattiveria tratto per tratto: 0 = i mobili guardano e basta, 1 = piena. Il Reparto 1 parte da `[0, 0.35, 0.6, 0.85]`.
- Il prologo è in `src/core/Intro.ts`: scenografia, inquadrature e battute in ordine cronologico.

## Altri comandi

| Comando | Cosa fa |
| --- | --- |
| `npm run build` | il sito in `dist/`: un solo `index.html`, più icone e file per l'uso offline |
| `npm run windows` | programma per Windows in `out-windows/CLOSED-Windows` e relativo zip (serve internet la prima volta) |
| `node tools/campioni.mjs estrai` / `unisci` | tira fuori i campioni audio da `src/assets/campioni.json`, o ce li rimette |
| `npm run build:single` | un solo file HTML in `dist-single/`, apribile con un doppio clic |
| `npm run typecheck` | controllo dei tipi |
| `npm run bot -- 4` | il bot di collaudo gioca il reparto 4 (serve Playwright: `npm i -D playwright && npx playwright install chromium`, e `npx vite --port 5199` acceso in un altro terminale) |
| `npm run bot -- chain` | partita intera dal titolo ai crediti |
| `DEV=1 npm run bot -- chain` | la stessa partita in modalità sviluppatore |
| `npm run bot -- hats` | raggiunge e apre gli 8 bauli |
| `node tools/idle.mjs` | controlla che davanti a ogni numeretto si sia al sicuro |
| `node tools/overlap.mjs` | controlla che le stanze non si sovrappongano |
| `node tools/buchi.mjs all v` | da ogni punto raggiungibile prova tutte le direzioni: trova dove si esce dalla mappa o si resta incastrati |
| `node tools/sfarfallio.mjs all` | trova le superfici che sfarfallano, con le foto |
| `node tools/trappole.mjs` | controlla che ogni trappola colpisca davvero |
| `node tools/ingombri.mjs` | mobili compenetrati, a mezz'aria o dentro i muri |
| `node tools/segreti.mjs` / `zero.mjs` | apre gli otto passaggi, attraversa il Reparto 0 fino al finale vero |
| `node tools/esplora.mjs` / `favori.mjs` | attraversa cunicoli e zone nascoste; svolge commissioni e minigiochi |
| `node tools/pilota.mjs 21` | fa giocare un ammezzato all'autopilota |
| `node tools/insane.mjs` | cadute ed eventi della modalità INSANE |
| `node tools/coda.mjs` | la fila dell'Ufficio Reclami e i rulli che partono da vicino |
| `node tools/strati.mjs` | superfici sovrapposte che possono sfarfallare |
| `node tools/ritorno.mjs all` | dopo una morte ogni trappola dev'essere tornata al suo posto, visibile |
| `node tools/tremolio.mjs` | misura lo sfarfallio dei pavimenti con la camera in movimento |
| `node tools/carica.mjs` | schermate di caricamento, dall'avvio al secondo reparto |
| `node tools/volo.mjs` / `ripeti.mjs` | in INSANE lancia il cliente ovunque e controlla dove atterra; trova i suoni che partono a raffica |
| `node tools/trailer.mjs prova` / `gira` / `suono` / `monta` | rifà il trailer dal gioco vero; il copione è in `tools/trailer-scene.mjs` (serve ffmpeg) |
| `node tools/fluido.mjs 120 1` | fluidità su uno schermo a 120 Hz |
| `node tools/vibra.mjs` | simula cinque dispositivi e mostra che cosa vibrerebbe |
| `node tools/primo.mjs 1` | un giocatore alle prime armi, che non schiva nulla: quante volte arriva al numeretto dopo |
| `node tools/prologo.mjs` | prologo fotogramma per fotogramma e durata |
| `node tools/ui.mjs` | fotografa tutte le schermate dell'interfaccia (aggiungi larghezza e altezza per altri formati) |
| `node tools/casa.mjs` | prova la casetta in ogni situazione di gioco |

Aggiungendo `#collaudo` all'indirizzo, l'oggetto `__G` è disponibile nella console del browser: per esempio `__G.game.goto(5)` porta al reparto 5.

## Dove mettere le mani

```
src/core       loop a passo fisso, Direzione, battute, lingue, vibrazione, input, audio, salvataggi
src/graphics   catalogo dei mobili, texture procedurali, protagonista e cappelli, particelle
src/entities   giocatore, trappole, oggetti interattivi, boss
src/levels     costruttore di livelli e un file per reparto
src/ui         HUD, menu, bacheca, sondaggio, marchio ORENSO, modalità sviluppatore
native-res     icone e splash per i progetti nativi
desktop        versione per Windows (Electron): finestra, schermo intero, grandezza dell'interfaccia
tools          collaudo e pacchettizzazione, non finiscono nel gioco
```

- **Quanto ti odiano:** `hate` in cima a `src/core/Regia.ts` moltiplica, reparto per reparto, la probabilità che un arredo sia cattivo (1 = più buoni, 2 = quasi tutti cattivi). Nello stesso file ci sono la frequenza dei dispetti (`nextT`) e degli innocenti che cambiano idea (`wakeT`).
- **Chi è cattivo:** nei reparti `b.cast(2, 4, …)` sceglie a ogni vita da 2 a 4 colpevoli nel gruppo; `.maybe(0.6)` dà a un arredo il 60% di probabilità di partenza.
- **Tempi delle trappole:** nel file del reparto (`speed`, `period`, `delay`, `trigR`, `wind`). Valori più lunghi, più facile.
- **Arredamento:** `b.dress(stanza, { k, wall, mid, live })` riempie una stanza di mobili; `live` è la quota di quelli che potrebbero essere vivi.
- **Aspetto dell'interfaccia:** `src/style.css`; le superfici (legno, stoffa, cartone, vernice) nascono dalle texture del gioco in `src/ui/materials.ts`.
- **Battute della Direzione:** `src/core/Lines.ts`.
- **Velocità, salto, raggio del giocatore:** in cima a `src/entities/Player.ts`.
- **Musica:** `src/core/songs.ts`, in notazione testuale; `lp`, `dlp`, `echo`, `rev`, `dust` regolano il suono di ogni brano. I timbri e il nastro sono in `src/core/AudioEngine.ts`. `node tools/suona.mjs /tmp/musica 24` registra ogni brano in un WAV.
- **Un nuovo reparto:** copia un file di `src/levels`, registralo in `src/levels/index.ts`.

## Marchi e licenze

- I campioni audio vengono da *Sounds of KSHMR Vol. 3* (elenco in `CREDITI_AUDIO.md`). Prima di una pubblicazione commerciale verifica che la tua licenza copra l'uso nei videogiochi.
- Font: Lilita One e Fredoka, licenza SIL Open Font.
- `npm audit` segnala una dipendenza di `@capacitor/cli`: è uno strumento che gira solo sul tuo computer e non entra nel gioco.
