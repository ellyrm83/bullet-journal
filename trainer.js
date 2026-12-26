/* Trainer — il piano "rassoda e tonifica" di Elisa, dentro il Bullet Journal.
   Legge i turni dal Google Calendar (codici F.., R1/R2, FER) e ogni giorno costruisce:
   routine viso e collo, cura del corpo, apparecchi, allenamento e abitudini, con gli orari
   adattati al turno. Prodotti e apparecchi sono quelli che Elisa ha in casa: uno in uso per
   ruolo, gli altri in coda; quando uno finisce, il successivo entra nella routine da solo. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, dk, fromDk, addDays, today, fmt, sameDay, startOfWeek } = A;
const pad = n => String(n).padStart(2, '0');
const hm = m => `${pad(Math.floor(((m % 1440) + 1440) % 1440 / 60))}:${pad(((m % 60) + 60) % 60)}`;
const toMin = s => { const [h, m] = String(s || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const wdOf = d => (d.getDay() + 6) % 7;
const ti = (n, s = 18) => I.ic(n, s, 'mi');

// =====================================================================
// INVENTARIO (dalle foto). stato: uso | coda | occasionale | attenzione | fuori
// ruolo: il "posto" nella routine; in coda = prende il posto quando finisce quello in uso
// =====================================================================
const P = (id, name, brand, zona, ruolo, stato, note = '') => ({ id, name, brand, zona, ruolo, stato, note });
const INV = [
  // ---------- VISO E COLLO ----------
  P('avene', 'Acqua termale', 'Avène', 'Viso', 'f_acqua', 'uso', 'Al mattino al posto del detergente, e dopo il Dr.pen.'),
  P('tonico', 'Triple Collagen Toner', 'Medicube', 'Viso', 'f_tonico', 'uso'),
  P('tonico2', 'PDRN Pink Niacinamide Milky Toner', 'Medicube', 'Viso', 'f_tonico', 'coda'),
  P('melab3', 'Mela B3 siero', 'La Roche-Posay', 'Viso', 'f_siero_am', 'uso', 'Niacinamide: va bene ogni mattina, anche col retinale la sera.'),
  P('kojic', 'Kojic Acid Turmeric Mist Serum', 'Medicube', 'Viso', 'f_siero_am', 'coda'),
  P('repairhero', 'The Repair Hero', 'Yepoda', 'Viso', 'f_siero_am', 'coda'),
  P('occhi', 'Abeille Royale crema occhi', 'Guerlain', 'Viso', 'f_occhi', 'uso'),
  P('occhi2', 'The Eyes Cream', 'Yepoda', 'Viso', 'f_occhi', 'coda'),
  P('occhisiero', 'Abeille Royale siero occhi', 'Guerlain', 'Viso', 'f_occhi', 'coda'),
  P('jelly', 'Collagen Jelly Cream', 'Medicube', 'Viso', 'f_crema_am', 'uso'),
  P('vitac', 'Deep Vita C Capsule Cream', 'Medicube', 'Viso', 'f_crema_am', 'coda'),
  P('hydramilk', 'Multi-Peptide Hydra Milk', 'Freshly', 'Viso', 'f_crema_am', 'coda'),
  P('collo', 'PDRN Collagen Gua Sha Neck Cream', 'Medicube', 'Collo', 'f_collo', 'uso'),
  P('sprayha', 'Spray molecolare acido ialuronico viso-collo', 'Collistar', 'Collo', 'f_collo', 'coda'),
  P('spf', 'Centella Water-Fit Sun Serum SPF 50+', 'Skin1004', 'Viso', 'f_spf', 'uso', 'Tutti i giorni, anche d\'inverno: con il retinale è obbligatoria.'),
  P('calmbalm', 'The Calm Balm (struccante)', 'Yepoda', 'Viso', 'f_strucco', 'uso'),
  P('bifasico', 'Struccante bifasico occhi e labbra (2 flaconi)', 'Fior di Magnolia', 'Viso', 'f_strucco_occhi', 'uso'),
  P('micellare', 'Acqua micellare gel purificante al carbone', 'Garnier', 'Viso', 'f_strucco', 'coda'),
  P('filorga', 'Mousse detergente', 'Filorga', 'Viso', 'f_deterge', 'uso', 'Delicata: perfetta anche nelle sere del retinale.'),
  P('bubble', 'The Bubble Double (detergente con acido salicilico)', 'Yepoda', 'Viso', 'f_deterge', 'coda'),
  P('foam', 'PDRN Pink Glutathione Cleansing Foam', 'Medicube', 'Viso', 'f_deterge', 'coda'),
  P('retinal', 'Retinal Shot Tightening Booster', 'Celimax', 'Viso', 'f_retinoide', 'uso', 'Il prodotto più efficace per la compattezza di viso e collo. 3 sere a settimana, non attorno agli occhi.'),
  P('b5siero', 'Hyalu B5 siero', 'La Roche-Posay', 'Viso', 'f_siero_pm', 'uso'),
  P('anr', 'Advanced Night Repair', 'Estée Lauder', 'Viso', 'f_siero_pm', 'coda'),
  P('pdrnserum', 'PDRN Pink Peptide Serum', 'Medicube', 'Viso', 'f_siero_pm', 'coda', 'Ottimo anche con il Booster Pro.'),
  P('egf', 'EGF NAD Firming Serum', 'Medicube', 'Viso', 'f_siero_pm', 'coda'),
  P('bionoble', 'Siero acido ialuronico bio', 'Bionoble', 'Viso', 'f_siero_pm', 'coda'),
  P('peptaronic', 'Peptaronic serum', 'SNP Prep', 'Viso', 'f_siero_pm', 'coda'),
  P('rougj', 'SmartFiller siero effetto simil-botulino', 'Rougj', 'Viso', 'f_siero_pm', 'coda'),
  P('roc', 'Derm Correxion siero rassodante in stick', 'RoC', 'Viso', 'f_siero_pm', 'coda'),
  P('b5crema', 'Hyalu B5 crème suractivée', 'La Roche-Posay', 'Viso', 'f_crema_pm', 'uso'),
  P('progression', 'Progression (+) crema ricca antirughe', 'Rilastil', 'Viso', 'f_crema_pm', 'coda'),
  P('revitalift', 'Revitalift notte', "L'Oréal", 'Viso', 'f_crema_pm', 'coda'),
  P('vea', 'Vea Lipogel', 'Vea', 'Viso', 'f_crema_pm', 'occasionale', 'Per labbra o zone secche.'),
  P('zeropad', 'Zero Pore Pad (AHA/BHA)', 'Medicube', 'Viso', 'f_esfolia', 'uso', 'Mai nella stessa sera del retinale.'),
  P('purifyhero', 'The Purify Hero (BHA)', 'Yepoda', 'Viso', 'f_esfolia', 'coda'),
  P('wrapping', 'Collagen Night Wrapping Mask', 'Medicube', 'Viso', 'f_maschera', 'uso'),
  P('midnight', 'The Midnight Magic sleeping mask', 'Yepoda', 'Viso', 'f_maschera', 'coda'),
  P('ctox', 'The C-Tox mud mask', 'Yepoda', 'Viso', 'f_argilla', 'uso'),
  P('mudmask', 'Zero Pore Blackhead Mud Mask', 'Medicube', 'Viso', 'f_argilla', 'coda'),
  P('mist', 'The Mist Have (spray viso)', 'Yepoda', 'Viso', 'f_acqua', 'coda'),
  P('mela_hydro', 'Hydro gel eye patches', 'essence', 'Viso', '', 'occasionale', 'Mattine stanche dopo il turno presto.'),
  P('eyepatch', 'PDRN Pink Caffeine Collagen Eye Patch', 'Medicube', 'Viso', '', 'occasionale', 'Mattine stanche dopo il turno presto.'),
  P('chanel', 'Le Lift campioncini (crema, siero, occhi, notte)', 'Chanel', 'Viso', '', 'occasionale', 'Da usare in viaggio o finire subito: i campioncini aperti non si conservano.'),
  P('hydrot', 'Hydrotenseur fiale effetto lifting', 'Rilastil', 'Viso', '', 'occasionale', 'Per le occasioni: effetto tensore immediato.'),
  P('bioinf', 'BioInfusion+ (microinfusione anti-età)', 'Bioceutica', 'Viso', '', 'occasionale', 'Ha i microaghi: non nella settimana del Dr.pen e non con il retinale.'),
  P('biovol', 'BioVolume+ labbra', 'Bioceutica', 'Viso', '', 'occasionale'),
  P('herborian', 'CC cream', 'Herborian', 'Viso', '', 'occasionale', 'Come base colorata: mettila sopra il solare, non al posto.'),
  P('sheet', 'Maschere in tessuto (Biodance, Medicube, Caraseoul, Oslo Skin Lab, Plantifique V-Line, Garnier labbra)', 'Varie', 'Viso', '', 'occasionale', 'Una a settimana al posto della maschera notte, oppure prima di un\'uscita.'),
  P('tape', 'Face Lift Tape', 'HaiolorPro', 'Viso', '', 'occasionale', 'Effetto solo temporaneo.'),
  P('selftan_face', 'Chocolate Self-Tanning Serum viso', 'Freshly', 'Viso', '', 'occasionale'),
  // ---------- CORPO ----------
  P('masderm', 'RF Body Firming 1 L', 'Masderm', 'Corpo', 'b_corpo', 'uso', 'Tutto il corpo, ogni giorno dopo la doccia. Va bene anche con l\'apparecchio a radiofrequenza.'),
  P('clarins', 'Body Firming extra-firming cream', 'Clarins', 'Corpo', 'b_corpo', 'coda'),
  P('collistarcorpo', 'Crema rassodante rimodellante intensiva', 'Collistar', 'Corpo', 'b_corpo', 'coda'),
  P('fiordimagnolia', 'Trattamento rassodante corpo', 'Fior di Magnolia', 'Corpo', 'b_corpo', 'coda'),
  P('liporeducer', 'Liporeducer crema rimodellante', 'Rilastil', 'Corpo', 'b_corpo', 'coda'),
  P('betaburner', 'Beta-Burner Sculpting Treatment', 'Freshly', 'Corpo', 'b_corpo', 'coda'),
  P('defence', 'Defence Body Hydraboost fluido 24h', 'BioNike', 'Corpo', 'b_corpo', 'coda', 'Idratante semplice per le giornate di pelle irritata.'),
  P('guamcosce', 'Crema interno cosce e braccia', 'Guam', 'Braccia e cosce', 'b_braccia', 'uso'),
  P('legserum', 'Hyaluronic Energy Body Serum (gambe stanche)', 'Freshly', 'Gambe', 'b_gambe', 'uso', 'Dopo i turni lunghi in piedi.'),
  P('fangogel', 'FangoGel caldo-freddo gambe', 'Guam', 'Gambe', 'b_gambe', 'coda'),
  P('rilolio', 'Elasticizzante olio', 'Rilastil', 'Corpo', 'b_olio', 'uso', 'Per far scorrere il vacuum.'),
  P('botolio', 'Anti-Cellulite Intensive Oil', 'B.O.T.', 'Corpo', 'b_olio', 'coda'),
  P('golden', 'Golden Radiance Body Oil', 'Freshly', 'Corpo', 'b_olio', 'coda'),
  P('cocco', 'Olio di cocco', 'NaturaleBio', 'Corpo', 'b_olio', 'coda', 'Va bene per il massaggio drenante del corpo; non usarlo sul viso.'),
  P('lierac', 'Phytolastil Soluté (smagliature)', 'Lierac', 'Corpo', 'b_smagliature', 'uso', 'Solo dove ci sono le smagliature, sera.'),
  P('scrub', 'Scrub doccia purificante tè matcha', 'Naturaverde', 'Corpo', 'b_scrub', 'uso'),
  P('dove', 'Exfoliating body scrub', 'Dove', 'Corpo', 'b_scrub', 'coda'),
  P('fanghi', 'Fanghi d\'alga formula gelificata', 'Guam', 'Corpo', 'b_fango', 'uso', 'Pratico risciacquo, adatto a tutte le pelli.'),
  P('fangocrema', 'Fangocrema Tourmaline', 'Guam', 'Corpo', 'b_fango', 'coda'),
  P('guampatch', 'Patches pancia e fianchi Algacollagen', 'Guam', 'Pancia e fianchi', '', 'occasionale', '8 patch = 4 settimane. Effetto modesto: usali se ti piace, non sono indispensabili.'),
  P('bands', 'Bands braccia azione fredda', 'Guam', 'Braccia', '', 'occasionale'),
  P('seno1', 'Oleo-siero voluminizzante seno', 'Collistar', 'Décolleté', '', 'occasionale'),
  P('seno2', 'Attivi Puri collagene + acido ialuronico seno', 'Collistar', 'Décolleté', '', 'occasionale'),
  P('seno3', 'Hydro-patch rassodante seno', 'Collistar', 'Décolleté', '', 'occasionale'),
  P('valquer', 'Gel conduttore alta efficacia 1 L', 'Valquer', 'Apparecchi', 'b_gel', 'uso', 'Per radiofrequenza e microcorrenti.'),
  P('somatoline', 'Somatoline emulsione (farmaco)', 'Manetti & Roberts', 'Corpo', '', 'attenzione', 'È un farmaco con ormone tiroideo: leggi il foglietto. Non usarlo con problemi di tiroide o di cuore, e chiedi al medico se prendi altri farmaci.'),
  P('calore', 'Fanghi d\'alga calore attivo (cellulite radicata)', 'Guam', 'Corpo', '', 'attenzione', 'Scalda molto: no con capillari fragili, pelle sensibile o gambe gonfie.'),
  P('whitening', 'Vitamin C Whitening Cream ascelle', 'senza marca', 'Corpo', '', 'attenzione', 'Prodotto di provenienza poco chiara: controlla ingredienti e scadenza prima di usarlo.'),
  P('selftan', 'Bronzing Self-Tanning Cream', 'Freshly', 'Corpo', '', 'occasionale'),
  P('deo', 'Deodorante in crema', 'Freshly', 'Corpo', '', 'fuori'),
  P('scholl', 'Pedorex trattamento anti-callosità', 'Scholl', 'Piedi', '', 'occasionale', 'Ogni sera per 7 giorni, poi al bisogno.'),
  P('footpeel', 'Foot Peel Mask (Plantifique family, uomo, fragola; Dr. Scholl\'s)', 'Varie', 'Piedi', '', 'occasionale', 'Una ogni 4–6 settimane.'),
  P('calze', 'Calze per riflessologia plantare', '', 'Piedi', '', 'fuori'),
  // ---------- DENTI, INTIMO ----------
  P('denti', 'Purple Powder e Hismile V34', 'esmile / Hismile', 'Denti', '', 'fuori'),
  P('intimo', 'Linea intima (Chilly, Vagisil, Vidermina, eco Bio Boutique)', 'Varie', 'Intimo', '', 'fuori'),
  // ---------- CAPELLI ----------
  P('olaplex', 'Olaplex n. 0, 3, 4, 5, 6, 7, 9', 'Olaplex', 'Capelli', '', 'fuori', 'Manca solo il n. 8 (maschera).'),
  P('capelli_tratt', 'K18, Kérastase Elixir Ultime e maschera, Shu Uemura (2 sieri notte), Redken, Karseell, Biopoint, PS Pro Bond', 'Varie', 'Capelli', '', 'fuori'),
  P('capelli_cute', 'Siero ricrescita: Bio-Pilixin, Skin First Hair Density, Hair Growth Serum, olio rosmarino, Redken Thickening', 'Varie', 'Capelli', '', 'fuori', 'Usane uno alla volta per almeno 3 mesi, altrimenti non capisci quale funziona.'),
  P('capelli_style', 'Styling: shampoo secchi (5), lacche, mousse, spray volume, termoprotettori, Bed Head, ghd, Mulac', 'Varie', 'Capelli', '', 'fuori'),
  // ---------- PROFUMI ----------
  P('profumi', 'Profumi e acque profumate (circa 28)', 'Varie', 'Profumi', '', 'fuori')
];
const DEV = [
  P('booster', 'Booster Pro (nero e bianco)', 'Medicube', 'Viso e collo', 'd_viso', 'uso', 'Microcorrenti/ultrasuoni: segui le modalità del manuale.'),
  P('liftplus', 'Lift Plus 60 Second Face Lift', 'Lift Plus', 'Viso e collo', 'd_viso', 'uso', 'Microcorrenti, sempre con il gel conduttore.'),
  P('guasha', 'Gua sha in acciaio', '', 'Collo e viso', 'd_collo', 'uso'),
  P('drpen', 'Dr.pen M8S (microneedling)', 'Dr.pen', 'Viso e collo', 'd_pen', 'uso', 'Max 0,5 mm a casa, testina sterile nuova ogni volta.'),
  P('roller', 'Dermaroller 0,5 mm', 'Klem Organics', 'Viso', 'd_pen', 'coda', 'Alternativa al Dr.pen: mai insieme.'),
  P('rf', 'Apparecchio a 4 piastre (radiofrequenza)', '', 'Corpo', 'd_rf', 'uso', 'Controlla sul manuale tempi e intensità.'),
  P('vacuum', 'Vacuum Therapy Machine', '', 'Cosce e glutei', 'd_vacuum', 'uso', 'Intensità bassa: se compaiono lividi, abbassa o fermati.'),
  P('tesmed', 'Rullo anticellulite', 'Tesmed', 'Cosce e braccia', 'd_rullo', 'uso'),
  P('spazzola', 'Spazzola a secco in legno', '', 'Corpo', 'd_secco', 'uso'),
  P('kessa', 'Guanti kessa', '', 'Corpo', 'd_secco', 'coda'),
  P('ultrasuoni', 'Spatola a ultrasuoni', '', 'Viso', '', 'occasionale', 'Pulizia profonda una volta a settimana.'),
  P('sauna', 'Sauna facciale', 'Beper', 'Viso', '', 'occasionale', 'Prima della maschera all\'argilla.'),
  P('aspira', 'Aspira punti neri 65 kPa', '', 'Viso', '', 'occasionale', 'Solo intensità bassa, mai sul contorno occhi.'),
  P('altrivisodev', 'Apparecchio con testina in metallo e rullo a 4 sfere', '', 'Viso', '', 'occasionale'),
  P('ipl', 'Epilatore a luce pulsata', '', 'Corpo', '', 'fuori', 'Non nelle zone appena trattate con radiofrequenza o vacuum.'),
  P('capellidev', 'Dyson Airwrap, piastre, ferro, spazzole termiche, spazzola LED', 'Varie', 'Capelli', '', 'fuori')
];

// =====================================================================
// ALLENAMENTI (attrezzatura di casa: manubri, bilanciere, panca, elastici, cyclette, tapis roulant)
// =====================================================================
const WO = {
  A: { name: 'Forza A · gambe e glutei', min: 45, ex: [
    ['Riscaldamento', '5 min cyclette', ''],
    ['Goblet squat con manubrio', '3 × 10–12', 'Petto alto, scendi finché le cosce sono parallele al pavimento.'],
    ['Affondi indietro con manubri', '3 × 10 per gamba', 'Ginocchio davanti sopra la caviglia.'],
    ['Stacco rumeno con manubri o bilanciere', '3 × 10', 'Schiena dritta, spingi il bacino indietro.'],
    ['Hip thrust con la schiena sulla panca', '3 × 12', 'Manubrio sul bacino, stringi i glutei in alto 1 secondo.'],
    ['Abduzioni con elastico', '3 × 15 per lato', 'Per fianchi ed esterno coscia.'],
    ['Plank', '3 × 30 s', ''],
    ['Defaticamento', '5 min stretching', '']] },
  B: { name: 'Forza B · braccia, schiena e spalle', min: 40, ex: [
    ['Riscaldamento', '5 min cyclette + rotazioni delle braccia', ''],
    ['Rematore con manubrio appoggiata alla panca', '3 × 10 per braccio', ''],
    ['Distensioni su panca con manubri', '3 × 10', ''],
    ['Lento avanti seduta con manubri', '3 × 10', ''],
    ['Estensioni tricipiti sopra la testa', '3 × 12', 'È l\'esercizio chiave per la pelle sotto le braccia.'],
    ['Curl bicipiti', '3 × 12', ''],
    ['Pull-apart con elastico', '3 × 15', 'Postura e spalle.'],
    ['Dead bug', '3 × 10 per lato', 'Pancia piatta a terra, lenta.'],
    ['Defaticamento', '5 min stretching', '']] },
  C: { name: 'Forza C · tutto il corpo e punto vita', min: 45, ex: [
    ['Riscaldamento', '5 min tapis roulant', ''],
    ['Stacco con bilanciere', '3 × 8', 'Carico che ti lascia 2 ripetizioni di riserva.'],
    ['Step-up sulla panca con manubri', '3 × 10 per gamba', ''],
    ['Piegamenti (anche sulle ginocchia)', '3 × 8–10', ''],
    ['Rematore con elastico', '3 × 12', ''],
    ['Ponte glutei a terra', '3 × 15', ''],
    ['Plank laterale', '3 × 20 s per lato', 'Per fianchi e punto vita.'],
    ['Defaticamento', '5 min stretching', '']] },
  cardio: { name: 'Cardio · camminata in salita o cyclette', min: 30, ex: [
    ['Tapis roulant in salita', '30 min', 'Pendenza 6–10%, passo veloce: respiri forte ma riesci a parlare. In alternativa cyclette 30 min.']] },
  cardiobreve: { name: 'Cardio breve', min: 20, ex: [
    ['Cyclette o camminata', '20 min', 'Ritmo comodo: dopo il turno conta muoversi, non sfinirsi.']] },
  runna: { name: 'Corsa del piano Runna', min: 35, ex: [
    ['Sessione Runna', 'come da app', 'Segui la sessione del giorno nell\'app Runna. Dopo: 5 min di stretching.']] },
  camminata: { name: 'Camminata veloce e corpo libero all\'aperto', min: 30, ex: [
    ['Riscaldamento', '5 min di camminata tranquilla', ''],
    ['Camminata veloce', '4 min', 'Passo svelto, braccia che lavorano: respiri forte ma riesci a parlare.'],
    ['Squat a corpo libero', '1 min', 'Poi riparti con la camminata veloce.'],
    ['Camminata veloce', '4 min', ''],
    ['Affondi alternati in avanti', '1 min', ''],
    ['Camminata veloce', '4 min', ''],
    ['Piegamenti con le mani su una panchina o un muretto', '1 min', ''],
    ['Camminata veloce', '4 min', ''],
    ['Step-up su un gradino', '1 min', ''],
    ['Defaticamento', '5 min di camminata lenta + allungamento polpacci', '']] },
  pilates: { name: 'Pilates posturale', min: 30, ex: [
    ['Respirazione', '2 min', 'Supina, ginocchia piegate: inspira dal naso allargando le costole, espira tirando l\'ombelico verso la colonna.'],
    ['Gatto-mucca', '8 lenti', 'A quattro zampe, una vertebra alla volta.'],
    ['Ponte con arrotolamento', '2 × 8', 'Sali vertebra per vertebra, scendi piano.'],
    ['Cento (versione con piedi a terra)', '5 cicli da 10', 'Testa e spalle sollevate, braccia che pompano, pancia piatta.'],
    ['Stretching di una gamba', '2 × 10', 'Una gamba al petto, l\'altra lunga; alterna.'],
    ['Sollevamenti laterali della gamba da sdraiata', '2 × 12 per lato', 'Per fianchi e esterno coscia.'],
    ['Nuotata a pancia in giù', '3 × 20 s', 'Braccia e gambe opposte alternate, sguardo a terra.'],
    ['Plank sugli avambracci', '3 × 20–30 s', ''],
    ['Allungamento finale', '3 min', 'Posizione del bambino e torsione da sdraiata.']] },
  yoga: { name: 'Yoga dolce', min: 25, ex: [
    ['Respiro e centratura', '2 min', 'Seduta comoda, spalle morbide.'],
    ['Saluto al sole lento', '3 giri', 'Senza fretta, segui il respiro.'],
    ['Guerriero 2 e triangolo', '30 s per lato', ''],
    ['Cane a testa in giù', '5 respiri', 'Ginocchia anche piegate.'],
    ['Torsione da seduta', '5 respiri per lato', 'Aiuta punto vita e schiena.'],
    ['Ponte', '3 × 5 respiri', ''],
    ['Rilassamento finale', '5 min', 'Sdraiata, occhi chiusi.']] },
  mobilita: { name: 'Recupero attivo', min: 20, ex: [
    ['Passeggiata all\'aperto', '20–30 min', ''],
    ['Stretching gambe, schiena e spalle', '10 min', '']] }
};

// =====================================================================
// STATO
// =====================================================================
function T() {
  const S = A.state();
  const t = S.trainer = S.trainer || {};
  t.since = t.since || dk(today());
  t.inv = t.inv || {};            // id → { stato, finito:'YYYY-MM-DD' }
  t.done = t.done || {};          // 'YYYY-MM-DD' → { taskId: true }
  t.ex = t.ex || {};              // 'YYYY-MM-DD' → { exIndex: true }
  t.over = t.over || {};          // 'YYYY-MM-DD' → tipo giornata scelto a mano
  t.weights = t.weights || [];    // [{date, kg}]
  t.measures = t.measures || [];  // [{date, braccio, vita, pancia, fianchi, coscia, collo}]
  t.loads = t.loads || {};        // 'A:1' → '8 kg'
  t.lastPen = t.lastPen || '';
  t.goal = t.goal || 15;
  t.diary = t.diary || {};       // 'YYYY-MM-DD' → { energia, sonnoOre, sonnoQ, gonfiore, fame, dolori:[], intens, pelle:[], ciclo, note }
  t.set = Object.assign({ wake: '08:00', bed: '23:00', gcal: {} }, t.set || {});
  return t;
}
const save = () => A.save();
const statoOf = p => (T().inv[p.id] && T().inv[p.id].stato) || p.stato;
const ALL = () => INV.concat(DEV);
// prodotto in uso per un ruolo (il primo "uso"; se non c'è, il primo in coda)
function inUse(ruolo) {
  const list = ALL().filter(p => p.ruolo === ruolo);
  return list.find(p => statoOf(p) === 'uso') || list.find(p => statoOf(p) === 'coda') || null;
}
const nm = ruolo => { const p = inUse(ruolo); return p ? `<b>${esc(p.name)}</b>${p.brand ? ' <span class="muted">' + esc(p.brand) + '</span>' : ''}` : '<span class="muted">nessun prodotto</span>'; };
function finish(id) {
  const p = ALL().find(x => x.id === id); if (!p) return '';
  let next = null;
  if (p.ruolo) { next = ALL().find(x => x.ruolo === p.ruolo && x.id !== id && statoOf(x) === 'coda'); if (next) T().inv[next.id] = { stato: 'uso' }; }
  T().inv[id] = { stato: 'finito', finito: dk(today()), next: next ? next.id : '' };
  save();
  return next ? `Finito! Da domani usi ${next.name}.` : 'Segnato come finito.';
}

// =====================================================================
// TURNI DAL CALENDARIO
// =====================================================================
const KINDS = {
  riposo: ['Riposo', 'Giornata libera: allenamento lungo e trattamenti'],
  presto: ['Turno presto', 'Routine veloce al mattino, movimento dopo il turno'],
  centrale: ['Turno centrale', 'Routine prima, movimento dopo il turno'],
  pomeriggio: ['Turno pomeriggio', 'Mattina libera: allenamento e cura prima di uscire'],
  sera: ['Turno serale', 'Mattina per te, sera solo l\'essenziale'],
  libero: ['Nessun turno nel calendario', 'La tratto come giornata libera: se lavori, scegli il turno qui sotto']
};
function shiftOf(evs, key) {
  const ov = T().over[key];
  if (ov && ov.kind) return Object.assign({ manual: true }, ov);
  // 1° i turni definitivi di InTurno, 2° il calendario (gli eventi senza orario tipo "AVP" vengono ignorati)
  const it = A.inturnoDay ? A.inturnoDay(key) : null;
  if (it) {
    if (it.k !== 'lavoro') return { kind: 'riposo', label: (it.l || (it.k === 'ferie' ? 'FER' : 'Riposo')) + ' · InTurno' };
    const s0 = Math.round(it.s * 60); let e0 = Math.round(it.e * 60); if (e0 <= s0) e0 += 1440;
    return { kind: s0 < 9 * 60 ? 'presto' : s0 < 13 * 60 ? 'centrale' : s0 < 17 * 60 ? 'pomeriggio' : 'sera', start: s0, end: e0, label: (it.l ? it.l + ' · ' : '') + 'InTurno' };
  }
  const codes = (A.state().settings.codes || []).filter(c => c.code);
  for (const e of evs) {
    const t = String(e.title || '').trim();
    if (/(^|[^A-Za-z0-9])(R1|R2|FER|FERIE|RIPOSO|MALATTIA)($|[^A-Za-z0-9])/i.test(t)) return { kind: 'riposo', label: t };
  }
  for (const e of evs) {
    const t = String(e.title || '').trim();
    const c = codes.find(c => new RegExp('(^|[^A-Za-z0-9])' + c.code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Za-z0-9])', 'i').test(t));
    let s = null, en = null;
    if (c && c.from) { s = toMin(c.from); en = c.to ? toMin(c.to) : s + 360; }
    else { const m = t.match(/(^|[^A-Za-z0-9])F(\d{1,2})($|[^A-Za-z0-9])/i); if (m) { s = +m[2] * 30; en = s + 360; } }
    if (s == null && !e.allDay && /turno|lavoro|fco|aeroporto/i.test(t)) { s = e.start.getHours() * 60 + e.start.getMinutes(); en = e.end.getHours() * 60 + e.end.getMinutes(); if (en <= s) en += 1440; }
    if (s != null) {
      if (!e.allDay && e.start && (e.start.getHours() || e.start.getMinutes()) && !c) { s = e.start.getHours() * 60 + e.start.getMinutes(); en = e.end.getHours() * 60 + e.end.getMinutes(); if (en <= s) en += 1440; }
      if (en <= s) en += 1440;
      return { kind: s < 9 * 60 ? 'presto' : s < 13 * 60 ? 'centrale' : s < 17 * 60 ? 'pomeriggio' : 'sera', start: s, end: en, label: t };
    }
  }
  return { kind: 'libero' };
}
const isFree = sh => sh.kind === 'riposo' || sh.kind === 'libero';

// =====================================================================
// PIANO DELLA SETTIMANA
// =====================================================================
async function weekInfo(ws) {
  let evs = [];
  try { evs = await A.fetchEvents(ws, addDays(ws, 7)); } catch { evs = []; }
  const by = A.byDay(evs);
  const days = [];
  for (let i = 0; i < 7; i++) { const d = addDays(ws, i), key = dk(d); days.push({ d, key, i, sh: shiftOf(by[key] || [], key), run: (by[key] || []).some(e => /corsa|camminata\/corsa|run\b|🏃/i.test(e.title)) }); }
  return { days, auth: !!A.needAuth };
}
function planWeek(days) {
  const P = days.map(() => ({ wo: null, face: null, body: null, retinal: false, exfol: false, mask: false, clay: false, scrub: false, dry: false, fango: false, pen: false }));
  // allenamenti di forza: 3, preferendo riposi, poi mattine libere, non attaccati
  const score = x => isFree(x.sh) ? 3 : x.sh.kind === 'pomeriggio' || x.sh.kind === 'sera' ? 2 : x.sh.end && x.sh.end <= 15 * 60 ? 1 : 0;
  const order = days.slice().sort((a, b) => score(b) - score(a) || a.i - b.i);
  const picked = [];
  for (const x of order) { if (picked.length === 3) break; if (score(x) > 0 && !picked.some(p => Math.abs(p - x.i) === 1)) picked.push(x.i); }
  for (const x of order) { if (picked.length === 3) break; if (score(x) > 0 && !picked.includes(x.i)) picked.push(x.i); }
  picked.sort((a, b) => a - b).forEach((i, n) => { P[i].wo = 'ABC'[n]; P[i].dry = true; });
  // i giorni con la corsa di Runna: la corsa è il cardio del giorno, niente forza
  days.forEach((x, i) => { if (x.run) { if (P[i].wo && P[i].wo.length === 1) P[i].wo = null; P[i].wo = 'runna'; } });
  // se la corsa ha tolto un allenamento di forza, lo sposto in un altro giorno libero
  const have = P.filter(p => p.wo && p.wo.length === 1).length;
  if (have < 3) { const free = order.filter(x => !P[x.i].wo && score(x) > 0 && !P.some((p, j) => p.wo && p.wo.length === 1 && Math.abs(j - x.i) === 1)); free.slice(0, 3 - have).forEach(x => { P[x.i].wo = 'X'; P[x.i].dry = true; }); }
  let n = 0; P.forEach(p => { if (p.wo && p.wo.length === 1) p.wo = 'ABC'[n++ % 3]; });
  // cardio negli altri giorni, un giorno di recupero attivo
  let rest = false;
  let cn = 0, yg = false;
  days.forEach((x, i) => { if (P[i].wo) return; if (!rest && (i === 6 || (i > 0 && P[i - 1].wo === 'C'))) { P[i].wo = 'pilates'; rest = true; return; }
    if (x.sh.kind === 'presto' || x.sh.kind === 'centrale') { P[i].wo = !yg ? 'yoga' : 'cardiobreve'; yg = true; return; }
    P[i].wo = cn++ % 2 === 0 ? 'camminata' : 'cardio'; });
  // Dr.pen: se sono passate almeno 5 settimane, in una sera libera
  const lp = T().lastPen ? fromDk(T().lastPen) : null;
  const penDue = lp && (days[0].d - lp) / 864e5 >= 31;
  if (penDue) { const f = days.find(x => isFree(x.sh) && x.i >= 1) || days[6]; P[f.i].pen = true; }
  const penI = P.findIndex(p => p.pen);
  const nearPen = i => penI >= 0 && Math.abs(i - penI) <= 3;
  // pelle in recupero: nei 3 giorni dopo un microneedling (Dr.pen, dermaroller, Bioceutica) niente attivi né apparecchi viso
  const lpd = T().lastPen ? fromDk(T().lastPen) : null;
  days.forEach((x, i) => { const g = lpd ? Math.round((x.d - lpd) / 864e5) : 99; P[i].heal = g >= 0 && g <= 3; });
  const healing = i => P[i].heal;
  // retinale 3 sere non consecutive
  const ret = [0, 2, 4, 6, 1, 3, 5].filter(i => !nearPen(i) && !healing(i));
  const r3 = [];
  for (const i of ret) { if (r3.length === 3) break; if (!r3.some(j => Math.abs(j - i) === 1)) r3.push(i); }
  r3.forEach(i => P[i].retinal = true);
  // sere senza retinale: esfoliante 2, maschera notte 1
  const non = days.map((x, i) => i).filter(i => !P[i].retinal && !P[i].pen && !healing(i) && !(penI >= 0 && Math.abs(i - penI) <= 2));
  non.filter(i => !P[i - 1] || !P[i - 1].retinal).slice(0, 2).forEach(i => P[i].exfol = true);
  const m = non.find(i => !P[i].exfol); if (m != null) P[m].mask = true;
  // apparecchio viso: 4 mattine con tempo (no turno presto), alternando Booster Pro e Lift Plus
  let f = 0;
  days.forEach((x, i) => { if (f < 4 && x.sh.kind !== 'presto' && !P[i].pen && !healing(i) && !(penI >= 0 && i === penI + 1)) { P[i].face = f % 2 ? 'liftplus' : 'booster'; f++; } });
  // corpo: radiofrequenza e vacuum alternati, 3 sere, preferendo giorni senza forza
  const bodyOrder = days.slice().sort((a, b) => ((P[a.i].wo || '').length > 1 ? 0 : 1) - ((P[b.i].wo || '').length > 1 ? 0 : 1) || (isFree(b.sh) - isFree(a.sh)) || a.i - b.i)
    .filter(x => !(x.sh.kind === 'sera'));
  let bd = 0; const bodyDays = [];
  for (const x of bodyOrder) { if (bd === 3) break; if (!bodyDays.some(j => Math.abs(j - x.i) === 1)) { bodyDays.push(x.i); bd++; } }
  bodyDays.sort((a, b) => a - b).forEach((i, n) => P[i].body = n % 2 ? 'vacuum' : 'rf');
  // scrub 2 volte (non il giorno del vacuum), fango 1 volta in una giornata libera
  let sc = 0; [1, 5, 3, 0, 4, 2, 6].forEach(i => { if (sc < 2 && P[i].body !== 'vacuum' && !(sc && P[i - 1] && P[i - 1].scrub)) { P[i].scrub = true; sc++; } });
  const fd = days.find(x => isFree(x.sh) && !P[x.i].body) || days.find(x => isFree(x.sh)) || days[6];
  P[fd.i].fango = true; if (!P[fd.i].retinal && !P[fd.i].pen && !P[fd.i].heal) { P[fd.i].clay = true; P[fd.i].exfol = false; }
  return P;
}

// =====================================================================
// COMPITI DEL GIORNO (con orario)
// =====================================================================
function tasksFor(x, p) {
  const sh = x.sh, out = [];
  const wake = toMin(T().set.wake), bed = toMin(T().set.bed);
  let am, wo, evening;
  if (sh.kind === 'presto') { am = sh.start - 60; wo = sh.end + 90; evening = Math.min(bed, 21 * 60 + 30) - 30; }
  else if (sh.kind === 'centrale') { am = sh.start - 75; wo = sh.end + 60; evening = bed - 45; }
  else if (sh.kind === 'pomeriggio') { am = Math.max(wake + 30, 8 * 60); wo = Math.min(am + 60, sh.start - 150); evening = sh.end + 40; }
  else if (sh.kind === 'sera') { am = Math.max(wake + 30, 8 * 60 + 30); wo = am + 75; evening = sh.end + 30; }
  else { am = Math.max(wake + 30, 8 * 60 + 30); wo = 10 * 60; evening = bed - 60; }
  if (wo < am + 30) wo = am + 30;
  const late = sh.end && sh.end >= 21 * 60;
  const strength = p.wo && p.wo.length === 1;

  // ---- viso mattina
  const express = sh.kind === 'presto';
  out.push({ id: 'am', t: am, icon: 'sun', title: express ? 'Viso e collo · mattina veloce' : 'Viso e collo · mattina', min: express ? 5 : 12, steps: [
    !express && ['Detersione', `${nm('f_acqua')} su un dischetto, oppure solo acqua tiepida`],
    !express && ['Tonico', nm('f_tonico')],
    ['Siero', `${nm('f_siero_am')} su viso <b>e collo</b>`],
    p.face && !express && ['Apparecchio', p.face === 'booster' ? `<b>Booster Pro</b> <span class="muted">Medicube</span> · 5–8 min, dal centro del viso verso le orecchie, poi lungo il collo verso la clavicola. Va bene sopra il siero.` : `<b>Lift Plus</b> con ${nm('b_gel')} · 60 secondi per zona: guance, mandibola, fronte, sempre dal centro verso le orecchie; sul collo dall\'alto verso la clavicola. Poi togli il gel.`],
    !express && ['Contorno occhi', nm('f_occhi')],
    ['Crema', `${nm('f_crema_am')} su viso e collo`],
    !express && ['Collo', `${nm('f_collo')} · stendila scendendo dalla mandibola verso la clavicola`],
    ['Protezione solare', `${nm('f_spf')} · 2 dita: viso, collo e décolleté${p.heal ? ' (dopo il microneedling è ancora più importante)' : ''}`]
  ].filter(Boolean) });

  // ---- spazzola a secco + allenamento + doccia e corpo
  const w = WO[p.wo];
  if (w) {
    const woT = sh.kind === 'riposo' || sh.kind === 'libero' ? wo : wo;
    out.push({ id: 'wo', t: woT, icon: 'peso', title: w.name, min: w.min, workout: p.wo, steps: [['Allenamento', `${w.ex.length} esercizi · circa ${w.min} min · tocca per aprire la scheda`]] });
  }
  const shower = (w ? (out.find(o => o.id === 'wo').t + (w.min || 30) + 10) : am + 20);
  out.push({ id: 'body', t: shower, icon: 'drop', title: 'Doccia e corpo', min: p.scrub ? 15 : 10, steps: [
    p.dry && ['Prima della doccia', `${nm('d_secco')} a pelle asciutta, 3–5 min, sempre dai piedi verso il cuore e dalle mani verso le spalle`],
    p.scrub && ['Scrub', `${nm('b_scrub')} su cosce, glutei, fianchi, pancia e braccia`],
    ['Fine doccia', '30 secondi di acqua fresca sulle gambe, dal basso verso l\'alto'],
    ['Corpo', `${nm('b_corpo')} su tutto il corpo, massaggio circolare dal basso verso l\'alto`],
    ['Braccia e interno cosce', nm('b_braccia')],
    ['Rullo', `${nm('d_rullo')} su cosce e glutei, 3 min per gamba (facoltativo)`]
  ].filter(Boolean) });
  if (sh.kind && sh.kind !== 'riposo' && sh.kind !== 'libero' && (sh.end - sh.start) >= 300)
    out.push({ id: 'legs', t: sh.end + 20, icon: 'drop', title: 'Gambe dopo il turno', min: 5, steps: [['Gambe', `${nm('b_gambe')} dalle caviglie alle ginocchia, poi gambe in alto 5 min`]] });

  // ---- apparecchio corpo: la sera se sei a casa, altrimenti dopo la doccia del mattino
  const devT = sh.end && sh.end > 19 * 60 && (sh.kind === 'pomeriggio' || sh.kind === 'sera') ? shower + 15 : sh.end && sh.end > 17 * 60 ? sh.end + 75 : 18 * 60 + 30;
  if (p.body) out.push(p.body === 'rf'
    ? { id: 'rf', t: devT, icon: 'wand', title: 'Radiofrequenza · pancia, fianchi e braccia', min: 25, steps: [
      ['Prepara', `pelle pulita e asciutta, ${nm('b_gel')} (o ${nm('b_corpo')}) in strato sottile`],
      ['Pancia e fianchi', '10 min, movimenti circolari lenti, sempre in movimento'],
      ['Braccia', '5 min per braccio, dal gomito verso l\'ascella'],
      ['Attenzione', 'Niente radiofrequenza su pelle irritata, appena depilata o in gravidanza. Tempi e intensità: quelli del manuale.']] }
    : { id: 'vac', t: devT, icon: 'wand', title: 'Vacuum · cosce e glutei', min: 25, steps: [
      ['Prepara', `${nm('b_olio')} su cosce e glutei, abbondante`],
      ['Trattamento', 'Intensità bassa, 10 min per gamba: dal ginocchio verso l\'inguine, glutei verso l\'alto'],
      ['Attenzione', 'Se compaiono lividi o capillari rossi abbassa l\'intensità o salta la seduta. Mai su vene varicose.']] });

  // ---- fango
  if (p.fango) out.push({ id: 'fango', t: isFree(sh) ? 16 * 60 : evening - 60, icon: 'jar', title: 'Fango d\'alga · pancia, fianchi e cosce', min: 40, steps: [
    ['Applica', `${nm('b_fango')} in strato spesso su pancia, fianchi e cosce`],
    ['Posa', 'Avvolgi nella pellicola, 30 min (intanto fai la maschera viso)'],
    ['Risciacqua', `poi ${nm('b_corpo')}`]] });

  // ---- Dr.pen
  if (p.pen) out.push({ id: 'pen', t: evening - 30, icon: 'wand', title: 'Dr.pen · viso e collo', min: 30, steps: [
    ['Prima', 'Pelle struccata e detersa, disinfettata. Testina sterile NUOVA. Niente brufoli attivi o herpes nella zona.'],
    ['Trattamento', `${nm('d_pen')} a 0,5 mm con ${nm('f_siero_pm')}, a zone, passaggi incrociati`],
    ['Dopo', `solo ${nm('f_acqua')} e ${nm('f_siero_pm')}. Niente retinale, acidi, trucco e apparecchi per 3 giorni; solare ogni mattina.`]] });

  // ---- viso sera
  const pmSteps = [
    ['Struccaggio', `${nm('f_strucco')}${'<br>'}occhi e labbra: ${nm('f_strucco_occhi')}`],
    ['Detersione', nm('f_deterge')]
  ];
  if (p.pen) { /* sera già coperta dal Dr.pen */ }
  else if (p.heal) pmSteps.push(['Pelle in recupero', `dopo il microneedling solo prodotti lenitivi: ${nm('f_siero_pm')} su viso e collo. Niente retinale, acidi, maschere all\'argilla e apparecchi fino al 4° giorno.`]);
  else if (p.retinal) pmSteps.push(['Retinale', `${nm('f_retinoide')} · una dose grande come un pisello per viso e collo, a pelle asciutta. Evita il contorno occhi e gli angoli di naso e bocca.`]);
  else if (p.clay) pmSteps.push(['Maschera all\'argilla', `${nm('f_argilla')} 10 min, poi risciacqua`], ['Siero', nm('f_siero_pm')]);
  else if (p.exfol) pmSteps.push(['Esfoliante', `${nm('f_esfolia')} · un pad su viso e collo, non sciacquare`], ['Siero', nm('f_siero_pm')]);
  else pmSteps.push(['Siero', nm('f_siero_pm')]);
  if (!p.pen) {
    pmSteps.push(['Contorno occhi', nm('f_occhi')]);
    pmSteps.push(p.mask ? ['Maschera notte', `${nm('f_maschera')} al posto della crema, si tiene tutta la notte`] : ['Crema', `${nm('f_crema_pm')} su viso e collo`]);
    if (p.heal) pmSteps.push(['Collo', `${nm('f_collo')} stesa con le dita, senza gua sha né pressione sulle zone trattate`]); else pmSteps.push(['Collo e gua sha', `${nm('f_collo')} poi ${nm('d_collo')} 3 min, in drenaggio: prima apri la zona sopra la clavicola con qualche passata leggera; poi sul viso dal centro verso le orecchie (fronte, zigomi, mandibola); infine dietro l\'orecchio e giù lungo i lati del collo fino alla clavicola. Pressione leggera, 5 passate per zona`]);
    if (!late) pmSteps.push(['Smagliature', `${nm('b_smagliature')} solo dove servono`]);
  }
  out.push({ id: 'pm', t: evening, icon: 'moon', title: p.heal ? 'Viso e collo · sera delicata (pelle in recupero)' : p.retinal ? 'Viso e collo · sera con retinale' : p.pen ? 'Viso · sera dopo il Dr.pen' : 'Viso e collo · sera', min: late ? 8 : 12, steps: p.pen ? [] : pmSteps });

  // ---- abitudini
  out.push({ id: 'habits', t: 12 * 60 + 30, icon: 'heart', title: 'Abitudini del giorno', min: 0, steps: [
    ['Acqua', '2 litri nell\'arco della giornata (al lavoro tieni la bottiglietta)'],
    ['Proteine', 'una porzione a ogni pasto, dentro il tuo piano'],
    ['Passi', isFree(sh) ? '8.000 passi' : 'in turno contano anche i passi in aeroporto']] });
  out.push({ id: 'bed', t: sh.kind === 'presto' ? Math.min(bed, 22 * 60) : bed, icon: 'moon', title: 'A letto', min: 0, steps: [['Sonno', 'Dormire 7 ore aiuta pelle, fame e recupero muscolare quanto le creme.']] });
  return out.sort((a, b) => a.t - b.t);
}

