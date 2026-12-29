// Bathroom scale: slide the ruler to your weight and save it. The date is always today's.
const Scale = {
  all: () => readJSON('gym_weight', {}),                        // { '2026-12-29': 78.4 }
  days: () => Object.entries(Scale.all()).sort(([a], [b]) => a < b ? -1 : 1).map(([date, kg]) => ({ id: date, date, name: dayName(date), values: [kg], top: kg })),
  put: (date, kg) => localStorage.setItem('gym_weight', JSON.stringify({ ...Scale.all(), [date]: kg })),
  remove: (date) => { const all = Scale.all(); delete all[date]; localStorage.setItem('gym_weight', JSON.stringify(all)); },
  // The newest weigh-in, else the starting weight from the profile
  now: (profile) => { const d = Scale.days(); return d.length ? d[d.length - 1].top : parseFloat(profile.startWeight) || null; },
};
const SCALE_MIN = 30, SCALE_MAX = 220, STEP = 9; // the ruler: 9 px for every 100 g

// The ruler scrolls like any list, so it keeps the natural glide of the phone.
function Ruler({ value, onChange }) {
  const { useRef, useEffect } = React;
  const ref = useRef(null), mine = useRef(value);
  const go = (kg) => { ref.current.scrollLeft = Math.round((kg - SCALE_MIN) * 10) * STEP; };
  useEffect(() => { go(value); }, []);
  useEffect(() => { if (value !== mine.current) { mine.current = value; go(value); } }, [value]);
  const read = () => {
    const kg = Math.round(SCALE_MIN * 10 + ref.current.scrollLeft / STEP) / 10;
    if (Math.abs(kg - mine.current) >= 0.1 - 1e-6) { mine.current = kg; onChange(kg); }
  };
  return (
    <div className="e-ruler" aria-hidden="true">
      <div ref={ref} onScroll={read} tabIndex={-1}>
        <div style={{ width: (SCALE_MAX - SCALE_MIN) * 10 * STEP }}>
          {Array.from({ length: SCALE_MAX - SCALE_MIN + 1 }, (_, i) => <span key={i} style={{ left: i * 10 * STEP }}>{SCALE_MIN + i}</span>)}
        </div>
      </div>
      <i />
    </div>
  );
}

function ScalePanel({ profile, onChange }) {
  const { useState } = React;
  const today = localDay(new Date()), saved = Scale.all()[today];
  const [kg, setKg] = useState(() => saved || Scale.now(profile) || 75);
  const [typing, setTyping] = useState(null);
  const [burst, setBurst] = useState(0);
  const [at, setAt] = useState(null);
  const set = (v) => setKg(Math.max(SCALE_MIN, Math.min(SCALE_MAX, Math.round(v * 10) / 10)));
  const save = () => { Scale.put(today, kg); setBurst((n) => n + 1); onChange(); };

  const days = Scale.days(), start = parseFloat(profile.startWeight) || 0, goal = parseFloat(profile.goalWeight) || 0;
  const from = start ? [{ id: 'start', name: 'Peso iniziale', about: 'dal profilo', top: start }] : [];
  const weeks = [...from, ...byWeek(days, (d) => d[d.length - 1].top)], points = [...from, ...days].slice(-30);
  const now = days.length ? days[days.length - 1].top : 0, left = Math.round((goal - now) * 10) / 10;
  // A change is good when it moves towards your goal
  const good = (diff) => goal ? (diff > 0) === (goal > (start || days[0]?.top || 0)) : false;

  return (
    <div>
      <section className="e-focus e-scale" aria-label="Bilancia">
        {burst > 0 && <i key={burst} className="e-flash" aria-hidden="true" />}
        <p className="e-scale-day">Oggi, {new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <div className="e-weight">
          <button onClick={() => set(kg - 0.1)} aria-label="100 grammi in meno"><Icon size={26} stroke={2.2}><path d="M6 12h12" /></Icon></button>
          <label>
            <input type="number" inputMode="decimal" step="0.1" min={SCALE_MIN} max={SCALE_MAX} aria-label="Il tuo peso in kg" style={{ width: `${String(typing ?? kg.toFixed(1)).replace('.', '').length + 0.65}ch` }}
              value={typing ?? kg.toFixed(1)} onFocus={(e) => e.target.select()} onBlur={() => setTyping(null)}
              onChange={(e) => { setTyping(e.target.value); const v = parseFloat(e.target.value); if (v >= SCALE_MIN && v <= SCALE_MAX) set(v); }} />
            <span>kg</span>
          </label>
          <button onClick={() => set(kg + 0.1)} aria-label="100 grammi in più"><Icon size={26} stroke={2.2}><path d="M6 12h12M12 6v12" /></Icon></button>
        </div>
        <Ruler value={kg} onChange={setKg} />
        <button className={'e-btn is-big' + (saved === kg ? ' is-quiet' : '')} onClick={save} disabled={saved === kg}>{saved === kg ? <><CheckIcon size={18} /> Registrato oggi</> : saved ? 'Aggiorna peso' : 'Registra peso'}</button>
        <p className="e-sr" role="status">{burst > 0 && saved === kg ? `Registrati ${Train.num(kg)} kg` : ''}</p>
      </section>

      {days.length > 0 && <section className="e-scale-past">
        <div className="e-row"><h2 className="e-h2">Andamento</h2>{goal > 0 && <p className="e-count">{Math.abs(left) < 0.1 ? <strong>Obiettivo raggiunto</strong> : <><strong>{Train.num(Math.abs(left))} kg</strong> all'obiettivo</>}</p>}</div>
        {points.length > 1 && <>
          <Progress points={points} at={at} unit="kg" />
          <WeightChart points={points} unit="kg" at={at} onAt={setAt} goal={goal} label="Il tuo peso" />
        </>}
        <WeekList weeks={weeks} unit="kg" about={(n) => n === 1 ? '1 pesata' : `${n} pesate, conta l'ultima`} good={good}
          onSave={(d, [v]) => { Scale.put(d.date, v); if (d.date === today) set(v); onChange(); }} onRemove={(d) => { Scale.remove(d.date); onChange(); }} />
      </section>}
    </div>
  );
}
