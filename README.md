# Elevate

App personale per workout, pasti e calendario. Online: https://elevate-myapp.vercel.app

- `src/` è il codice da modificare: una pagina per file (`home.jsx`, `workout.jsx`, `meals.jsx`, `calendar.jsx`, `profile.jsx`), più `rest.jsx` (timer di recupero), `history.jsx` (storico settimanale), `scale.jsx` (bilancia), `ui.jsx` (parti comuni), `data.js` (schede, pasti, ricette) e `styles.css`.
- `src/manifest.webmanifest` e `src/sw.js` rendono l'app installabile e utilizzabile offline. Le icone in `icons/` si rigenerano con `node src/icon.mjs`.
- `index.html`, `manifest.webmanifest`, `sw.js` e `assets/` sono la versione pronta per il telefono. Non vanno modificati a mano.

Dopo ogni modifica in `src/`:

```
npm install --no-save esbuild
node src/build.mjs
```

Poi salva tutto su `main`: Vercel pubblica da solo.