// =====================================================================
// VISTE
// =====================================================================
let sub = 'oggi', subArg = null, day = today(), wk = startOfWeek(today()), filt = 'tutti';
A.sub = (old => () => (curView() === 'trainer' ? 'trainer:' + sub + ':' + (subArg || '') + ':' + dk(day) + ':' + dk(wk) : old()))(A.sub || (() => ''));
const curView = () => (document.querySelector('#tabs .active') || {}).dataset?.view;
function go(s, arg = null) { sub = s; subArg = arg; A.setView('trainer'); }
A.goto = A.goto || {}; A.goto.trainer = go;
const NAV = [['oggi', 'Oggi', 'today'], ['settimana', 'Settimana', 'week'], ['prodotti', 'Prodotti', 'bottle'], ['progressi', 'Progressi', 'chart'], ['imposta', 'Impostazioni', 'gear']];
function shell(title, sub2, body, back) {
  return `<div class="beauty trainer"><div class="bnav">${NAV.map(([k, l, ic]) => `<button data-t="nav" data-s="${k}" class="${k === sub || (k === 'oggi' && ['scheda', 'diario'].includes(sub)) || (k === 'settimana' && sub === 'allenamenti') ? 'on' : ''}">${I.ic(ic, 20)}<span>${l}</span></button>`).join('')}</div>
    <div class="bhead">${back ? `<button class="bback" data-t="nav" data-s="${back}">‹</button>` : ''}<div><h1>${title}</h1>${sub2 ? `<div class="bsub">${sub2}</div>` : ''}</div></div>${body}</div>`;
}
async function dayData(d) {
  const ws = startOfWeek(d), info = await weekInfo(ws), plan = planWeek(info.days), x = info.days[wdOf(d)];
  return { x, p: plan[wdOf(d)], tasks: tasksFor(x, plan[wdOf(d)]), auth: info.auth };
}
function progressOf(key, tasks) { const dn = T().done[key] || {}, n = tasks.filter(t => dn[t.id]).length; return { n, tot: tasks.length, pct: tasks.length ? Math.round(n / tasks.length * 100) : 0 }; }
function ring(pct, size = 58) {
  const r = size / 2 - 5, c = 2 * Math.PI * r;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#E3D6EE" stroke-width="5"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#9B7FB8" stroke-width="5" stroke-linecap="round" stroke-dasharray="${c * pct / 100} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="${size / 4.2}" fill="#6E6E6E" font-family="Montserrat,sans-serif">${pct}%</text></svg>`;
}
function shiftLine(sh) {
  const k = KINDS[sh.kind] || KINDS.libero;
  return `${esc(k[0])}${sh.start != null ? ` · ${hm(sh.start)}–${hm(sh.end)}` : ''}${sh.label ? ` <span class="muted">(${esc(sh.label)})</span>` : ''}${sh.manual ? ' <span class="muted">· scelto da te</span>' : ''}`;
}
async function vOggi() {
  const { x, tasks, auth } = await dayData(day), key = x.key, pr = progressOf(key, tasks), dn = T().done[key] || {};
  const isToday = sameDay(day, today()), nowM = new Date().getHours() * 60 + new Date().getMinutes();
  const next = isToday ? tasks.find(t => !dn[t.id] && t.t >= nowM - 30) : null;
  const head = `<div class="bcard gold tday"><div class="tdayrow">${ring(pr.pct)}<div><div class="tshift">${shiftLine(x.sh)}</div><div class="muted">${esc((KINDS[x.sh.kind] || KINDS.libero)[1])}</div>
      ${next ? `<div class="tnext">Adesso: <b>${esc(next.title)}</b> alle ${hm(next.t)}</div>` : pr.pct === 100 ? '<div class="tnext">Tutto fatto. Brava ♡</div>' : ''}</div></div>
      <div class="tdaynav"><button class="bbtn sm ghost" data-t="dprev">‹</button><button class="bbtn sm ghost" data-t="dtoday">Oggi</button><button class="bbtn sm ghost" data-t="dnext">›</button><button class="bbtn sm ghost" data-t="kind">Cambia giornata</button></div></div>
    ${auth ? `<div class="bcard"><p class="muted">${A.calSaved && A.calSaved() ? `Questi turni sono la copia salvata il ${esc(new Date(A.calSaved()).toLocaleString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))}: i cambi fatti dopo non ci sono. ` : ''}Collega Google Calendar (tasto ⟳ in alto) così leggo i tuoi turni.</p></div>` : ''}`;
  const openId = (next || tasks.find(t => !dn[t.id]) || {}).id;
  const card = t => `<div class="ttask ${dn[t.id] ? 'done closed' : t.id === openId ? '' : 'closed'}">
      <div class="ttop"><button class="chk" data-t="check" data-id="${t.id}" aria-label="Fatto">${dn[t.id] ? '✓' : ''}</button>
        <div class="ttime">${hm(t.t)}</div><div class="ttitle" data-t="${t.workout ? 'scheda' : 'open'}" data-id="${t.id}" data-w="${t.workout || ''}"><b>${esc(t.title)}</b>${t.min ? `<span class="muted"> · ${t.min} min</span>` : ''}${t.steps.length && !t.workout ? '<span class="tcar">⌄</span>' : ''}</div></div>
      ${t.steps.length && !t.workout ? `<ol class="tsteps">${t.steps.map(([l, d]) => `<li><span class="tl">${esc(l)}</span> ${d}</li>`).join('')}</ol>` : ''}
      ${t.workout ? `<button class="bbtn sm sage" data-t="scheda" data-w="${t.workout}">Apri la scheda dell'allenamento</button>` : ''}</div>`;
  const G = [['sun', 'Mattina', t => t.t < 12 * 60], ['sunset', 'Giorno', t => t.t >= 12 * 60 && t.t < 18 * 60], ['moon', 'Sera', t => t.t >= 18 * 60]];
  const list = G.map(([ic, lab, f]) => { const g = tasks.filter(f); if (!g.length) return ''; const n = g.filter(t => dn[t.id]).length;
    return `<div class="bcard tgroup"><div class="tgh">${ti(ic, 20)} <b>${lab}</b><span class="muted">${n}/${g.length}</span></div>${g.map(card).join('')}</div>`; }).join('');
  const MQ = ['Cosa voglio fare per me questa settimana, anche di piccolo?', 'Di cosa è capace il mio corpo che a volte dimentico?', 'Cosa mi ha fermata finora, e quale primo passo posso fare oggi?', 'Una cosa di cui sono fiera dell\'ultima settimana:', 'Come voglio sentirmi tra un mese? Cosa mi avvicina a quella sensazione?', 'Cosa posso lasciare andare per stare meglio?'];
  const isMind = wdOf(day) === 1, mk2 = 'mind-' + key; T().mind = T().mind || {};
  const mind = isMind ? `<div class="bcard gold"><div class="tgh">${ti('heart', 20)} <b>Martedì della mente</b></div>
    <p class="muted">Ci si allena prima con la testa e poi con il corpo. Prenditi due minuti per rispondere:</p>
    <p><b>${MQ[Math.floor(day.getTime() / 6048e5) % MQ.length]}</b></p>
    <textarea class="tmind" data-mind="${mk2}" rows="3" placeholder="Scrivi qui…">${esc(T().mind[mk2] || '')}</textarea></div>` : '';
  const dia = await diaryParts(x);
  const diary = `<details class="bcard tdiary" ${dia.has ? '' : 'open'}><summary>${ti('pen', 20)} <b>Come ti senti oggi</b>${dia.has ? '<span class="muted"> · salvato ✓</span>' : ''}</summary>
    <div class="tdaynav"><button class="bbtn sm sage" data-t="hkpaste">${I.ic('heart', 14)} Dati da Salute e Fitness</button></div>${dia.health}${dia.form}</details>`;
  return shell(isToday ? 'Il tuo piano di oggi' : fmt(day, { weekday: 'long', day: 'numeric', month: 'long' }), isToday ? fmt(day, { weekday: 'long', day: 'numeric', month: 'long' }) : '', head + mind + list + diary);
}
document.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.mind) { T().mind = T().mind || {}; T().mind[t.dataset.mind] = t.value; A.save(); } });
async function vSettimana() {
  const info = await weekInfo(wk), plan = planWeek(info.days);
  const L = { A: 'Forza A', B: 'Forza B', C: 'Forza C', runna: 'Corsa Runna', cardio: 'Cardio 30\'', cardiobreve: 'Cardio 20\'', mobilita: 'Recupero', camminata: 'Camminata power', pilates: 'Pilates', yoga: 'Yoga' };
  const rows = info.days.map((x, i) => { const p = plan[i], tasks = tasksFor(x, p), pr = progressOf(x.key, tasks);
    const tags = [p.wo && L[p.wo], p.retinal && 'Retinale', p.exfol && 'Esfoliante', p.mask && 'Maschera notte', p.clay && 'Argilla', p.face && (p.face === 'booster' ? 'Booster Pro' : 'Lift Plus'), p.body && (p.body === 'rf' ? 'Radiofrequenza' : 'Vacuum'), p.scrub && 'Scrub', p.dry && 'Spazzola a secco', p.fango && 'Fango', p.pen && 'Dr.pen', p.heal && 'Viso in recupero'].filter(Boolean);
    return `<div class="bcard tweek ${sameDay(x.d, today()) ? 'today' : ''}" data-t="goday" data-day="${x.key}"><div class="twh"><b>${fmt(x.d, { weekday: 'long', day: 'numeric' })}</b><span class="muted">${pr.n}/${pr.tot}</span></div>
      <div class="muted">${shiftLine(x.sh)}</div><div class="ttags">${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div></div>`; }).join('');
  const head = `<div class="tdaynav"><button class="bbtn sm ghost" data-t="wprev">‹</button><button class="bbtn sm ghost" data-t="wnow">Questa settimana</button><button class="bbtn sm ghost" data-t="wnext">›</button></div>`;
  return shell('La settimana', `dal ${fmt(wk, { day: 'numeric', month: 'long' })}`, head + rows + `${Object.entries(WO).map(([k, w]) => `<div class="bcard tmini" data-t="scheda" data-w="${k}">${ti('peso')} <b>${esc(w.name)}</b> <span class="muted">· ${w.min} min</span></div>`).join('')}<div class="bcard"><p class="muted">Il piano si sistema da solo sui turni e mescola più discipline, sull\'approccio di Elena Giordani: forza 3 volte a settimana nei giorni liberi o con la mattina libera, mai due giorni di fila; camminata veloce con corpo libero, Pilates posturale, yoga dolce nei giorni corti; il martedì un momento per la mente; retinale 3 sere non consecutive; radiofrequenza e vacuum a giorni alterni.</p></div>`);
}
function vAllenamenti() {
  const body = Object.entries(WO).map(([k, w]) => `<div class="bcard" data-t="scheda" data-w="${k}"><b>${esc(w.name)}</b><div class="muted">${w.ex.length} esercizi · ${w.min} min</div></div>`).join('') +
    `<div class="bcard"><h2>Come progredire</h2><p class="muted">Usa un peso con cui le ultime 2 ripetizioni sono faticose ma pulite. Quando completi tutte le serie con facilità per 2 volte di fila, aumenta di 1–2 kg. Recupero 60–90 secondi tra le serie. Se un esercizio ti dà dolore (non fatica), fermati e sostituiscilo.</p></div>`;
  return shell('Allenamenti', 'Con la tua attrezzatura di casa', body);
}
function vScheda() {
  const k = subArg, w = WO[k]; if (!w) return vAllenamenti();
  const key = dk(day), done = (T().ex[key] || {})[k] || {};
  const body = `<div class="bcard"><ol class="tex">${w.ex.map(([n, r, d], i) => `<li class="${done[i] ? 'done' : ''}"><button class="chk" data-t="exdone" data-w="${k}" data-i="${i}">${done[i] ? '✓' : ''}</button>
      <div><b>${esc(n)}</b> <span class="treps">${esc(r)}</span>${d ? `<div class="muted">${esc(d)}</div>` : ''}
      ${/×/.test(r) && !/Plank|plank|Dead bug|Ponte|Abduzioni|Pull-apart|Piegamenti/.test(n) ? `<label class="tload">Peso usato <input data-t="load" data-k="${k}:${i}" value="${esc(T().loads[k + ':' + i] || '')}" placeholder="es. 6 kg"></label>` : ''}</div></li>`).join('')}</ol>
    <button class="bbtn sage" data-t="wodone" data-w="${k}">Allenamento completato</button></div>`;
  return shell(w.name, fmt(day, { weekday: 'long', day: 'numeric', month: 'long' }), body, 'oggi');
}
function vProdotti() {
  const ST = { uso: 'In uso', coda: 'In coda', occasionale: 'Ogni tanto', attenzione: 'Attenzione', fuori: 'Fuori dal piano', finito: 'Finito' };
  const items = ALL().map(p => Object.assign({}, p, { st: statoOf(p), dev: DEV.includes(p) }));
  const f = items.filter(p => filt === 'tutti' ? true : filt === 'apparecchi' ? p.dev : p.st === filt);
  const zones = [...new Set(f.map(p => p.zona))];
  const chips = ['tutti', 'uso', 'coda', 'occasionale', 'attenzione', 'apparecchi', 'fuori', 'finito'].map(k => `<button class="tchip ${filt === k ? 'on' : ''}" data-t="filt" data-f="${k}">${k === 'tutti' ? 'Tutti' : k === 'apparecchi' ? 'Apparecchi' : ST[k]} <span>${k === 'tutti' ? items.length : k === 'apparecchi' ? items.filter(p => p.dev).length : items.filter(p => p.st === k).length}</span></button>`).join('');
  const body = `<div class="tchips">${chips}</div>` + zones.map(z => `<div class="bcard"><h2>${esc(z)}</h2>${f.filter(p => p.zona === z).map(p => `<div class="tprod st-${p.st}">
      <div><b>${esc(p.name)}</b>${p.brand ? ` <span class="muted">${esc(p.brand)}</span>` : ''}<div class="tpst">${ST[p.st] || p.st}${p.note ? ' · ' + esc(p.note) : ''}</div></div>
      ${p.st === 'uso' ? `<button class="bbtn sm ghost" data-t="finish" data-id="${p.id}">Finito</button>` : p.st === 'finito' ? `<button class="bbtn sm ghost" data-t="restore" data-id="${p.id}">Ripristina</button>` : ''}</div>`).join('')}</div>`).join('') +
    `<div class="bcard"><p class="muted">Regola d'oro: un prodotto per ruolo alla volta. Quando premi "Finito", il primo in coda entra nella routine da solo.</p></div>`;
  return shell('Prodotti e apparecchi', `${items.filter(p => p.st === 'uso').length} in uso · ${items.filter(p => p.st === 'coda').length} in coda`, body);
}
async function vProgressi() {
  const t = T(), w = t.weights.slice().sort((a, b) => a.date.localeCompare(b.date)), first = w[0], last = w[w.length - 1];
  const lost = first && last ? (first.kg - last.kg) : 0, pct = Math.max(0, Math.min(100, Math.round(lost / t.goal * 100)));
  // costanza ultimi 28 giorni
  const days28 = [...Array(28)].map((_, i) => dk(addDays(today(), -27 + i))).filter(k => k >= t.since);
  const cons = days28.length ? Math.round(days28.filter(k => Object.keys(t.done[k] || {}).length >= 3).length / days28.length * 100) : 0;
  const wos = Object.values(t.ex).reduce((n, d) => n + Object.values(d).filter(x => x.__done).length, 0);
  const ms = t.measures.slice().sort((a, b) => a.date.localeCompare(b.date)), m0 = ms[0], m1 = ms[ms.length - 1];
  const MF = [['collo', 'Collo'], ['braccio', 'Braccio'], ['vita', 'Vita'], ['pancia', 'Pancia'], ['fianchi', 'Fianchi'], ['coscia', 'Coscia']];
  const tr = (await diaryParts({ sh: { kind: 'libero' } })).trend;
  const body = `<div class="bcard gold"><div class="tdayrow">${ring(pct, 70)}<div><b>${lost > 0 ? lost.toFixed(1) + ' kg persi' : 'Inizia segnando il peso'}</b><div class="muted">obiettivo −${t.goal} kg · ritmo sano 0,5–1 kg a settimana</div>
      <div class="muted">Costanza ultimi 28 giorni: ${cons}% · allenamenti completati: ${wos}</div></div></div></div>
    ${(() => { const k7 = [...Array(7)].map((_, i) => dk(addDays(today(), -6 + i))), H = k7.map(k => ((t.diary[k] || {}).salute) || {}), sum = f => H.reduce((a, h) => a + (h[f] || 0), 0), dd = H.filter(h => h.passi).length;
      return dd ? `<div class="bcard"><h2>Ultimi 7 giorni · Salute e Fitness</h2><div class="tgrid tdelta"><div><span class="muted">Passi al giorno</span><b>${Math.round(sum('passi') / dd).toLocaleString('it-IT')}</b></div><div><span class="muted">Km camminati</span><b>${sum('km').toFixed(1)}</b></div><div><span class="muted">Kcal bruciate</span><b>${Math.round(sum('energia')).toLocaleString('it-IT')}</b></div><div><span class="muted">Minuti esercizio</span><b>${Math.round(sum('esercizio'))}</b></div></div></div>` : ''; })()}
    <form class="bcard bform" id="tKg"><h2>Peso</h2><div class="two"><label>Data<input type="date" name="date" value="${dk(today())}"></label><label>Kg<input type="number" step="0.1" name="kg" required></label></div><button class="bbtn">Salva peso</button>
      ${w.slice(-8).reverse().map(x => `<div class="trow"><span>${fmt(fromDk(x.date), { day: 'numeric', month: 'short' })}</span><b>${x.kg} kg</b><button class="tx" data-t="delkg" data-d="${x.date}">×</button></div>`).join('')}
      <p class="muted">Pesati una volta a settimana, stesso giorno, al mattino. Il peso oscilla: conta la tendenza, non il singolo numero.</p></form>
    <form class="bcard bform" id="tMis"><h2>Misure (cm)</h2><p class="muted">Ogni 2 settimane. Per rassodare contano più delle bilance: i cm calano anche quando il peso sta fermo.</p>
      <label>Data<input type="date" name="date" value="${dk(today())}"></label><div class="tgrid">${MF.map(([k, l]) => `<label>${l}<input type="number" step="0.5" name="${k}"></label>`).join('')}</div><button class="bbtn">Salva misure</button>
      ${m0 && m1 && m0 !== m1 ? `<div class="tgrid tdelta">${MF.map(([k, l]) => m0[k] && m1[k] ? `<div><span class="muted">${l}</span><b>${(m1[k] - m0[k]) > 0 ? '+' : ''}${(m1[k] - m0[k]).toFixed(1)}</b></div>` : '').join('')}</div>` : ''}</form>`;
  return shell('Progressi', '', body + tr);
}
function vImposta() {
  const t = T();
  const body = `<form class="bcard bform" id="tSet"><h2>Orari</h2><div class="two"><label>Sveglia nei giorni liberi<input type="time" name="wake" value="${esc(t.set.wake)}"></label><label>A letto<input type="time" name="bed" value="${esc(t.set.bed)}"></label></div>
      <label>Ultimo microneedling (Dr.pen, dermaroller o Bioceutica)<input type="date" name="lastPen" value="${esc(t.lastPen)}"></label><p class="muted">Per i 3 giorni successivi il Trainer toglie retinale, acidi e apparecchi viso. Il Dr.pen viene riproposto dopo almeno 5 settimane. Se non l'hai mai usato lascia vuoto: inizia dopo 4 settimane di retinale.</p>
      <label>Chili da perdere<input type="number" name="goal" value="${t.goal}"></label><button class="bbtn">Salva</button></form>
    <div class="bcard"><h2>Notifiche</h2><p class="muted">Le notifiche arrivano sul telefono come <b>Promemoria iPhone</b>: ogni settimana chiedi a Claude "metti i promemoria del trainer" e li crea leggendo i turni.</p>
      <p class="muted">In più puoi mettere la settimana nel tuo Google Calendar: ogni attività diventa un evento con avviso all'ora giusta, anche ad app chiusa.</p>
      <button class="bbtn sage" data-t="gcalweek">Metti questa settimana nel calendario</button></div>
    <form class="bcard bform" id="tCode"><h2>Aggiornamento da Claude</h2><p class="muted">Incolla qui il link o il codice che ti prepara Claude con quello che hai fatto.</p><label>Codice<textarea name="code" rows="3"></textarea></label><button class="bbtn">Applica</button></form>
    <div class="bcard"><h2>Turni da InTurno</h2>${(() => { const tu = T().turni; return tu && tu.agg ? `<p class="muted">Ultimo aggiornamento: ${new Date(tu.agg).toLocaleString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} · ${Object.keys(tu.giorni || {}).length} giorni</p>` : ''; })()}
      <p class="muted">In InTurno: Turni → "📆 Aggiungi al calendario" → <b>"Calendario sempre aggiornato"</b> → Attiva → Aggiungi a Google. Lo fai una volta sola: da lì i cambi turno arrivano in Google Calendar e poi qui.</p></div>
    <div class="bcard"><h2>Turni</h2><p class="muted">Leggo dal calendario i codici F.. (il numero diviso 2 è l'ora di inizio, turno di 6 ore), R1, R2 e FER. Se un codice ha orari diversi, impostali in ⚙︎ Impostazioni → codici turno. Se un giorno è sbagliato, usa "Cambia giornata" in Oggi.</p></div>`;
  return shell('Promemoria e impostazioni', 'Versione Trainer 32', body);
}


