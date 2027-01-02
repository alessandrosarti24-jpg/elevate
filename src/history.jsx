// Histories that keep themselves: everything you record is gathered week by week, Monday to Sunday.

const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const noon = (day) => new Date(`${day}T12:00`);
const mondayOf = (day) => { const d = noon(day); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return localDay(d); };
const cap = (t) => t.replace(/^./, (l) => l.toUpperCase());
const dayName = (day) => {
  const today = new Date(), d = noon(day), year = d.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {};
  return day === localDay(today) ? 'Oggi' : cap(d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', ...year }));
};
const weekName = (monday) => {
  const start = noon(monday), end = noon(monday), now = mondayOf(localDay(new Date())), before = noon(now); end.setDate(end.getDate() + 6); before.setDate(before.getDate() - 7);
  if (monday === now) return 'Questa settimana';
  if (monday === localDay(before)) return 'Settimana scorsa';
  const month = (d) => d.toLocaleDateString('it-IT', { month: 'short' });
  return `${start.getDate()}${start.getMonth() === end.getMonth() ? '' : ` ${month(start)}`} – ${end.getDate()} ${month(end)}${end.getFullYear() === new Date().getFullYear() ? '' : ` ${end.getFullYear()}`}`;
};
const signed = (n) => `${n > 0 ? '+' : '−'}${Train.num(Math.abs(Math.round(n * 10) / 10))}`;

// days: oldest first, { id, date, values, top }. weight(days) is the number that stands for the week.
function byWeek(days, weight) {
  const weeks = [];
  days.forEach((d) => {
    const monday = mondayOf(d.date), last = weeks[weeks.length - 1];
    if (last?.id === monday) last.days.push(d); else weeks.push({ id: monday, name: weekName(monday), days: [d] });
  });
  return weeks.map((w) => ({ ...w, top: weight(w.days) }));
}

// Weights as one line, oldest to newest. Slide a finger along it to read any point. The goal, if there is one, is a dashed line.
function WeightChart({ points, unit, at, onAt, goal, label }) {
  const { useRef, useState, useLayoutEffect } = React;
  const ref = useRef(null), [W, setW] = useState(310);
  useLayoutEffect(() => { const fit = () => setW(ref.current.clientWidth || 310); fit(); const o = new ResizeObserver(fit); o.observe(ref.current); return () => o.disconnect(); }, []);
  const H = 118, top = 30, bottom = 98, tops = points.map((p) => p.top), all = goal ? [...tops, goal] : tops, lo = Math.min(...all), hi = Math.max(...all), last = points.length - 1;
  const yOf = (v) => hi === lo ? 64 : bottom - (bottom - top) * (v - lo) / (hi - lo);
  const xy = points.map((p, i) => [8 + (W - 16) * i / last, yOf(p.top)]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''), i = at ?? last;
  const find = (e) => { const r = ref.current.getBoundingClientRect(); onAt(Math.max(0, Math.min(last, Math.round((e.clientX - r.left - 8) / (W - 16) * last)))); };
  return (
    <svg ref={ref} className="e-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}, dal più vecchio al più recente: ${tops.map(Train.num).join(', ')} ${unit}`}
      onPointerDown={find} onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) find(e); }} onPointerUp={() => onAt(null)} onPointerLeave={() => onAt(null)} onPointerCancel={() => onAt(null)}>
      <defs><linearGradient id="under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e69646" stopOpacity=".26" /><stop offset="1" stopColor="#e69646" stopOpacity="0" /></linearGradient></defs>
      <path d={`${line}L${xy[last][0]} ${H}L${xy[0][0]} ${H}Z`} fill="url(#under)" />
      {goal > 0 && <><path d={`M0 ${yOf(goal)}H${W}`} stroke="rgba(255,238,204,.4)" strokeWidth="1.5" strokeDasharray="2 6" strokeLinecap="round" />
        <text x={W / 2} y={yOf(goal) + (yOf(goal) > 80 ? 17 : -8)} textAnchor="middle">Obiettivo {Train.num(goal)}</text></>}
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

