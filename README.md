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