// ---------- DIARIO DEL CORPO ----------
const DOL = ['Testa', 'Collo e spalle', 'Schiena', 'Pancia gonfia', 'Gambe pesanti', 'Piedi', 'Ginocchia', 'Articolazioni', 'Muscoli (dopo allenamento)', 'Stanchezza agli occhi'];
const PEL = ['Tutto bene', 'Rossore', 'Bruciore o pizzicore', 'Secchezza', 'Desquamazione', 'Brufoli', 'Gonfiore viso', 'Lividi'];
const dots = (name, val, lab) => `<div class="tdrow"><span>${lab}</span><div class="tdots">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="${name}" value="${n}" ${+val === n ? 'checked' : ''}><i>${n}</i></label>`).join('')}</div></div>`;
async function vDiario() { const r = await diaryParts(); return shell('Diario del corpo', fmt(day, { weekday: 'long', day: 'numeric', month: 'long' }), r.nav + r.health + r.form); }
async function diaryParts(x0) {
  const key = dk(day), e = T().diary[key] || {}, x = x0 || (await dayData(day)).x;
  const chips = (name, list, sel = []) => `<div class="tchips wrap">${list.map(v => `<label class="tchip ${sel.includes(v) ? 'on' : ''}"><input type="checkbox" name="${name}" value="${esc(v)}" ${sel.includes(v) ? 'checked' : ''} hidden>${esc(v)}</label>`).join('')}</div>`;
  const form = `<form class="bcard bform" id="tDia"><div class="muted">${shiftLine(x.sh)}</div>
    <button type="button" class="bbtn tmic" data-t="voice">${I.ic('mic', 16)} Parla: dimmi come ti senti</button>
    <div class="muted tmicst" id="tMicSt">Esempio: "energia tre, gambe pesanti, un po' di mal di testa, ho dormito sei ore"</div>
    <h2>Come ti senti</h2>
    ${dots('energia', e.energia, 'Energia <span class="muted">1 a terra · 5 piena</span>')}
    ${dots('gonfiore', e.gonfiore, 'Gonfiore / ritenzione <span class="muted">1 niente · 5 tanto</span>')}
    ${dots('fame', e.fame, 'Fame <span class="muted">1 poca · 5 tanta</span>')}
    <div class="two"><label>Ore di sonno<input type="number" step="0.5" min="0" max="14" name="sonnoOre" value="${esc(e.sonnoOre || '')}"></label><label>Sonno<select name="sonnoQ">${['', 'Pessimo', 'Agitato', 'Normale', 'Buono', 'Ottimo'].map((v, i) => `<option value="${i || ''}" ${+e.sonnoQ === i && i ? 'selected' : ''}>${v || '—'}</option>`).join('')}</select></label></div>
    <h2>Dolori o fastidi</h2>${chips('dolori', DOL, e.dolori)}
    ${dots('intens', e.intens, 'Quanto <span class="muted">1 lieve · 5 forte</span>')}
    <h2>Pelle</h2>${chips('pelle', PEL, e.pelle)}
    <label class="inline"><input type="checkbox" name="ciclo" ${e.ciclo ? 'checked' : ''}> Ciclo in corso</label>
    <label>Note<textarea name="note" rows="3" placeholder="Com'è andata la giornata, cosa hai notato nel corpo…">${esc(e.note || '')}</textarea></label>
    <button class="bbtn sage">Salva</button></form>`;
  // ultimi 14 giorni
  const last = [...Array(14)].map((_, i) => dk(addDays(day, -13 + i)));
  const bar = (k, f, max = 5) => { const v = (T().diary[k] || {})[f]; return `<i style="height:${v ? v / max * 100 : 0}%" title="${v || ''}"></i>`; };
  const trend = `<div class="bcard"><h2>Ultime 2 settimane</h2>
    <div class="tdtrend"><span>Energia</span><div class="tbars en">${last.map(k => bar(k, 'energia')).join('')}</div></div>
    <div class="tdtrend"><span>Gonfiore</span><div class="tbars go">${last.map(k => bar(k, 'gonfiore')).join('')}</div></div>
    <div class="tdtrend"><span>Sonno</span><div class="tbars so">${last.map(k => bar(k, 'sonnoOre', 9)).join('')}</div></div>
    <div class="tdays">${last.map(k => `<b>${fromDk(k).getDate()}</b>`).join('')}</div>
    ${last.slice().reverse().filter(k => (T().diary[k] || {}).note || ((T().diary[k] || {}).dolori || []).length).slice(0, 5).map(k => { const d = T().diary[k]; return `<div class="trow tdnote" data-t="goday-d" data-day="${k}"><span>${fmt(fromDk(k), { day: 'numeric', month: 'short' })}</span><div>${(d.dolori || []).length ? `<span class="muted">${esc(d.dolori.join(', '))}</span><br>` : ''}${esc(d.note || '')}</div></div>`; }).join('')}
    <p class="muted">Con qualche settimana di diario si vede se gambe gonfie, stanchezza o sonno dipendono dai turni presto o tardi.</p></div>`;
  const nav = `<div class="tdaynav"><button class="bbtn sm ghost" data-t="dprev">‹</button><button class="bbtn sm ghost" data-t="dtoday">Oggi</button><button class="bbtn sm ghost" data-t="dnext">›</button><button class="bbtn sm sage" data-t="hkpaste">${I.ic('heart', 14)} Dati da Salute</button></div>`;
  const hs = e.salute || {};
  const health = Object.keys(hs).length ? `<div class="bcard thk"><h2>Dall'app Salute</h2><div class="tgrid tdelta">${[['passi', 'Passi', ''], ['km', 'Camminata', ' km'], ['energia', 'Calorie bruciate', ' kcal'], ['esercizio', 'Esercizio', ' min'], ['piedi', 'Ore in piedi', ''], ['allen', 'Allenamenti', ''], ['sonno', 'Sonno', ' h'], ['battito', 'Battito a riposo', ''], ['peso', 'Peso', ' kg']].filter(([k]) => hs[k]).map(([k, l, u]) => `<div><span class="muted">${l}</span><b>${k === 'sonno' && hs[k] > 24 ? (hs[k] / 60).toFixed(1) + ' h' : hs[k] + u}</b></div>`).join('')}</div></div>` : '';
  return { nav, health, form, trend, has: !!(T().diary[key]), e };
}


