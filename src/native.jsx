// Only for the Android app (android-app/): the end of the rest arrives as a notification when the phone is locked or you are elsewhere.
const Native = {
  on: !!window.Capacitor?.isNativePlatform?.(),
  call: (plugin, method, options = {}) => window.Capacitor.nativePromise(plugin, method, options),
  allowed: false, ID: 1,
  async ready(ask) {
    try {
      let p = await Native.call('LocalNotifications', 'checkPermissions');
      if (p.display !== 'granted' && ask) p = await Native.call('LocalNotifications', 'requestPermissions');
      Native.allowed = p.display === 'granted';
    } catch (e) {}
  },
  channels() {
    const base = { importance: 4, visibility: 1, vibration: true };
    [{ id: 'rest', name: 'Fine recupero', sound: 'rest.wav' }, { id: 'rest_quiet', name: 'Fine recupero, solo vibrazione', sound: 'quiet.wav' }]
      .forEach((c) => Native.call('LocalNotifications', 'createChannel', { ...base, ...c }).catch(() => {}));
  },
  // Leaving the app: set the alarm. Coming back: the app itself shows the countdown, so it goes away.
  leave() {
    if (!Native.allowed || !Rest.now) return;
    const at = Rest.now.from + Rest.now.total * 1000;
    if (at <= Date.now()) return;
    Native.call('LocalNotifications', 'schedule', { notifications: [{
      id: Native.ID, title: 'Recupero finito', body: 'Tocca per tornare alla prossima serie.', channelId: Rest.sound() ? 'rest' : 'rest_quiet',
      schedule: { at: new Date(at).toISOString(), allowWhileIdle: true },
    }] }).catch(() => {});
  },
  back() {
    Native.call('LocalNotifications', 'cancel', { notifications: [{ id: Native.ID }] }).catch(() => {});
    Native.call('LocalNotifications', 'removeAllDeliveredNotifications').catch(() => {});
    Native.ready(false);
  },
};
if (Native.on) {
  Native.channels(); Native.back();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' ? Native.back() : Native.leave());
}

// ── A copy of your data in a file, to keep safe or to move to another phone or app ──
const Backup = {
  skip: ['gym_rest_now', 'gym_welcome', 'gym_tab'], // only matter right now, on this phone
  keys: () => Object.keys(localStorage).filter((k) => k.startsWith('gym_') && !Backup.skip.includes(k)),
  text: () => JSON.stringify({ app: 'elevate', version: 1, savedAt: new Date().toISOString(), data: Object.fromEntries(Backup.keys().map((k) => [k, localStorage.getItem(k)])) }),
  async save() {
    const name = `elevate-dati-${localDay(new Date())}.json`, text = Backup.text();
    if (Native.on) {
      const { uri } = await Native.call('Filesystem', 'writeFile', { path: name, data: text, directory: 'CACHE', encoding: 'utf8', recursive: true });
      await Native.call('Share', 'share', { title: 'Dati di Elevate', files: [uri], dialogTitle: 'Salva i dati di Elevate' });
      return;
    }
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },
  // Checks the whole file before anything is touched
  read(text) {
    const file = JSON.parse(text), rows = Object.entries(file?.data || {});
    if (file?.app !== 'elevate' || !rows.length || rows.some(([k, v]) => !k.startsWith('gym_') || typeof v !== 'string')) throw new Error('not a backup');
    return { savedAt: file.savedAt, rows: rows.filter(([k]) => !Backup.skip.includes(k)) };
  },
  // Replaces what is here. If it doesn't fit, everything goes back as it was.
  restore(rows) {
    const old = Backup.keys().map((k) => [k, localStorage.getItem(k)]);
    const put = (list) => { Backup.keys().forEach((k) => localStorage.removeItem(k)); list.forEach(([k, v]) => localStorage.setItem(k, v)); };
    try { put(rows); } catch (e) { put(old); throw e; }
  },
};

function BackupPanel() {
  const { useState, useRef } = React;
  const [found, setFound] = useState(null), [note, setNote] = useState('');
  const input = useRef(null);
  const open = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { setFound(Backup.read(await f.text())); setNote(''); } catch (err) { setFound(null); setNote('Questo file non contiene dati di Elevate.'); }
  };
  const save = () => { setNote(''); Backup.save().then(() => !Native.on && setNote('File salvato nei download.')).catch((e) => { if (!/cancel/i.test(e?.message || '')) setNote('Non sono riuscito a creare il file. Riprova.'); }); };
  const restore = () => { try { Backup.restore(found.rows); location.reload(); } catch (e) { setFound(null); setNote('Non sono riuscito a importare i dati. Quelli di prima sono ancora qui.'); } };
  return (
    <section className="e-gap">
      <h2 className="e-h2">I tuoi dati</h2>
      <p className="e-note">Salva una copia in un file, per tenerla al sicuro o per spostare tutto su un'altra app o un altro telefono.</p>
      {found ? <>
        <p className="e-note" role="alert">Copia del {new Date(found.savedAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}. Importandola sostituisci tutti i dati che ci sono qui.</p>
        <div className="e-actions"><button onClick={() => setFound(null)}>Annulla</button><button className="is-main" onClick={restore}>Sostituisci</button></div>
      </> : <div className="e-actions"><button onClick={() => input.current.click()}>Importa</button><button className="is-main" onClick={save}>Esporta</button></div>}
      <input ref={input} type="file" accept="application/json,.json" hidden onChange={open} />
      <p className="e-note" role="status">{note}</p>
    </section>
  );
}
