# Elevate

App personale per workout, pasti e calendario. Online: https://elevate-myapp.vercel.app

- `src/` è il codice da modificare: una pagina per file (`home.jsx`, `workout.jsx`, `meals.jsx`, `calendar.jsx`, `profile.jsx`), più `rest.jsx` (timer di recupero), `history.jsx` (storico settimanale), `scale.jsx` (bilancia), `ui.jsx` (parti comuni), `data.js` (schede, pasti, ricette) e `styles.css`.
- `src/manifest.webmanifest` e `src/sw.js` rendono l'app installabile e utilizzabile offline. Le icone (sito e Android) si rigenerano con `node src/icon.mjs`.
- `src/native.jsx` esporta e importa i dati e, solo nell'app Android, manda la notifica di fine recupero.
- `android-app/` è l'app Android (Capacitor). GitHub crea l'APK da solo quando cambia `main`: si scarica da Releases.
- `index.html`, `manifest.webmanifest`, `sw.js` e `assets/` sono la versione pronta per il telefono. Non vanno modificati a mano.

Dopo ogni modifica in `src/`:

```
npm install --no-save esbuild
node src/build.mjs
```

Poi salva tutto su `main`: Vercel pubblica da solo.

## App Android

L'APK è firmato con una chiave cifrata (`android-app/elevate.keystore`), protetta dal secret `ELEVATE_KEY_PASSWORD` del repository. Senza quella password non si possono più pubblicare aggiornamenti installabili sopra l'app esistente: conservala.
