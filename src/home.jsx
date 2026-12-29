// Home Screen — the day at a glance: workout, meals, water

const KCAL_PER_SET = {
  'chest-press': 12, 'spinte-45': 10, 'croci-cavi': 7, 'curl-kambered': 8,
  'manubri-60': 8, 'french-manubri': 7, 'french-corda': 7,
  'leg-press': 15, 'leg-curl': 10, 'leg-ext': 10, 'lat-machine': 11,
  'rematore': 11, 'military-press': 9, 'shoulder-press': 9,
  'alzate-lat': 6, 'fly': 6,
  'c-alzate': 6, 'c-curl': 8, 'c-french': 7, 'c-chest': 11,
  'c-pulley': 9, 'c-affondi': 12, 'c-plank': 5
};

function getWeekRange(offsetWeeks = 0) {
  const today = new Date();
  const d = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - (d === 0 ? 6 : d - 1) + offsetWeeks * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return day;
  });
}

function buildWeeklySummary(days) {
  let totalWater = 0,totalKcalBurned = 0,workoutDays = 0;
  const exerciseDone = {};
  days.forEach((d) => {
    totalWater += parseInt(localStorage.getItem('gym_water_' + d.toDateString()) || '0');
    const calKey = `gym_cal_${d.getFullYear()}_${d.getMonth()}`;
    const calType = JSON.parse(localStorage.getItem(calKey) || '{}')[d.getDate()] || null;
    if (['A', 'B', 'C'].includes(calType)) {
      workoutDays++;
      let dayBurned = 0;
      // Count sets from every gym plan, so switching plans keeps past weeks intact
      Object.values(GYM_DATA.plans).flatMap((p) => p.workouts[calType].exercises).forEach((ex) => {
        const logKey = `gym_log_${d.toISOString().split('T')[0]}_${calType}_${ex.id}`;
        const log = JSON.parse(localStorage.getItem(logKey) || '[]');
        const done = log.filter((s) => typeof s === 'object' ? s?.done : false).length;
        if (done > 0) {dayBurned += done * (KCAL_PER_SET[ex.id] || 8);exerciseDone[ex.name] = (exerciseDone[ex.name] || 0) + done;}
      });
      if (dayBurned > 0) dayBurned += 100;
      totalKcalBurned += dayBurned;
    }
  });
  return { totalWater, totalKcalBurned, workoutDays, exerciseDone };
}

function SummaryReport() {
  const { useState } = React;
  const [period, setPeriod] = useState('week');
  const days = period === 'week' ? getWeekRange(0) : Array.from({ length: 30 }, (_, i) => {
    const d = new Date();d.setDate(d.getDate() - 29 + i);return d;
  });
  const s = buildWeeklySummary(days);
  const topEx = Object.entries(s.exerciseDone).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const empty = s.workoutDays === 0 && s.totalWater === 0;
  return (
    <section className="e-section">
      <div className="e-row">
        <h2 className="e-h2">Riepilogo</h2>
        <Segments className="is-small" label="Periodo" options={[['week', 'Settimana'], ['month', '30 giorni']]} value={period} onChange={setPeriod} />
      </div>
      {empty ? <p className="e-muted">Ancora niente da mostrare. Pianifica un workout o aggiungi un bicchiere d'acqua per iniziare.</p> :
        <>
          <dl className="e-stats">
            <div><dd>{s.workoutDays}</dd><dt>workout previsti</dt></div>
            <div><dd>{s.totalKcalBurned > 0 ? s.totalKcalBurned : 0}</dd><dt>kcal bruciate, stima</dt></div>
            <div><dd>{s.totalWater}</dd><dt>bicchieri d'acqua</dt></div>
          </dl>
          {topEx.length > 0 &&
            <div className="e-top">
              <p className="e-muted">Più serie</p>
              {topEx.map(([name, sets]) =>
                <div key={name} className="e-top-row">
                  <span>{name}</span>
                  <i><b style={{ width: `${sets / topEx[0][1] * 100}%` }} /></i>
                  <strong>{sets}</strong>
                </div>)}
            </div>}
        </>}
    </section>);
}

const DAY_CHOICES = [['A', 'A'], ['B', 'B'], ['C', 'C'], ['rest', 'Riposo'], [undefined, 'Togli']];

