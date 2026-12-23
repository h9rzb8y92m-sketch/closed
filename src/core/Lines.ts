// Battute dell'altoparlante. Il bersaglio è sempre e solo la bravura del cliente.
export const GENERIC = [
  'Reso accettato. Motivo: inutilizzabile.', 'Pulizia in corsia sette. Di nuovo lui.', 'I mobili ringraziano per lo spettacolo.', 'Abbiamo spostato una cosa. Non le diciamo quale.',
  'Il manichino del terzo piano ci ha messo meno. È un manichino.', 'Ha mai pensato allo shopping online?', 'La sua caduta sarà registrata per migliorare il servizio.', 'È l’unico articolo che nessuno ha mai provato a rubare.',
  'Valutazione media del cliente: una stella. Su cinquecento.', 'Suggerimento del giorno: sia più bravo.', 'Il pouf ha chiesto se può rifarlo. Abbiamo detto sì.', 'Applausi, prego. No, più ironici.',
  'Sta andando esattamente come previsto. Da noi.', 'Articolo difettoso. Il cliente, non la sedia.', 'Le sedie hanno fatto una chat di gruppo su di lei.', 'Garanzia scaduta. Dignità pure.', 'Lo sgabello è in malattia dal ridere.',
  'Un bambino di sei anni ha superato questo reparto. Con gli occhi chiusi.', 'Se vuole un consiglio: a sinistra. O a destra. Tanto è uguale.', 'Abbiamo scommesso su di lei. Contro.', 'La informiamo che i mobili non sono nemmeno al massimo.',
  'Confezione danneggiata. Contenuto scarso.', 'Vuole parlare con il responsabile? È lui che ha dato l’ordine.', 'Prego, riprovi. Ci stavamo annoiando.', 'Montato male, evidentemente.', 'Ottima idea. La peggiore, ma ottima.',
  'La pianta finta ha riso. È di plastica.', 'Continui così: abbiamo appena finito i popcorn.', 'Il tappeto la conosce ormai per nome.', 'Ha sbattuto contro il suo limite. E contro un armadio.',
];
/** {k} = nome dell'arredo, {n} = quante volte ha vinto lui */
export const REPEAT = [
  '{k}: {n}. Lei: zero.', '{k} chiede se può avere un avversario vero.', '{n} volte da {k}. Comincia a sembrare affetto.', '{k} vuole farle sapere che non si è nemmeno impegnato.', '{k} sta appendendo la sua foto in camera.',
  'Ancora {k}. Ci stiamo imbarazzando noi per lei.', '{k} è stato nominato dipendente del mese. Grazie a lei.', 'Con {k} siamo a {n}. Offriamo il decimo in omaggio.',
];
export const QUICK = ['Tre secondi. Il record precedente era di un vaso.', 'Non ha fatto in tempo nemmeno a pentirsene.', 'È durato meno di uno sconto.', 'Appena uscito dalla scatola e già da buttare.', 'Velocissimo. A morire, intendo.'];
export const CLOSE = ['C’era quasi. No, scherzo.', 'Mancava pochissimo al prossimo numeretto. Peccato.', 'Così vicino. Così incapace.', 'Vede il numeretto? Lui la vede. E ride.'];
export const IDLE = ['Il cliente fermo in corsia è pregato di soffrire più in fretta.', 'Sta aspettando un commesso? Anche noi, dal 1998.', 'Se resta fermo la prezziamo.', 'Riflette? Lei?', 'Attenzione: il pavimento si sta affezionando.'];
export const AMBIENT = [
  'Si avvisa il cliente smarrito che nessuno lo sta cercando.', 'Offerta: tre schiaffi al prezzo di due. Reparto ovunque.', 'Le sedie sono pregate di non accanirsi. Scherziamo, accanitevi.', 'È stata ritrovata una dignità in corsia quattro. Il proprietario non si presenti.',
  'Il negozio chiude tra zero minuti. Da ore.', 'Per la sua sicurezza abbiamo rimosso le uscite.', 'Ricordiamo che il cliente ha sempre torto.', 'Il signore con i capelli ridicoli è pregato di guardare in alto.', 'Alle sue spalle. No, niente. Per ora.',
  'I mobili buoni sono contrassegnati. Non le diciamo come.', 'Non si fidi dei cuscini.', 'Nuova policy: gli armadi possono abbracciare.', 'Sorrida: abbiamo sedici telecamere e nessuna pietà.',
];
export const WIN = ['Numeretto valido. Non si monti la testa.', 'È arrivato fin qui. Provvederemo.', 'Complimenti. Avvisiamo il reparto successivo.', 'Un errore nostro. Non si ripeterà.', 'Bravo. Adesso le togliamo il sorriso.', 'Prossimo numero: lo stesso, tanto muore.'];
export const HURT = ['Ops.', 'Che peccato.', 'L’abbiamo visto tutti.', 'Al rallentatore è ancora meglio.', 'Rifallo.', 'In diretta sui televisori.', 'Goffo.', 'Eleganza zero.'];
/** motivi stampati sul timbro del reso */
export const REASON: Record<string, string[]> = {
  squash: ['appiattito', 'formato poster', 'ora è un tappeto', 'spessore 2 mm', 'pressato a freddo'], launch: ['consegna a domicilio', 'volato via', 'spedizione rapida', 'lancio non riuscito', 'fuori catalogo'], burn: ['ben cotto', 'bruciacchiato', 'servito caldo'],
  stars: ['in 400 pezzi', 'mancano le viti', 'da rimontare'], splash: ['lavato a 90 gradi', 'si è ristretto', 'non impermeabile'], fall: ['non guardava', 'gravità, 1 a 0', 'caduto dal catalogo', 'piano interrato'], grab: ['mangiato', 'abbracciato troppo', 'risucchiato', 'archiviato'],
};
