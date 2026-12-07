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

## Versione per iPad vecchi (cartella `ipad/`)
Per l'iPad mini con iOS 9, che non legge il JavaScript moderno: `https://<utente>.github.io/bullet-journal/ipad/`.
- È **solo consultazione**: all'apertura scarica i dati salvati dal telefono (`stato.json` nel repository `bullet-dati`) e non salva nulla su GitHub.
- Si collega con la stessa chiave GitHub del telefono: dal telefono, Beauty & Fit → Impostazioni → **Collega l'iPad** (link da mandare con AirDrop).
- Google Calendar non è disponibile (Google non accetta più iOS 9).
- La chiave resta salvata anche in un cookie, così non viene richiesta a ogni apertura.
- **✎ Scrivi a mano** (barra in alto): si scrive con penna o dito, la scrittura viene riconosciuta dal servizio di Google e le voci vanno in `bullet-dati/da-ipad.json`; il telefono le aggiunge al journal alla sincronizzazione. Se il riconoscimento non va, il foglio si salva come immagine in `bullet-dati/scritti/` e lo trascrive Claude.
- I file in `ipad/` si ricreano con `node tools/build-ipad.cjs` dopo ogni modifica dell'app (sorgenti propri in `ipad/src/`).
