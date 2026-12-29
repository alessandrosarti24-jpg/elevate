// Weight history of one exercise: how far you have come, every workout with its date, and quick corrections.

// Oldest first. The numbered weeks come from before the app logged workouts, so they have no date.
function historyOf(ex) {
  const weeks = (ex.history || []).map((w, i) => ({ id: `w${i}`, week: i, values: [w], top: Number(w) || 0 }));
  const days = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i), m = /^gym_log_(\d{4}-\d\d-\d\d)_[ABC]_(.+)$/.exec(key);
    if (!m || m[2] !== ex.id) continue;
    const values = readJSON(key, []).filter(Train.isDone).map((e) => parseFloat(Train.weightOf(e))).filter((v) => v > 0);
    if (values.length) days.push({ id: key, key, date: m[1], values, top: Math.max(...values) });
  }
  return [...weeks.filter((w) => w.top > 0), ...days.sort((a, b) => a.date < b.date ? -1 : 1)];
}
const whenOf = (s, alone) => {
  if (!s.date) return alone ? 'Peso di partenza' : `Settimana ${s.week + 1}`;
  const today = new Date(), yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  if (s.date === Train.dayId(today)) return 'Oggi';
  if (s.date === Train.dayId(yesterday)) return 'Ieri';
  const d = new Date(`${s.date}T12:00`), year = d.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {};
  return d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', ...year }).replace(/^./, (l) => l.toUpperCase());
};
const signed = (n) => `${n > 0 ? '+' : '−'}${Train.num(Math.abs(Math.round(n * 10) / 10))}`;

// The heaviest set of each workout as one line. Slide a finger along it to read any point.
function WeightChart({ points, unit, at, onAt, alone }) {
  const { useRef, useState, useLayoutEffect } = React;
  const ref = useRef(null), [W, setW] = useState(310);
  useLayoutEffect(() => { const fit = () => setW(ref.current.clientWidth || 310); fit(); const o = new ResizeObserver(fit); o.observe(ref.current); return () => o.disconnect(); }, []);
  const H = 118, top = 30, bottom = 98, tops = points.map((p) => p.top), lo = Math.min(...tops), hi = Math.max(...tops), last = points.length - 1;
  const xy = points.map((p, i) => [8 + (W - 16) * i / last, hi === lo ? 64 : bottom - (bottom - top) * (p.top - lo) / (hi - lo)]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''), i = at ?? last;
  const find = (e) => { const r = ref.current.getBoundingClientRect(); onAt(Math.max(0, Math.min(last, Math.round((e.clientX - r.left - 8) / (W - 16) * last)))); };
  return (
    <svg ref={ref} className="e-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Peso per allenamento, dal più vecchio al più recente: ${tops.map(Train.num).join(', ')} ${unit}`}
      onPointerDown={find} onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) find(e); }} onPointerUp={() => onAt(null)} onPointerLeave={() => onAt(null)} onPointerCancel={() => onAt(null)}>
      <defs><linearGradient id="under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e69646" stopOpacity=".26" /><stop offset="1" stopColor="#e69646" stopOpacity="0" /></linearGradient></defs>
      <path d={`${line}L${xy[last][0]} ${H}L${xy[0][0]} ${H}Z`} fill="url(#under)" />
      {at != null && <path d={`M${xy[i][0]} 16V${H}`} stroke="rgba(255,238,204,.3)" strokeWidth="1" />}
      <path d={line} fill="none" stroke="#e6b04e" strokeOpacity=".22" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" />
      <path d={line} fill="none" stroke="#f4c871" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {xy.map(([x, y], k) => (k === i || points.length <= 10) && <circle key={k} cx={x} cy={y} r={k === i ? 6 : 4} fill={k === i ? '#fff0d0' : '#f4c871'} stroke="#15181c" strokeWidth="2" />)}
      {at == null && <>
        <text x="0" y={xy[0][1] - 13}>{Train.num(tops[0])}</text>
        <text x={W} y={xy[last][1] - 13} textAnchor="end" style={{ fill: 'var(--chalk)', fontWeight: 650 }}>{Train.num(tops[last])} {unit}</text>
      </>}
    </svg>
  );
}