// Tap a day, then tap what you want on it.
function WeekPlanner({ plan, onSet }) {
  const { useState } = React;
  const [open, setOpen] = useState(null);
  const today = new Date();
  const week = getWeekRange(0);
  const letters = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
  const names = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
  const trained = Train.trainedDays();
  const say = (t) => t === 'rest' ? 'riposo' : t ? `workout ${t}` : 'niente in programma';
  return (
    <section className="e-week" aria-label="Programma della settimana">
      <div className="e-week-days">
        {week.map((d, i) => {
          const type = plan(d), isToday = d.toDateString() === today.toDateString();
          const noon = new Date(d); noon.setHours(12);
          const lit = isToday ? Train.today() : trained.has(Train.dayId(noon)) ? 1 : 0;
          return (
            <button key={i} className={(isToday ? 'is-today ' : '') + (d < today && !isToday ? 'is-past' : '')}
              aria-expanded={open === i} aria-label={`${names[i]} ${d.getDate()}, ${say(type)}${lit ? ', allenato' : ''}`} onClick={() => setOpen(open === i ? null : i)}>
              <span>{letters[i]}</span>
              <strong>{(lit > 0 || (type && type !== 'rest')) && <PowerMark lit={lit} />}{d.getDate()}</strong>
              <em className={type && type !== 'rest' ? 'is-set' : ''}>{type === 'rest' ? 'Riposo' : type || '+'}</em>
            </button>);
        })}
      </div>
      {open !== null &&
        <div className="e-pick">
          <p>{names[open]} {week[open].getDate()}</p>
          <div>
            {DAY_CHOICES.map(([k, l]) =>
              <button key={l} aria-pressed={!!k && (plan(week[open]) || undefined) === k} onClick={() => { onSet(week[open], k); setOpen(null); }}>{l}</button>)}
          </div>
        </div>}
    </section>);
}

function TodayWorkout({ type, onSet, onNav, nextPlanned }) {
  const today = new Date();
  if (!type || type === 'rest') {
    return (
      <section className="e-hero">
        <h2>{type === 'rest' ? 'Giorno di riposo' : 'Nessun workout oggi'}</h2>
        <p className="e-muted">{nextPlanned ? `Prossimo: Workout ${nextPlanned.type}, ${nextPlanned.day}.` : 'Questa settimana non c\'è altro in programma.'}</p>
        <div className="e-hero-pick">
          {Train.types.map((t) =>
            <button key={t} onClick={() => onSet(today, t)} aria-label={`Fai il workout ${t} oggi, ${GYM_DATA.workouts[t].focus}`}>
              <strong><PowerMark />{t}</strong><span>{GYM_DATA.workouts[t].optional ? 'Extra' : GYM_DATA.workouts[t].focus.split(' + ').slice(0, 2).join(', ')}</span>
            </button>)}
        </div>
      </section>);
  }
  const w = GYM_DATA.workouts[type];
  const sessions = Train.lastSessions(type);
  const items = Train.exercises(type).map((ex) => ({
    ...ex, weight: Train.lastWeight(ex, sessions), done: Train.doneCount(readJSON(Train.logKey(type, ex.id), []), ex)
  }));
  const total = items.reduce((s, i) => s + i.sets, 0), done = items.reduce((s, i) => s + i.done, 0);
  const next = items.find((i) => i.done < i.sets);
  const finished = total > 0 && done >= total;
  return (
    <section className="e-hero">
      <div className="e-hero-top">
        <div>
          <h2>{w.name}</h2>
          <p className="e-muted">{w.focus}</p>
          <p className="e-big"><strong>{done}</strong> di {total} serie</p>
        </div>
        <EnergyRing value={total ? done / total : 0} on={finished} />
      </div>
      <button className={'e-btn' + (finished ? ' is-quiet' : ' is-inviting')} onClick={() => onNav('workout')}>
        {finished ? 'Workout completato. Rivedilo' : done > 0 ? `Continua con ${next.name}` : `Inizia con ${next ? next.name : w.name}`}
      </button>
    </section>);
}

function TodayMeals({ dayType, onNav }) {
  const { useState } = React;
  const key = 'gym_meals_' + new Date().toDateString();
  const [eaten, setEaten] = useState(() => readJSON(key, {}));
  const meals = GYM_DATA.nutrition[dayType].meals;
  const hour = new Date().getHours();
  const toggle = (id) => { const next = { ...eaten, [id]: !eaten[id] }; setEaten(next); localStorage.setItem(key, JSON.stringify(next)); };
  const next = meals.find((m) => parseInt(m.time) >= hour && !eaten[m.id]);
  const missed = meals.filter((m) => parseInt(m.time) < hour && !eaten[m.id]);
  const count = meals.filter((m) => eaten[m.id]).length;
  return (
    <section className="e-section">
      <div className="e-row">
        <h2 className="e-h2">Pasti</h2>
        <p className="e-count"><strong>{count}</strong> di {meals.length} fatti</p>
      </div>
      <div className="e-meals">
        {meals.map((m, i) =>
          <button key={m.id} aria-pressed={!!eaten[m.id]} aria-label={`${m.name} alle ${m.time}, ${eaten[m.id] ? 'fatto' : 'da fare'}`} onClick={() => toggle(m.id)}
            className={(missed.includes(m) ? 'is-missed' : '') + (eaten[m.id] && eaten[meals[i + 1]?.id] ? ' is-linked' : '')}>
            <i>{eaten[m.id] ? <CheckIcon size={20} /> : <><PowerMark /><MealIcon type={m.icon} size={19} /></>}</i>
            <span>{m.time}</span>
          </button>)}
      </div>
      {missed.length > 0 && <p className="e-note">Non ancora segnati: {missed.map((m) => m.name.toLowerCase()).join(', ')}</p>}
      {next ?
        <button className="e-link-row" onClick={() => onNav('nutrition')}>
          <span><strong>Prossimo: {next.name}, {next.time}</strong><small>{next.options?.[0]?.name}, {next.options?.[0]?.kcal} kcal</small></span>
          <Icon size={18}><polyline points="9 6 15 12 9 18" /></Icon>
        </button> :
        <button className="e-link-row" onClick={() => onNav('nutrition')}>
          <span><strong>{count === meals.length ? 'Tutti i pasti fatti' : 'Nessun altro pasto in programma oggi'}</strong><small>Vedi tutto il piano alimentare</small></span>
          <Icon size={18}><polyline points="9 6 15 12 9 18" /></Icon>
        </button>}
    </section>);
}