// ---------- dettatura vocale per il diario ----------
const NUM = { uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, mezza: 0.5 };
const numIn = t => { const m = t.match(/(\d+(?:[.,]\d)?)|\b(uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci)\b/); return m ? (m[1] ? parseFloat(m[1].replace(',', '.')) : NUM[m[2]]) : null; };
const VMAP = [
  [/mal di testa|testa/, 'dolori', 'Testa'], [/collo|spall|cervical/, 'dolori', 'Collo e spalle'], [/schiena|lombar/, 'dolori', 'Schiena'],
  [/pancia gonfia|gonfia la pancia|pancia/, 'dolori', 'Pancia gonfia'], [/gambe pesanti|gambe gonfie|gambe/, 'dolori', 'Gambe pesanti'], [/piedi|piede/, 'dolori', 'Piedi'],
  [/ginocch/, 'dolori', 'Ginocchia'], [/articolazion/, 'dolori', 'Articolazioni'], [/indolenzit|dolori muscolari|muscoli/, 'dolori', 'Muscoli (dopo allenamento)'], [/occhi stanchi|occhi/, 'dolori', 'Stanchezza agli occhi'],
  [/rossore|arrossat/, 'pelle', 'Rossore'], [/brucia|pizzica/, 'pelle', 'Bruciore o pizzicore'], [/secca|secchezza|tira/, 'pelle', 'Secchezza'], [/spella|desquam/, 'pelle', 'Desquamazione'],
  [/brufol/, 'pelle', 'Brufoli'], [/viso gonfio|faccia gonfia/, 'pelle', 'Gonfiore viso'], [/livid/, 'pelle', 'Lividi']
];
function applyVoice(text) {
  const f = document.getElementById('tDia'); if (!f) return;
  const t = text.toLowerCase();
  const tick = (name, val) => { const el = [...f.querySelectorAll(`input[name="${name}"]`)].find(i => i.value === val); if (el && !el.checked) { el.checked = true; const c = el.closest('.tchip'); if (c) c.classList.add('on'); } };
  const radio = (name, v) => { v = Math.max(1, Math.min(5, Math.round(v))); const el = f.querySelector(`input[name="${name}"][value="${v}"]`); if (el) el.checked = true; };
  VMAP.forEach(([re, name, val]) => { if (re.test(t)) tick(name, val); });
  const seg = (re) => { const m = t.match(re); return m ? numIn(m[0]) : null; };
  let v;
  if ((v = seg(/energia[^,.;]*/)) != null) radio('energia', v);
  else if (/stanchissima|distrutta|a terra|sfinita/.test(t)) radio('energia', 1); else if (/stanca/.test(t)) radio('energia', 2); else if (/piena di energia|benissimo|in forma/.test(t)) radio('energia', 5);
  if ((v = seg(/gonfiore[^,.;]*|ritenzione[^,.;]*/)) != null) radio('gonfiore', v); else if (/molto gonfia|gonfissima/.test(t)) radio('gonfiore', 4); else if (/gonfia/.test(t)) radio('gonfiore', 3);
  if ((v = seg(/fame[^,.;]*/)) != null) radio('fame', v); else if (/tanta fame|affamata/.test(t)) radio('fame', 4);
  if ((v = seg(/dormit[^,.;]*|sonno[^,.;]*/)) != null && v <= 14) { const so = f.querySelector('[name=sonnoOre]'); so.value = /e mezza|e mezzo/.test(t) ? v + 0.5 : v; }
  if (/dormito male|notte agitata|non ho dormito/.test(t)) f.querySelector('[name=sonnoQ]').value = '2'; else if (/dormito bene/.test(t)) f.querySelector('[name=sonnoQ]').value = '4';
  if (/forte|tanto male|molto male/.test(t)) radio('intens', 4); else if (/un po'|leggero|lieve/.test(t)) radio('intens', 2);
  if (/ciclo|mestruazion/.test(t)) f.querySelector('[name=ciclo]').checked = true;
  const n = f.querySelector('[name=note]'); n.value = (n.value ? n.value.trim() + '\n' : '') + text.charAt(0).toUpperCase() + text.slice(1);
}
let rec = null;
function startVoice(btn) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, st = document.getElementById('tMicSt');
  if (!SR) { const n = document.querySelector('#tDia [name=note]'); if (n) n.focus(); if (st) st.textContent = 'Qui la dettatura diretta non è disponibile: tocca il microfono 🎙 sulla tastiera e parla nel campo Note, poi premi di nuovo "Parla" per compilare le caselle.'; return; }
  if (rec) { rec.stop(); return; }
  rec = new SR(); rec.lang = 'it-IT'; rec.interimResults = false; rec.continuous = true;
  let all = '';
  rec.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) all += ' ' + e.results[i][0].transcript; if (st) st.textContent = '🎙 ' + all.trim(); };
  rec.onerror = e => { if (st) st.textContent = e.error === 'not-allowed' ? 'Serve il permesso al microfono (Impostazioni → Safari → Microfono).' : 'Non ho sentito bene, riprova.'; };
  rec.onend = () => { btn.classList.remove('on'); btn.lastChild.textContent = ' Parla: dimmi come ti senti'; if (all.trim()) { applyVoice(all.trim()); if (st) st.textContent = 'Fatto: controlla le caselle e premi Salva.'; } rec = null; };
  btn.classList.add('on'); btn.lastChild.textContent = ' Sto ascoltando… tocca per finire'; if (st) st.textContent = '🎙 Parla pure…';
  rec.start();
}

