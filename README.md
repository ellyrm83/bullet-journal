# Bullet Journal

Web app che trasforma automaticamente il tuo **Google Calendar** in un bullet journal:
gli impegni diventano eventi ○ e accanto scrivi attività •, note – e priorità ★.

## Cosa c'è
- **Oggi** – impegni del giorno dal calendario + log giornaliero; banner per migrare (>) le attività rimaste aperte
- **Settimana** – i 7 giorni a colpo d'occhio
- **Mese** – calendario del mese in stile bullet journal + attività del mese
- **Futuro** – log dei prossimi 6 mesi (eventi di tutto il giorno + voci programmate <)
- **Abitudini** – tracker mensile a pallini e umore del mese
- Backup/ripristino dei dati; il calendario viene **solo letto**, mai modificato
- I dati personali restano sul telefono (localStorage)

## Pubblicazione (GitHub Pages)
Settings → Pages → Branch `main`, cartella `/ (root)` → Save.
L'app sarà su `https://<utente>.github.io/bullet-journal/`.

## Collegare Google Calendar (gratis, una volta sola)
1. Vai su https://console.cloud.google.com → crea un progetto "Bullet Journal".
2. **API e servizi → Libreria** → cerca *Google Calendar API* → Abilita.
3. **Schermata consenso OAuth** → tipo *Esterno* → nome app, tua email → aggiungi te stessa come *utente di test*.
4. **Credenziali → Crea credenziali → ID client OAuth** → tipo *Applicazione web*.
   In *Origini JavaScript autorizzate* metti `https://<utente>.github.io`.
5. Copia l'**ID client** (finisce con `.apps.googleusercontent.com`) e incollalo
   in `config.js` oppure nell'app da ⚙︎ Impostazioni.

Senza ID client l'app parte in **modalità demo** con eventi di esempio.

## Beauty Planner · Viso (scheda "Beauty")
Modulo integrato nel journal, costruito per accogliere in futuro Corpo, Capelli, Unghie, Benessere e Trattamenti.
- **Oggi**: routine mattina/pomeriggio/sera con checklist, foto del prodotto, quantità, tempo, avanzamento %; giorni della settimana per ogni passaggio
- **Routine guidata**: Avanti, Indietro, Salta, Completa routine; si può interrompere e riprendere; timer per i passaggi con tempo
- **Calendario beauty**: lavanda = completata, lavanda chiara = parziale, grigio = non eseguita, punto oro = trattamento; trattamenti e appuntamenti anche ricorrenti
- **Prodotti**: 12 categorie, scheda completa (INCI, attivi, PAO, scadenza, quantità residua…), cerca, filtra, preferiti, duplica, associa alle routine
- **Dispositivi**: archivio separato con avvertenze del produttore, giorni programmati e storico utilizzo
- **Ordine di applicazione** riordinabile e **regole di compatibilità** inserite dall'utente (con fonte)
- **Scheda pelle** (9 parametri 1–5, note, reazioni, foto facoltativa con consenso) e **valutazioni prodotto** con storico e classifica
- **Progressi**: costanza, prodotti più usati, meglio valutati, evoluzione della pelle, storico trattamenti (7 g – 12 mesi)
- **PDF**: 6 tipi di pagina, A5 o A4, margine di 30 mm per agenda a 6 fori, fronte/retro con margine alternato
- Lo storico conserva i prodotti realmente usati anche se poi la routine cambia

## Trainer (scheda "Trainer")
Piano "rassoda e tonifica" costruito sui prodotti e sugli apparecchi di casa, adattato ai turni letti dal calendario.
- **Oggi**: le attività del giorno con l'orario giusto per il turno (codici F.., R1/R2, FER; oppure "Cambia giornata")
- **Settimana**: forza 3 volte non consecutive, cardio, retinale 3 sere, esfoliante, maschere, radiofrequenza e vacuum alternati, scrub, fango, Dr.pen ogni 5 settimane
- **Allenamenti**: schede Forza A/B/C, cardio e recupero, con il peso usato per ogni esercizio
- **Prodotti**: inventario completo; uno in uso per ruolo, gli altri in coda; "Finito" fa entrare il successivo
- **Progressi**: peso e misure (collo, braccio, vita, pancia, fianchi, coscia), costanza
- **Promemoria**: la settimana nel Google Calendar con avviso; i Promemoria iPhone li crea Claude

## Tutti i dispositivi (iPhone, iPad, Mac) e Apple Watch
È la **stessa app** ovunque e i dati sono **sincronizzati in tutte e due le direzioni** tramite `bullet-dati/stato.json`:
ogni dispositivo scarica la copia comune, la unisce con le proprie modifiche (unione a tre vie con l'ultima copia sincronizzata) e la rimette su GitHub.
- Collegare un dispositivo: Menu → Impostazioni → **Collega un altro dispositivo** (link con la chiave da mandare con AirDrop).
- Le foto restano sul dispositivo dove sono state fatte; account e calendari Google sono di ogni dispositivo.
- Gli impegni di Google Calendar vengono salvati nei dati (`calCache`), così li vedono anche i dispositivi senza Google.
- **Safari vecchi** (es. iPad con iOS 9): `index.html` li manda in automatico su `ipad/`, la stessa app tradotta in ES5
  (si ricrea con `node tools/build-ipad.cjs` dopo ogni modifica; sorgenti propri in `ipad/src/`). Lì si entra con la chiave GitHub.
- **Scrivi a mano** (Menu → Strumenti): riconoscimento della scrittura con il servizio di Google; in alternativa il foglio si salva
  come immagine in `bullet-dati/scritti/` e lo trascrive Claude.
- **Apple Watch**: in Oggi, sull'iPhone, "Manda al Watch" avvia il comando rapido *Bullet Watch*, che mette impegni e attività
  di oggi nei Promemoria (elenco "Bullet"); il Watch li mostra da solo.

## Spese (collegate a "Quanto resta")
- `spese-dati.js` – archivio unico delle spese (locale + `bullet-dati/spese.json`, privato), unione voce per voce
- `spese.js` – scheda "Spese del giorno" in Oggi e pulsante nel Menu
- `spese/` – l'app "Quanto resta" (`app.js`, `stile.css`): scadenze con calendario, budget per categoria, obiettivi di risparmio, debiti con l'ultima rata, riepilogo del mese e dell'anno, categorie personali
- `spese/ipad/` – la stessa app per iPad vecchi, creata da `tools/build-ipad.cjs` (correzioni in `vecchio.css`)
- Per tradurre solo alcuni file per l'iPad: `ONLY=spese.js,spese/app.js node tools/build-ipad.cjs`