function HistoryPanel({ ex, type, onChange }) {
  const { useState } = React;
  const [open, setOpen] = useState(null);     // row being corrected, or 'new'
  const [draft, setDraft] = useState([]);
  const [day, setDay] = useState('');
  const [sure, setSure] = useState(false);
  const [all, setAll] = useState(false);
  const [at, setAt] = useState(null);         // point under the finger
  const list = historyOf(ex), today = Train.dayId(new Date()), alone = (ex.history || []).length === 1;
  const points = list.slice(-24), first = points[0], last = points[points.length - 1], gain = last ? last.top - first.top : 0, best = Math.max(0, ...list.map((s) => s.top));
  const label = ex.unit === 'sec' ? 'Tempo' : 'Peso';

  const edit = (s) => { setSure(false); setOpen(open === s.id ? null : s.id); setDraft(s.values.map(String)); };
  const add = () => { const d = new Date(); d.setDate(d.getDate() - 1); setDay(Train.dayId(d)); setDraft([last ? String(last.top) : '']); setSure(false); setOpen('new'); };
  const done = () => { setOpen(null); setSure(false); onChange(); };
  const weeks = (change) => { const next = [...ex.history]; change(next); localStorage.setItem(`gym_history_override_${ex.id}`, JSON.stringify(next)); };
  const save = (s) => {
    const v = draft.map((x) => parseFloat(x)); if (v.some((n) => !(n > 0))) return;
    if (!s) {
      const key = `gym_log_${day}_${type}_${ex.id}`;
      localStorage.setItem(key, JSON.stringify(Array.from({ length: ex.sets }, () => ({ weight: String(v[0]), done: true }))));
    } else if (s.key) {
      let n = 0; localStorage.setItem(s.key, JSON.stringify(readJSON(s.key, []).map((e) => Train.isDone(e) && parseFloat(Train.weightOf(e)) > 0 ? { ...e, weight: String(v[n++]) } : e)));
    } else weeks((w) => { w[s.week] = v[0]; });
    done();
  };
  const remove = (s) => { if (!sure) { setSure(true); return; } if (s.key) localStorage.removeItem(s.key); else weeks((w) => w.splice(s.week, 1)); done(); };
  const field = (i, text) => (
    <label key={i}><span>{text}</span><input type="number" inputMode="decimal" step="0.5" min="0" value={draft[i] ?? ''} onFocus={(e) => e.target.select()} onChange={(e) => setDraft(draft.map((v, j) => j === i ? e.target.value : v))} /></label>
  );
  const taken = open === 'new' && list.find((s) => s.date === day);
  const ready = draft.every((x) => parseFloat(x) > 0);

  const seen = at != null && points[at];
  const rows = [...list].reverse(), shown = all ? rows : rows.slice(0, 4);
  return (
    <div className="e-panel">
      {points.length > 1 && <>
        <p className="e-hist-now">
          {seen ? <><strong>{Train.num(seen.top)} {ex.unit}</strong><span>{whenOf(seen, alone)}</span></>
            : gain ? <><strong>{signed(gain)} {ex.unit}</strong><span>da {Train.num(first.top)} a {Train.num(last.top)}{best > last.top ? `, record ${Train.num(best)}` : ''}</span></>
            : <><strong>{Train.num(last.top)} {ex.unit}</strong><span>{best > last.top ? `come all'inizio, record ${Train.num(best)}` : 'sempre lo stesso peso'}</span></>}
        </p>
        <WeightChart points={points} unit={ex.unit} at={at} onAt={setAt} />
      </>}
      {!list.length && <p className="e-muted">Qui vedrai i tuoi pesi, allenamento per allenamento. Si riempie da solo quando registri le serie.</p>}

      <ol className="e-hist">
        {shown.map((s, k) => {
          const before = rows[k + 1], diff = before ? s.top - before.top : 0, same = s.values.every((v) => v === s.values[0]), live = s.date === today, isOpen = open === s.id;
          const row = <>
            <span><strong>{whenOf(s, alone)}</strong><small>{!s.date ? 'senza data' : same ? `${s.values.length} ${s.values.length === 1 ? 'serie' : 'serie uguali'}` : s.values.map(Train.num).join(' / ')}</small></span>
            <b>{Train.num(s.top)} {ex.unit}</b>
            <em className={diff > 0 ? 'is-up' : ''}>{diff ? signed(diff) : ''}</em>
            {live ? <i style={{ width: 16 }} /> : <Icon size={16}><path d="M4 20l1-4L16 5l3 3L8 19z" /></Icon>}
          </>;
          return (
            <li key={s.id}>
              {live ? <div className="e-hist-row">{row}</div> : <button className="e-hist-row" aria-expanded={isOpen} onClick={() => edit(s)}>{row}</button>}
              {isOpen && (
                <div className="e-hist-form">
                  <div>{s.values.map((_, i) => field(i, s.date ? `Serie ${i + 1}` : `${label}, ${ex.unit}`))}</div>
                  <div className="e-actions">
                    <button className="is-danger" onClick={() => remove(s)}>{sure ? 'Elimina davvero' : 'Elimina'}</button>
                    <button className="is-main" disabled={!ready} onClick={() => save(s)}>Salva</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {open === 'new' ? (
        <div className="e-hist-form is-wide">
          <div>
            <label><span>Giorno</span><input type="date" value={day} max={today} onChange={(e) => setDay(e.target.value)} /></label>
            {field(0, `${label}, ${ex.unit}`)}
          </div>
          {taken && <p className="e-tip">{whenOf(taken)} c'è già: toccalo nell'elenco per correggerlo.</p>}
          <div className="e-actions">
            <button onClick={() => setOpen(null)}>Annulla</button>
            <button className="is-main" disabled={!ready || !day || day >= today || !!taken} onClick={() => save(null)}>Aggiungi</button>
          </div>
        </div>
      ) : (
        <div className="e-actions">
          {rows.length > 4 && <button onClick={() => setAll(!all)}>{all ? 'Mostra meno' : `Mostra tutti, ${rows.length}`}</button>}
          <button onClick={add}>Aggiungi un giorno</button>
        </div>
      )}
    </div>
  );
}