// ---------- registrazione ----------
A.views.trainer = () => { T(); return ({ oggi: vOggi, settimana: vSettimana, allenamenti: vAllenamenti, scheda: vScheda, diario: vDiario, prodotti: vProdotti, progressi: vProgressi, imposta: vImposta }[sub] || vOggi)(); };
A.dayExtras.splice(0, A.dayExtras.length, ...A.dayExtras.filter(f => !/Beauty · viso/.test(String(f))));
A.dayTop.push(key => {
  T(); if (key !== dk(today())) return '';
  const p = tasksCache[key]; const dn = T().done[key] || {};
  const txt = p ? `${p.filter(t => dn[t.id]).length}/${p.length} fatti` : 'Il tuo piano rassoda e tonifica';
  return `<div class="card"><h2>${I.ic('peso', 20, 'hi')} Beauty &amp; Fit</h2><div class="muted">${txt}</div><button class="btn" data-t="open-trainer" style="margin-top:8px">Apri il piano di oggi</button></div>`;
});
// ---------- riquadro "Il mio corpo oggi" dentro la pagina Oggi (dati da Salute e Fitness) ----------
const HK_GOALS = { passi: 8000, energia: 400, esercizio: 30, piedi: 12 };
function hkRing(v, goal, col, lbl, unit) {
  const has = v != null && v > 0, p = has ? Math.min(1, v / goal) : 0, r = 22, c = 2 * Math.PI * r;
  const val = has ? (v >= 1000 ? Math.round(v).toLocaleString('it-IT') : (Math.round(v * 10) / 10).toLocaleString('it-IT')) : '—';
  return `<div class="hkr"><svg viewBox="0 0 56 56" width="56" height="56"><circle cx="28" cy="28" r="${r}" fill="none" stroke="#EFE6D6" stroke-width="6"/>
    <circle cx="28" cy="28" r="${r}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(p * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 28 28)"/>
    ${p >= 1 ? '<text x="28" y="33" text-anchor="middle" font-size="14" fill="' + col + '">✦</text>' : ''}</svg>
    <b>${val}${has && unit ? `<small>${unit}</small>` : ''}</b><span>${lbl}</span><i>obiettivo ${goal.toLocaleString('it-IT')}</i></div>`;
}
A.dayBody.push(key => {
  T(); const e = T().diary[key] || {}, h = e.salute || {};
  const has = Object.keys(h).length > 0;
  const sonno = h.sonno ? (h.sonno > 24 ? (h.sonno / 60) : h.sonno) : (e.sonnoOre || 0);
  const extra = [['km', 'Camminata', h.km ? String(h.km).replace('.', ',') + ' km' : ''], ['sonno', 'Sonno', sonno ? String(Math.round(sonno * 10) / 10).replace('.', ',') + ' h' : ''],
    ['battito', 'Battito a riposo', h.battito ? h.battito + ' bpm' : ''], ['peso', 'Peso', h.peso ? String(h.peso).replace('.', ',') + ' kg' : ''], ['allen', 'Allenamenti', h.allen ? String(h.allen) : '']].filter(x => x[2]);
  return `<section class="psec hkbox"><h3><span class="lbl" style="--lc:#D9CCE8">Il mio corpo oggi</span></h3>
    <div class="hkrings">${hkRing(h.passi, HK_GOALS.passi, '#7E66A0', 'Passi', '')}${hkRing(h.energia, HK_GOALS.energia, '#B08D57', 'Calorie bruciate', ' kcal')}${hkRing(h.esercizio, HK_GOALS.esercizio, '#9B7FB8', 'Esercizio', ' min')}${hkRing(h.piedi, HK_GOALS.piedi, '#C9A96E', 'Ore in piedi', '')}</div>
    ${extra.length ? `<div class="hkextra">${extra.map(([, l, v]) => `<span><i>${l}</i><b>${v}</b></span>`).join('')}</div>` : ''}
    ${has ? '' : '<p class="muted hknone">Ancora nessun dato di oggi da Salute e Fitness.</p>'}
    <div class="hkbtns"><a class="btn sm" href="shortcuts://run-shortcut?name=Bullet%20Salute">⟳ Aggiorna da Salute</a><button class="btn sm ghost" data-t="hkpaste">Incolla i dati</button></div></section>`;
});
const tasksCache = {};
const _dd = dayData; // memorizza i compiti per la card in Oggi
async function cacheToday() { try { const r = await _dd(today()); tasksCache[dk(today())] = r.tasks; } catch {} }
cacheToday();