// One row per week, newest first. Open a week to see its days; the pencil corrects a wrong number.
function WeekList({ weeks, unit, about, good, onSave, onRemove }) {
  const { useState } = React;
  const [open, setOpen] = useState(null), [fixing, setFixing] = useState(null), [draft, setDraft] = useState([]), [sure, setSure] = useState(false), [all, setAll] = useState(false);
  const rows = [...weeks].reverse(), shown = all ? rows : rows.slice(0, 5), ready = draft.every((x) => parseFloat(x) > 0);
  const fix = (d) => { setSure(false); setFixing(fixing === d.id ? null : d.id); setDraft(d.values.map(String)); };
  const done = () => { setFixing(null); setSure(false); };
  return <>
    <ol className="e-hist">
      {shown.map((w, k) => {
        const before = rows[k + 1], diff = before ? Math.round((w.top - before.top) * 10) / 10 : 0, isOpen = open === w.id;
        const row = <>
          <span><strong>{w.name}</strong><small>{w.about || about(w.days.length)}</small></span>
          <b>{Train.num(w.top)} {unit}</b>
          <em className={diff && good(diff) ? 'is-up' : ''}>{diff ? signed(diff) : ''}</em>
        </>;
        if (!w.days) return <li key={w.id}><div className="e-hist-row">{row}<i /></div></li>;
        return (
          <li key={w.id}>
            <button className="e-hist-row" aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? null : w.id); done(); }}>{row}<Icon size={18}><polyline points={isOpen ? '6 15 12 9 18 15' : '6 9 12 15 18 9'} /></Icon></button>
            {isOpen && <ul className="e-days">
              {[...w.days].reverse().map((d) => (
                <li key={d.id}>
                  <button aria-expanded={fixing === d.id} aria-label={`Correggi ${d.date ? dayName(d.date) : w.name}`} onClick={() => fix(d)}>
                    <span>{d.date ? dayName(d.date) : 'Senza data'}</span><b>{d.values.map(Train.num).join(' / ')} {unit}</b><Icon size={16}><path d="M4 20l1-4L16 5l3 3L8 19z" /></Icon>
                  </button>
                  {fixing === d.id && (
                    <div className="e-hist-form">
                      <div>{draft.map((x, i) => (
                        <label key={i}><span>{draft.length > 1 ? `Serie ${i + 1}` : unit}</span><input type="number" inputMode="decimal" step="0.1" min="0" value={x} onFocus={(e) => e.target.select()} onChange={(e) => setDraft(draft.map((v, j) => j === i ? e.target.value : v))} /></label>
                      ))}</div>
                      <div className="e-actions">
                        <button className="is-danger" onClick={() => { if (!sure) { setSure(true); return; } onRemove(d); done(); }}>{sure ? 'Elimina davvero' : 'Elimina'}</button>
                        <button className="is-main" disabled={!ready} onClick={() => { onSave(d, draft.map(parseFloat)); done(); }}>Salva</button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>}
          </li>
        );
      })}
    </ol>
    {rows.length > 5 && <div className="e-actions"><button onClick={() => setAll(!all)}>{all ? 'Mostra meno' : 'Mostra tutto'}</button></div>}
  </>;
}

// Big line above a chart: how far you have come, or the point under your finger
function Progress({ points, at, unit, better }) {
  const first = points[0].top, last = points[points.length - 1].top, gain = Math.round((last - first) * 10) / 10, seen = at != null && points[at];
  const best = better ? better(points.map((p) => p.top)) : last;
  return (
    <p className="e-hist-now">
      {seen ? <><strong>{Train.num(seen.top)} {unit}</strong><span>{seen.name}</span></>
        : gain ? <><strong>{signed(gain)} {unit}</strong><span>da {Train.num(first)} a {Train.num(last)}{best !== last ? `, record ${Train.num(best)}` : ''}</span></>
        : <><strong>{Train.num(last)} {unit}</strong><span>{best !== last ? `come all'inizio, record ${Train.num(best)}` : 'stabile'}</span></>}
    </p>
  );
}

// History of one exercise, made only from the sets you log: the heaviest weight of every week.
function HistoryPanel({ ex, onChange }) {
  const [at, setAt] = React.useState(null);
  const days = [], old = ex.history || [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i), m = /^gym_log_(\d{4}-\d\d-\d\d)_[ABC]_(.+)$/.exec(key);
    if (!m || m[2] !== ex.id) continue;
    const values = readJSON(key, []).filter(Train.isDone).map((e) => parseFloat(Train.weightOf(e))).filter((v) => v > 0);
    if (values.length) days.push({ id: key, key, date: m[1], values, top: Math.max(...values) });
  }
  days.sort((a, b) => a.date < b.date ? -1 : 1);
  // Weights from before the app logged workouts: numbered weeks without a date
  const early = old.map((w, i) => ({ id: `w${i}`, name: old.length === 1 ? 'Peso di partenza' : `Settimana ${i + 1}`, about: 'senza data', top: Number(w) || 0, days: [{ id: `w${i}`, week: i, values: [Number(w) || 0] }] })).filter((w) => w.top > 0);
  const weeks = [...early, ...byWeek(days, (d) => Math.max(...d.map((x) => x.top)))], points = weeks.slice(-24);

  const earlier = (change) => { const next = [...old]; change(next); localStorage.setItem(`gym_history_override_${ex.id}`, JSON.stringify(next)); };
  const save = (d, v) => {
    if (d.key) { let n = 0; localStorage.setItem(d.key, JSON.stringify(readJSON(d.key, []).map((e) => Train.isDone(e) && parseFloat(Train.weightOf(e)) > 0 ? { ...e, weight: String(v[n++]) } : e))); }
    else earlier((w) => { w[d.week] = v[0]; });
    onChange();
  };
  const remove = (d) => { if (d.key) localStorage.removeItem(d.key); else earlier((w) => w.splice(d.week, 1)); onChange(); };

  return (
    <div className="e-panel">
      {points.length > 1 && <>
        <Progress points={points} at={at} unit={ex.unit} better={(t) => Math.max(...t)} />
        <WeightChart points={points} unit={ex.unit} at={at} onAt={setAt} label={Train.word(ex, 'Peso per settimana', 'Tempo per settimana', 'Ripetizioni per settimana')} />
      </>}
      <p className="e-note">{weeks.length ? `Si aggiorna da solo: ogni settimana conta ${Train.word(ex, 'il peso più alto', 'il tempo più lungo', 'la serie con più ripetizioni')} che registri.` : 'Registra la prima serie: da lì lo storico si riempie da solo, settimana per settimana.'}</p>
      <WeekList weeks={weeks} unit={ex.unit} about={(n) => n === 1 ? '1 allenamento' : `${n} allenamenti`} good={(d) => d > 0} onSave={save} onRemove={remove} />
    </div>
  );
}