function WaterToday() {
  const { useState } = React;
  const key = 'gym_water_' + new Date().toDateString();
  const [water, setWaterState] = useState(() => parseInt(localStorage.getItem(key) || '0'));
  const setWater = (n) => { const v = Math.max(0, Math.min(8, n)); setWaterState(v); localStorage.setItem(key, v); };
  const hour = new Date().getHours();
  const behind = (water < 4 && hour >= 12) || (water < 2 && hour >= 9);
  return (
    <section className="e-section">
      <div className="e-row">
        <div>
          <h2 className="e-h2">Acqua</h2>
          <p className="e-count"><strong>{water}</strong> di 8 bicchieri{behind ? ', un po\' indietro per quest\'ora' : ''}</p>
        </div>
        <div className="e-water-btns">
          <button onClick={() => setWater(water - 1)} disabled={water === 0} aria-label="Togli un bicchiere"><Icon size={20} stroke={2.2}><path d="M6 12h12" /></Icon></button>
          <button className="is-add" onClick={() => setWater(water + 1)} disabled={water >= 8} aria-label="Aggiungi un bicchiere"><Icon size={20} stroke={2.2}><path d="M6 12h12M12 6v12" /></Icon></button>
        </div>
      </div>
      <div className="e-glasses" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, i) => <i key={i} className={i < water ? 'is-full' : ''} />)}
      </div>
    </section>);
}

function HomeScreen({ dayType, onDayTypeChange, onNav }) {
  const { useState } = React;
  const today = new Date();
  const [, refresh] = useState(0);

  const setDay = (d, type) => {
    const key = Train.calKey(d), next = { ...readJSON(key, {}) };
    if (type === undefined) delete next[d.getDate()]; else next[d.getDate()] = type;
    localStorage.setItem(key, JSON.stringify(next));
    if (d.toDateString() === today.toDateString()) {
      if (Train.types.includes(type)) onDayTypeChange('training'); else if (type === 'rest') onDayTypeChange('rest');
    }
    refresh((n) => n + 1);
  };

  const profile = readJSON('gym_profile', {});
  const name = profile.name || 'Alessandro Sarti';
  const initials = name.split(' ').filter(Boolean).map((w) => w[0]).join('').toUpperCase().slice(0, 2);
  const upcoming = getWeekRange(0).find((d) => d > today && d.toDateString() !== today.toDateString() && Train.types.includes(Train.typeOn(d)));
  const quote = GYM_DATA.quotes[today.getDate() % GYM_DATA.quotes.length];

  return (
    <main className="e-screen">
      <header className="e-row is-top">
        <div>
          <h1 className="e-h1"><span>{today.toLocaleDateString('it-IT', { weekday: 'long' }).replace(/^./, (l) => l.toUpperCase())}</span></h1>
          <p className="e-muted">{today.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}. Ciao, {name.split(' ')[0]}.</p>
        </div>
        <button className="e-avatar" onClick={() => onNav('profile')} aria-label="Profilo e settings">{initials}</button>
      </header>

      <WeekPlanner plan={Train.typeOn} onSet={setDay} />
      <TodayWorkout type={Train.typeOn(today)} onSet={setDay} onNav={onNav}
        nextPlanned={upcoming && { type: Train.typeOn(upcoming), day: upcoming.toLocaleDateString('it-IT', { weekday: 'long' }) }} />
      <TodayMeals key={dayType} dayType={dayType} onNav={onNav} />
      <WaterToday />
      <SummaryReport />

      <p className="e-quote">{quote.text}{quote.author !== 'Unknown' && <span>{quote.author}</span>}</p>
    </main>);
}

window.HomeScreen = HomeScreen;