// ---------- eventi ----------
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-t]'); if (!el || el.tagName === 'INPUT') return;
  const t = el.dataset.t, ds = el.dataset, R = () => A.render();
  switch (t) {
    case 'nav': if (ds.s === 'oggi') day = today(); return go(ds.s);
    case 'open-trainer': day = today(); return go('oggi');
    case 'dprev': day = addDays(day, -1); return R();
    case 'dnext': day = addDays(day, 1); return R();
    case 'dtoday': day = today(); return R();
    case 'wprev': wk = addDays(wk, -7); return R();
    case 'wnext': wk = addDays(wk, 7); return R();
    case 'wnow': wk = startOfWeek(today()); return R();
    case 'goday': day = fromDk(ds.day); return go('oggi');
    case 'voice': {
      const f = document.getElementById('tDia'), n = f && f.querySelector('[name=note]');
      if (!(window.SpeechRecognition || window.webkitSpeechRecognition) && n && n.value.trim() && !el.dataset.used) { el.dataset.used = '1'; applyVoice(n.value.split('\n').pop()); document.getElementById('tMicSt').textContent = 'Ho compilato le caselle da quello che hai dettato: controlla e premi Salva.'; return; }
      return startVoice(el);
    }
    case 'itpaste': {
      try { let txt = (await navigator.clipboard.readText() || '').trim(); if (!txt.startsWith('INTURNO:')) throw 0; const d = JSON.parse(txt.slice(8));
        if (!d.giorni) throw 0; T().turni = d; save(); A.flash(`Turni importati: ${Object.keys(d.giorni).length} giorni ♡`); cacheToday(); return R(); }
      catch { A.flash('Prima in InTurno tocca "📓 Copia i turni per il Bullet Journal", poi torna qui.', 5000); return; }
    }
    case 'hkpaste': {
      try { const txt = await navigator.clipboard.readText(); const n = A.hkApply(txt); A.flash(`Dati di Salute importati (${n} giorni) ♡`); return R(); }
      catch (err) { A.flash('Prima esegui il comando rapido "Bullet Salute", poi tocca di nuovo qui.', 5000); return; }
    }
    case 'goday-d': day = fromDk(ds.day); return go('oggi');
    case 'check': { const k = dk(day), d = T().done[k] = T().done[k] || {}; if (d[ds.id]) delete d[ds.id]; else d[ds.id] = true; save(); cacheToday(); return R(); }
    case 'open': { const c = el.closest('.ttask'); if (c) c.classList.toggle('closed'); return; }
    case 'scheda': return go('scheda', ds.w);
    case 'exdone': { const k = dk(day), d = T().ex[k] = T().ex[k] || {}, w = d[ds.w] = d[ds.w] || {}; w[ds.i] = !w[ds.i]; save(); return R(); }
    case 'wodone': { const k = dk(day), d = T().ex[k] = T().ex[k] || {}, w = d[ds.w] = d[ds.w] || {}; w.__done = true; WO[ds.w].ex.forEach((_, i) => w[i] = true);
      const dn = T().done[k] = T().done[k] || {}; dn.wo = true; save(); cacheToday(); A.flash('Allenamento fatto. Brava ♡'); return go('oggi'); }
    case 'filt': filt = ds.f; return R();
    case 'finish': A.flash(finish(ds.id) + ' (se hai sbagliato, trovi "Ripristina" in Finiti)', 5000); return R();
    case 'restore': { const x = T().inv[ds.id]; if (x && x.next) delete T().inv[x.next]; delete T().inv[ds.id]; save(); return R(); }
    case 'delkg': { T().weights = T().weights.filter(x => x.date !== ds.d); save(); return R(); }
    case 'kind': {
      const k = dk(day), opts = [['', 'Automatico (dal calendario)'], ['riposo', 'Riposo'], ['presto', 'Turno presto'], ['centrale', 'Turno centrale'], ['pomeriggio', 'Turno pomeriggio'], ['sera', 'Turno serale']];
      const cur = T().over[k] || {};
      A.sheet(`<h2>Che giornata è?</h2><form id="tKind" class="bform"><label>Tipo<select name="kind">${opts.map(([v, l]) => `<option value="${v}" ${cur.kind === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <div class="two"><label>Inizio turno<input type="time" name="start" value="${cur.start != null ? hm(cur.start) : ''}"></label><label>Fine turno<input type="time" name="end" value="${cur.end != null ? hm(cur.end) : ''}"></label></div>
        <button class="bbtn">Salva</button></form>`);
      return;
    }
    case 'gcalweek': {
      if (A.isDemo()) return A.flash('Collega prima Google Calendar da ⚙︎.');
      const info = await weekInfo(startOfWeek(today())), plan = planWeek(info.days), tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Rome';
      const done = T().set.gcal; let n = 0;
      try {
        for (const x of info.days) {
          if (x.d < today()) continue;
          for (const tk of tasksFor(x, plan[x.i])) {
            const id = x.key + ':' + tk.id; if (done[id] || tk.id === 'habits') continue;
            const s = new Date(x.d.getFullYear(), x.d.getMonth(), x.d.getDate(), 0, tk.t), en = new Date(+s + Math.max(tk.min, 5) * 60000);
            const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
            const desc = tk.steps.map(([l, d]) => `• ${l}: ${String(d).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '')}`).join('\n');
            const r = await A.gcalInsert({ summary: '✦ ' + tk.title, description: desc, start: { dateTime: iso(s), timeZone: tz }, end: { dateTime: iso(en), timeZone: tz }, reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 0 }] }, colorId: '2' });
            done[id] = r.id; n++;
          }
        }
        save(); A.flash(n ? `Messi ${n} appuntamenti nel calendario, con l'avviso ♡` : 'La settimana è già nel calendario.');
      } catch (err) { save(); A.flash(err.message === 'auth' ? 'Serve accedere a Google (⟳).' : 'Non sono riuscita a completare: ' + err.message); }
      return;
    }
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.closest && el.closest('#tDia') && el.type === 'checkbox' && el.closest('.tchip')) el.closest('.tchip').classList.toggle('on', el.checked); if (el.dataset.t !== 'load') return;
  T().loads[el.dataset.k] = el.value.trim(); save();
});
document.addEventListener('submit', e => {
  const f = e.target; if (!['tKg', 'tMis', 'tSet', 'tKind', 'tCode', 'tDia'].includes(f.id)) return;
  e.preventDefault(); const fd = new FormData(f), t = T();
  if (f.id === 'tCode') { try { A.trApply(fd.get('code')); A.flash('Bullet aggiornato ♡'); } catch { A.flash('Codice non valido.'); } }
  if (f.id === 'tDia') { const e = {}; ['energia', 'gonfiore', 'fame', 'intens', 'sonnoQ'].forEach(k => { const v = +fd.get(k); if (v) e[k] = v; });
    const so = parseFloat(fd.get('sonnoOre')); if (so) e.sonnoOre = so; e.dolori = fd.getAll('dolori'); e.pelle = fd.getAll('pelle'); e.ciclo = !!fd.get('ciclo'); e.note = (fd.get('note') || '').trim();
    t.diary[dk(day)] = e; save(); A.flash('Diario salvato ♡'); }
  if (f.id === 'tKg') { const date = fd.get('date'), kg = parseFloat(fd.get('kg')); if (!date || !kg) return; t.weights = t.weights.filter(x => x.date !== date).concat({ date, kg }); save(); A.flash('Peso salvato'); }
  if (f.id === 'tMis') { const m = { date: fd.get('date') }; ['collo', 'braccio', 'vita', 'pancia', 'fianchi', 'coscia'].forEach(k => { const v = parseFloat(fd.get(k)); if (v) m[k] = v; }); t.measures = t.measures.filter(x => x.date !== m.date).concat(m); save(); A.flash('Misure salvate'); }
  if (f.id === 'tSet') { t.set.wake = fd.get('wake') || t.set.wake; t.set.bed = fd.get('bed') || t.set.bed; t.lastPen = fd.get('lastPen') || ''; t.goal = +fd.get('goal') || t.goal; save(); A.flash('Salvato'); }
  if (f.id === 'tKind') { const k = dk(day), kind = fd.get('kind');
    if (!kind) delete t.over[k];
    else { const o = { kind }; if (fd.get('start')) o.start = toMin(fd.get('start')); if (fd.get('end')) o.end = toMin(fd.get('end'));
      if (kind !== 'riposo' && o.start == null) o.start = { presto: 330, centrale: 600, pomeriggio: 840, sera: 1080 }[kind];
      if (kind !== 'riposo' && o.end == null) o.end = o.start + 360; if (o.end != null && o.end <= o.start) o.end += 1440; t.over[k] = o; }
    save(); A.closeSheet(); cacheToday(); }
  A.render();
});
// API per i promemoria esterni (usata anche da Claude per creare i Promemoria iPhone)
A.trainerWeek = async (d = today()) => { const info = await weekInfo(startOfWeek(d)), plan = planWeek(info.days); return info.days.map((x, i) => ({ date: x.key, shift: x.sh, tasks: tasksFor(x, plan[i]).map(t => ({ ora: hm(t.t), titolo: t.title })) })); };
})();
// ---------- aggiornamenti tramite link (Claude prepara un link #tr=… con quello che hai fatto) ----------
(() => {
  const A = window.BUJO;
  window.BUJO.trApply = code => {
    const b64 = String(code).trim().replace(/^.*#tr=/, '').replace(/-/g, '+').replace(/_/g, '/');
    return A.trApplyObj(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0)))));
  };
  // applica un aggiornamento (dal link, dal codice o da Claude tramite la sincronizzazione)
  window.BUJO.trApplyObj = d => {
    const S = A.state(), t = S.trainer = S.trainer || {};
    t.weights = t.weights || []; t.measures = t.measures || []; t.inv = t.inv || {};
    (d.weights || []).forEach(w => { t.weights = t.weights.filter(x => x.date !== w.date).concat(w); });
    (d.measures || []).forEach(m => { t.measures = t.measures.filter(x => x.date !== m.date).concat(m); });
    Object.entries(d.inv || {}).forEach(([k, v]) => { if (v === null) delete t.inv[k]; else t.inv[k] = v; });
    Object.entries(d.undone || {}).forEach(([k, ids]) => { const x = (t.done = t.done || {})[k]; if (x) ids.forEach(id => delete x[id]); });
    if (d.set) t.set = Object.assign(t.set || {}, d.set);
    t.done = t.done || {}; t.over = t.over || {};
    if (d.lastPen) t.lastPen = d.lastPen;
    Object.entries(d.over || {}).forEach(([k, v]) => t.over[k] = v);
    Object.entries(d.done || {}).forEach(([k, ids]) => { const x = t.done[k] = t.done[k] || {}; ids.forEach(id => x[id] = true); });
    t.diary = t.diary || {}; Object.entries(d.diary || {}).forEach(([k, v]) => t.diary[k] = Object.assign(t.diary[k] || {}, v));
    S.logs = S.logs || {};
    Object.entries(d.notes || {}).forEach(([k, arr]) => { const L = S.logs[k] = S.logs[k] || [];
      arr.forEach(txt => { if (!L.some(e => e.text === txt)) L.push({ id: A.uid(), type: 'note', text: txt, status: 'open', prio: false, created: Date.now() }); }); });
    A.save();
  };
  // dati dall'app Salute (Comando rapido "Bullet Salute"): JSON con data, passi, sonno, peso, battito, energia
  window.BUJO.hkApply = raw => {
    let txt = String(raw || '').trim().replace(/^.*#hk=/, '');
    try { txt = decodeURIComponent(txt); } catch {}
    let d = JSON.parse(txt); if (!Array.isArray(d)) d = [d];
    const S = A.state(), t = S.trainer = S.trainer || {}; t.diary = t.diary || {}; t.weights = t.weights || [];
    const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? null : n; };
    let n = 0;
    d.forEach(x => {
      let k = String(x.data || x.date || '').slice(0, 10); if (/^\d{2}\/\d{2}\/\d{4}$/.test(k)) { const [g, m, y] = k.split('/'); k = `${y}-${m}-${g}`; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) k = A.dk(A.today());
      const e = t.diary[k] = t.diary[k] || {}, h = e.salute = e.salute || {};
      [['passi', 'passi'], ['sonno', 'sonno'], ['battito', 'battito'], ['energia', 'energia'], ['calorie', 'energia'], ['peso', 'peso'], ['distanza', 'km'], ['km', 'km'], ['esercizio', 'esercizio'], ['minuti', 'esercizio'], ['allenamenti', 'allen'], ['inpiedi', 'piedi'], ['in_piedi', 'piedi']].forEach(([a, b]) => { const v = ['passi', 'battito', 'energia', 'calorie', 'esercizio', 'minuti', 'inpiedi', 'in_piedi'].includes(a) ? num(String(x[a] ?? '').replace(/[.\s]/g, '')) : num(x[a]); if (v != null && v > 0) h[b] = ['passi', 'battito', 'energia', 'calorie', 'esercizio', 'minuti', 'inpiedi', 'in_piedi'].includes(a) ? Math.round(v) : Math.round(v * 10) / 10; });
      if (h.piedi > 24) h.piedi = Math.round(h.piedi / 60 * 10) / 10; // arriva in minuti (Minuti in piedi) → ore
      if (h.sonno > 1440) h.sonno = Math.round(h.sonno / 360) / 10; else if (h.sonno > 24) h.sonno = Math.round(h.sonno / 6) / 10;
      if (h.sonno && !e.sonnoOre) e.sonnoOre = h.sonno > 24 ? Math.round(h.sonno / 60 * 2) / 2 : Math.round(h.sonno * 2) / 2;
      if (h.peso) t.weights = t.weights.filter(w => w.date !== k).concat({ date: k, kg: h.peso });
      n++;
    });
    A.save(); return n;
  };
  if (location.hash.startsWith('#hk=')) {
    try { const n = A.hkApply(location.hash); history.replaceState(null, '', location.pathname + location.search); setTimeout(() => { A.flash(`Dati di Salute importati (${n} giorni) ♡`, 4000); A.render(); }, 300); }
    catch (e) { A.flash('Dati di Salute non leggibili.'); }
  }
  if (location.hash.startsWith('#tr=')) {
    try { A.trApply(location.hash); history.replaceState(null, '', location.pathname + location.search); setTimeout(() => { A.flash('Bullet aggiornato ♡', 4000); A.render(); }, 300); }
    catch (e) { A.flash('Link di aggiornamento non valido.'); }
  }
})();
