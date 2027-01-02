// Reminders for workouts, meals and water. They are set a week ahead each time the app opens or closes, so what you already ticked today stays quiet.
const Reminders = {
  DAYS: 7, FIRST: 1000, // ids from here on are reminders; the rest timer uses 1
  prefs: () => ({ workout: false, workoutAt: '18:00', meals: false, water: false, every: 2, from: '09:00', to: '21:00', ...readJSON('gym_reminders', {}) }),
  save(p) { localStorage.setItem('gym_reminders', JSON.stringify(p)); },

  dayType(d, isToday) {
    const planned = Train.typeOn(d);
    if (planned) return planned === 'rest' ? 'rest' : 'training';
    return (isToday && localStorage.getItem('gym_daytype_' + d.toDateString())) || 'training';
  },
  // Every reminder still to come, as { at, title, body }
  list(now = new Date(), p = Reminders.prefs()) {
    const out = [], mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    for (let n = 0; n < Reminders.DAYS; n++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n), key = day.toDateString();
      const add = (min, title, body) => { const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, min); if (at > now) out.push({ at, title, body }); };
      const type = Train.typeOn(day);
      if (p.workout && type && type !== 'rest' && !(n === 0 && Train.today() > 0)) {
        add(mins(p.workoutAt), `Oggi ti alleni: workout ${type}`, `${GYM_DATA.workouts[type].focus}, ${Train.exercises(type).length} esercizi.`);
      }
      if (p.meals) {
        const eaten = readJSON('gym_meals_' + key, {});
        GYM_DATA.nutrition[Reminders.dayType(day, n === 0)].meals.filter((m) => !eaten[m.id]).forEach((m) => {
          const o = m.options?.[0];
          add(mins(m.time), `È ora di: ${m.name}`, o ? `${o.name}, ${o.kcal} kcal` : 'Apri il piano alimentare.');
        });
      }
      const glasses = parseInt(localStorage.getItem('gym_water_' + key) || '0');
      if (p.water && glasses < 8) for (let t = mins(p.from); t <= mins(p.to); t += p.every * 60) add(t, 'Bevi un bicchiere d\'acqua', n === 0 ? `Oggi sei a ${glasses} di 8 bicchieri.` : 'Poi segnalo in Elevate.');
    }
    return out;
  },
  // One at a time, so a quick open and close can't leave doubles
  queue: Promise.resolve(),
  sync() { if (Native.on) Reminders.queue = Reminders.queue.then(Reminders.write).catch(() => {}); return Reminders.queue; },
  async write() {
    const { notifications: pending = [] } = await Native.call('LocalNotifications', 'getPending');
    const old = pending.filter((x) => x.id >= Reminders.FIRST).map(({ id }) => ({ id }));
    if (old.length) await Native.call('LocalNotifications', 'cancel', { notifications: old });
    const { display } = await Native.call('LocalNotifications', 'checkPermissions');
    const list = display === 'granted' ? Reminders.list() : [];
    if (list.length) await Native.call('LocalNotifications', 'schedule', { notifications: list.map((r, i) => ({
      id: Reminders.FIRST + i, title: r.title, body: r.body, channelId: 'reminders', schedule: { at: r.at.toISOString(), allowWhileIdle: true },
    })) });
  },
};
if (Native.on) {
  Native.call('LocalNotifications', 'createChannel', { id: 'reminders', name: 'Workout, pasti e acqua', importance: 4, visibility: 1, vibration: true }).catch(() => {});
  Reminders.sync();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') Reminders.sync(); });
}

function ReminderPanel() {
  const { useState } = React;
  const [p, setP] = useState(Reminders.prefs), [blocked, setBlocked] = useState(false);
  const change = async (up) => {
    const next = { ...p, ...up }; setP(next); Reminders.save(next);
    if (Native.on && (next.workout || next.meals || next.water)) { await Native.ready(true); setBlocked(!Native.allowed); }
    Reminders.sync();
  };
  const planned = Array.from({ length: Reminders.DAYS }, (_, n) => { const d = new Date(); d.setDate(d.getDate() + n); return Train.typeOn(d); }).some((t) => t && t !== 'rest');
  const row = (key, name, about) => (
    <li><span><strong>{name}</strong><small>{about}</small></span>
      <button className="e-switch" role="switch" aria-checked={p[key]} aria-label={`Promemoria ${name.toLowerCase()}`} onClick={() => change({ [key]: !p[key] })} /></li>);
  return (
    <section className="e-gap">
      <h2 className="e-h2">Promemoria</h2>
      {!Native.on ? <p className="e-note">I promemoria per workout, pasti e acqua funzionano nell'app Android.</p> : <>
        <ul className="e-switches">
          {row('workout', 'Workout', 'Nei giorni con un workout in calendario, se non hai già iniziato')}
        </ul>
        {p.workout && <>
          <label><span className="e-label">A che ora</span><input type="time" className="e-input" value={p.workoutAt} onChange={(e) => e.target.value && change({ workoutAt: e.target.value })} /></label>
          {!planned && <p className="e-note" role="alert">Nei prossimi 7 giorni non hai workout in calendario. Imposta la Settimana fissa nel Calendario.</p>}
        </>}
        <ul className="e-switches">
          {row('meals', 'Pasti', 'All\'ora di ogni pasto del tuo piano, se non l\'hai già segnato')}
          {row('water', 'Acqua', 'Finché non arrivi a 8 bicchieri')}
        </ul>
        {p.water && <>
          <Segments label="Ogni quanto bere" options={[[1, 'Ogni ora'], [2, 'Ogni 2 ore'], [3, 'Ogni 3 ore']]} value={p.every} onChange={(every) => change({ every })} />
          <div className="e-gap" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[['from', 'Dalle'], ['to', 'Alle']].map(([k, text]) => (
              <label key={k}><span className="e-label">{text}</span><input type="time" className="e-input" value={p[k]} onChange={(e) => e.target.value && change({ [k]: e.target.value })} /></label>))}
          </div>
          {p.to < p.from && <p className="e-note" role="alert">L'ora di fine viene prima di quella di inizio: così non arriva nessun promemoria.</p>}
        </>}
        {blocked && <p className="e-note" role="alert">Le notifiche di Elevate sono bloccate. Attivale in Impostazioni di Android, App, Elevate, Notifiche.</p>}
      </>}
    </section>
  );
}
