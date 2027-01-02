// Shared UI primitives — exported to window

// Night, chalk and one warm light. Light means done: a logged set, an eaten meal, a trained day.
// blue / purple / orange are kept as names so older screens keep working; they are quiet tints now.
const C = {
  bg: '#0f1215', card: '#16191d', elevated: '#23272d',
  green: '#e6b04e', greenDim: 'rgba(230,176,78,0.14)',
  blue: '#b4bec8',  blueDim:  'rgba(180,190,200,0.10)',
  orange: '#e6b04e', orangeDim: 'rgba(230,176,78,0.14)',
  purple: '#d3c9b4', purpleDim: 'rgba(211,201,180,0.10)',
  text: '#efece4', muted: '#a3a8ae', border: 'rgba(239,236,228,0.10)',
  ink: '#1f1706', alert: '#f0917f',
};
window.C = C;

const Icon = ({ children, size = 24, stroke = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const CheckIcon = ({ size = 16 }) => <Icon size={size} stroke={3}><polyline points="19 7 10 17 5 12"/></Icon>;

function BottomNav({ active, onNav }) {
  const tabs = [
    { id: 'home',      label: 'Home',     icon: <Icon><path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z"/></Icon> },
    { id: 'workout',   label: 'Workout',  icon: <Icon><path d="M9 12h6"/><rect x="5.5" y="6" width="3.5" height="12" rx="1"/><rect x="15" y="6" width="3.5" height="12" rx="1"/><path d="M2.5 9.5v5M21.5 9.5v5"/></Icon> },
    { id: 'nutrition', label: 'Pasti',    icon: <Icon><path d="M7 3v18M4 3v5a3 3 0 006 0V3"/><path d="M17 21v-7M17 14c-2 0-3-2-3-5s1.5-6 3-6z"/></Icon> },
    { id: 'calendar',  label: 'Calendario', icon: <Icon><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/></Icon> },
  ];
  // The glass lens glides to the chosen tab. You can also press the bar and slide along it.
  const { useState, useRef } = React;
  const nav = useRef(null), press = useRef(null);
  const at = Math.max(0, tabs.findIndex(t => t.id === active)), last = tabs.length - 1;
  const [drag, setDrag] = useState(null);           // lens position while sliding, in tabs (1.5 = between 2nd and 3rd)
  const prev = useRef(at), dir = useRef('right');
  if (prev.current !== at) { dir.current = at > prev.current ? 'right' : 'left'; prev.current = at; }
  const spot = (e) => {
    const r = nav.current.getBoundingClientRect(), w = (r.width - 10) / tabs.length;
    return Math.max(0, Math.min(last, (e.clientX - r.left - 5) / w - 0.5));
  };
  const down = (e) => { if (e.button === 0) press.current = { x: e.clientX, moved: false }; };
  const move = (e) => {
    if (!press.current) return;
    if (!press.current.moved && Math.abs(e.clientX - press.current.x) > 8) { press.current.moved = true; nav.current.setPointerCapture(e.pointerId); }
    if (press.current.moved) setDrag(spot(e));
  };
  const up = (e) => {
    const p = press.current; press.current = null;
    if (!p || !p.moved) return;
    const to = Math.round(spot(e)); setDrag(null);
    if (e.type === 'pointerup' && to !== at) onNav(tabs[to].id);
  };
  const pos = drag ?? at, lit = Math.round(pos);
  return (
    <>
      <div className="e-nav-fade" aria-hidden="true" />
      <nav ref={nav} className={'e-nav' + (drag !== null ? ' is-sliding' : ` to-${dir.current}`)} aria-label="Menu principale" style={{ '--n': tabs.length, '--at': pos }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <span className="e-lens" aria-hidden="true" />
        {tabs.map((t, i) => (
          <button key={t.id} className={i === lit ? 'is-lit' : ''} onClick={() => onNav(t.id)} aria-current={active === t.id ? 'page' : undefined}>
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

// A switch whose thumb slides to the chosen option.
function Segments({ label, options, value, onChange, className = '' }) {
  const at = Math.max(0, options.findIndex(([id]) => id === value));
  return (
    <div className={`e-seg ${className}`} role="group" aria-label={label} style={{ '--n': options.length, '--at': at }}>
      {options.map(([id, text]) => <button key={id} aria-pressed={id === value} onClick={() => onChange(id)}>{text}</button>)}
    </div>
  );
}

function Card({ children, style, onClick }) {
  return (
    <div onClick={onClick} style={{ background:C.card, borderRadius:22, border:'1px solid transparent', padding:'16px', cursor: onClick ? 'pointer' : 'default', ...style }}>
      {children}
    </div>
  );
}

// ── Saved workout data (same localStorage keys as before) ────────────────────
const readJSON = (key, fallback) => {
  try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; }
};
const Train = {
  get types() { return Object.keys(GYM_DATA.workouts); }, // some plans have two workouts, others three
  calKey: (d) => `gym_cal_${d.getFullYear()}_${d.getMonth()}`,
  // What the calendar holds for a day: what you chose for that date ('none' = nothing, on purpose), else your fixed week
  stored: (d) => {
    const own = readJSON(Train.calKey(d), {})[d.getDate()];
    if (own) return own === 'none' ? null : own;
    const week = Train.week();
    return (week && localDay(d) >= week.from && week.days[d.getDay()]) || null;
  },
  // The same, leaving out workouts the chosen plan doesn't have
  typeOn: (d) => { const t = Train.stored(d); return t === 'rest' || Train.types.includes(t) ? t : null; },
  setDay: (d, type) => {
    const key = Train.calKey(d), cal = readJSON(key, {}), week = Train.week();
    delete cal[d.getDate()];
    if (type) cal[d.getDate()] = type;
    else if (week && localDay(d) >= week.from && week.days[d.getDay()]) cal[d.getDate()] = 'none';
    localStorage.setItem(key, JSON.stringify(cal));
  },
  // Fixed week: { from: '2027-01-02', days: { 1: 'A', 0: 'rest' } }, where 0 is Sunday. It starts today and repeats.
  week: () => readJSON('gym_week', null),
  setWeek: (days, changed) => {
    const today = localDay(new Date()), old = Train.week();
    // Days gone by keep what the previous week said
    if (old) for (const d = noon(old.from); localDay(d) < today; d.setDate(d.getDate() + 1)) {
      const key = Train.calKey(d), cal = readJSON(key, {}), type = old.days[d.getDay()];
      if (type && !cal[d.getDate()]) localStorage.setItem(key, JSON.stringify({ ...cal, [d.getDate()]: type }));
    }
    // The weekdays you just set win over single days chosen earlier, except a today you already trained on
    const trained = Train.today() > 0;
    Object.keys(localStorage).forEach((key) => {
      const m = /^gym_cal_(\d+)_(\d+)$/.exec(key); if (!m) return;
      const cal = readJSON(key, {});
      Object.keys(cal).forEach((n) => {
        const d = new Date(m[1], m[2], n, 12), day = localDay(d);
        if (day >= today && changed.includes(d.getDay()) && !(day === today && trained)) delete cal[n];
      });
      localStorage.setItem(key, JSON.stringify(cal));
    });
    if (Object.keys(days).length) localStorage.setItem('gym_week', JSON.stringify({ from: today, days })); else localStorage.removeItem('gym_week');
  },
  // Plans with a cycle: which week you are in, counted from your first workout. After four weeks off it starts again.
  planWeek: () => {
    const key = `${GYM_DATA.plan.id} ${localStorage.length} ${localDay(new Date())}`;
    if (Train.weekSeen?.key === key) return Train.weekSeen.n;
    const ids = new Set(Object.values(GYM_DATA.workouts).flatMap((w) => w.exercises.map((e) => e.id))), days = new Set();
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), m = /^gym_log_(\d{4}-\d\d-\d\d)_[ABC]_(.+)$/.exec(k);
      if (m && ids.has(m[2]) && readJSON(k, []).some(Train.isDone)) days.add(m[1]);
    }
    const all = [...days].sort(), apart = (a, b) => (noon(b) - noon(a)) / 86400000, today = localDay(new Date());
    let start = today;
    for (let i = all.length - 1; i >= 0 && apart(all[i], i === all.length - 1 ? today : all[i + 1]) <= 28; i--) start = all[i];
    const n = Math.max(1, Math.round(apart(mondayOf(start), mondayOf(today)) / 7) + 1);
    Train.weekSeen = { key, n };
    return n;
  },
  planReps: () => { const p = GYM_DATA.plan.progression, n = Train.planWeek(); return (p.find(([to]) => n <= to) || p[p.length - 1])[1]; },
  planStory: () => {
    const p = GYM_DATA.plan.progression, n = Train.planWeek(), end = p[p.length - 1][0];
    const steps = p.map(([to, reps], i) => `${reps} nelle settimane ${i ? p[i - 1][0] + 1 : 1}–${to}`).join(', ');
    return `${n > end ? `Ciclo di ${end} settimane finito` : `Settimana ${n} di ${end}`}: ora ${Train.planReps()} ripetizioni. Cambiano da sole: ${steps}`;
  },
  dayId: (d) => d.toISOString().split('T')[0],
  logKey: (type, exId, d = new Date()) => `gym_log_${Train.dayId(d)}_${type}_${exId}`,
  customKey: (type) => GYM_DATA.plan.id === 'p1' ? `gym_custom_ex_${type}` : `gym_custom_ex_${GYM_DATA.plan.id}_${type}`,
  short: (type) => { const w = GYM_DATA.workouts[type]; return w.optional ? 'Extra' : w.focus.split(' + ')[0]; },
  // 'Max' means to failure, 'Max-1' one rep short of it, 'MAX' (plank) means hold as long as possible
  reps: (ex) => ex.prog ? Train.planReps() : String(ex.reps).replace(/^max/i, 'max').replace('-', '−'),
  // Most exercises count kilos; planks count seconds and push-ups count reps
  word: (ex, kg, sec, rip) => ex.unit === 'sec' ? sec : ex.unit === 'rip' ? rip : kg,
  exercises: (type) => {
    const disabled = readJSON('gym_disabled_ex', []);
    const base = GYM_DATA.workouts[type].exercises.map(ex => ({ ...ex, reps: ex.prog ? Train.planReps() : ex.reps, history: readJSON(`gym_history_override_${ex.id}`, ex.history) }));
    return [...base, ...readJSON(Train.customKey(type), [])].filter(ex => !disabled.includes(ex.id));
  },
  num: (n) => String(n).replace('.', ','), // 7.5 is written 7,5 in Italian
  isDone: (entry) => typeof entry === 'object' ? !!entry?.done : false,
  weightOf: (entry) => (typeof entry === 'object' ? entry?.weight : entry) || '',
  doneCount: (log, ex) => (log || []).slice(0, ex.sets).filter(Train.isDone).length,
  // Newest earlier session for every exercise of a workout: { exId: [weights per set] }
  lastSessions: (type) => {
    const today = Train.dayId(new Date()), found = {};
    for (let i = 0; i < localStorage.length; i++) {
      const m = /^gym_log_(\d{4}-\d\d-\d\d)_([ABC])_(.+)$/.exec(localStorage.key(i));
      if (!m || m[2] !== type || m[1] >= today || (found[m[3]] && found[m[3]].date > m[1])) continue;
      const weights = readJSON(m[0], []).filter(Train.isDone).map(Train.weightOf).filter(Boolean);
      if (weights.length) found[m[3]] = { date: m[1], weights };
    }
    return found;
  },
  // Days with at least one logged set, from every gym plan: a Set of '2026-12-29'
  trainedDays: () => {
    const days = new Set();
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i), m = /^gym_log_(\d{4}-\d\d-\d\d)_[ABC]_/.exec(key);
      if (m && !days.has(m[1]) && readJSON(key, []).some(Train.isDone)) days.add(m[1]);
    }
    return days;
  },
  // Share of today's workout that is logged, 0 to 1
  today: () => Math.max(...Train.types.map((t) => {
    const all = Train.exercises(t), sets = all.reduce((n, ex) => n + ex.sets, 0);
    return sets ? all.reduce((n, ex) => n + Train.doneCount(readJSON(Train.logKey(t, ex.id), []), ex), 0) / sets : 0;
  })),
  // The weight you worked with last: the heaviest set of the newest session, else the last week in the history.
  lastWeight: (ex, sessions) => {
    const s = sessions[ex.id];
    if (s) return Math.max(...s.weights.map((w) => parseFloat(w) || 0)) || null;
    return ex.history?.length ? ex.history[ex.history.length - 1] || null : null;
  },
};

// ── Energy: the living light of the entry page, used wherever the app shows progress ──

// The light behind every page grows with today's logged sets.
const shine = () => document.documentElement.style.setProperty('--power', Train.today().toFixed(2));

// Runs a canvas painting while it is on screen. With reduced motion it paints one still picture per change.
let uncovered = false; // the light waits until the entry page has opened, so you see it come on
const covered = () => !uncovered && !(uncovered = !document.getElementById('splash') && !document.querySelector('.e-welcome:not(.is-leaving)'));
function useEnergy(paint) {
  const { useRef, useEffect } = React;
  const ref = useRef(null), latest = useRef(paint), still = useRef(null);
  latest.current = paint;
  useEffect(() => {
    const el = ref.current, c = el.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, raf = 0, last = 0, t = 0;
    const frame = (dt) => {
      if (!W) return;
      c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
      latest.current(c, W, H, calm ? 6 : t, calm ? 99 : dt);
    };
    const loop = (now) => { raf = requestAnimationFrame(loop); const dt = covered() ? 0 : Math.min(0.05, (now - last) / 1000); last = now; t += dt; frame(dt); };
    const size = () => { const k = Math.min(2, window.devicePixelRatio || 1); W = el.clientWidth; H = el.clientHeight; el.width = W * k; el.height = H * k; c.setTransform(k, 0, 0, k, 0, 0); frame(0); };
    const fit = new ResizeObserver(size); fit.observe(el);
    const watch = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting && !calm) { last = performance.now(); raf = requestAnimationFrame(loop); } });
    watch.observe(el); if (calm) still.current = () => frame(0);
    return () => { cancelAnimationFrame(raf); fit.disconnect(); watch.disconnect(); };
  }, []);
  useEffect(() => { still.current?.(); });
  return ref;
}
const ease = (from, to, dt, speed) => from + (to - from) * Math.min(1, dt * speed);
const glow = (c, x, y, r, stops) => { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([p, s]) => g.addColorStop(p, s)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const spark = (c, x, y, r, a) => glow(c, x, y, r, [[0, `rgba(255,248,228,${a})`], [0.18, `rgba(255,222,150,${a * 0.8})`], [1, 'rgba(230,140,50,0)']]);

// A bundle of filaments. at(u, off) is the point a share u along the way, pushed sideways by off.
function filaments(c, at, t, { n, amp, waves, steps, power = 1, width = 2.2 }) {
  const mid = (n - 1) / 2;
  for (let j = 0; j < n; j++) {
    const m = Math.abs(j - mid), hot = m < 1.5, a = amp * (0.16 + 0.84 * m / mid);
    c.beginPath();
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, x = u * waves;
      const [px, py] = at(u, (Math.sin(x + t * (1.5 + j * 0.13) + j * 2.1) * 0.6 + Math.sin(x * 1.8 - t * (2.3 + j * 0.09) + j) * 0.4) * a * Math.pow(Math.sin(Math.PI * u), 0.55));
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    if (hot) { c.strokeStyle = `rgba(230,140,50,${0.15 * power})`; c.lineWidth = width * 4.5; c.stroke(); }
    c.strokeStyle = hot ? 'rgba(255,238,204,.85)' : `rgba(230,160,74,${Math.min(1, (0.72 - 0.4 * m / mid) * power)})`; c.lineWidth = hot ? width : 1; c.stroke();
  }
}

// The power symbol from the entry page. The ring fills with energy, and the last stroke drops in when you finish.
function EnergyRing({ value, on, className = '' }) {
  const s = React.useRef({ p: 0, drop: 0, flash: 0 }).current;
  const ref = useEnergy((c, W, H, t, dt) => {
    const box = W - 80, R = box * 0.385, X = W / 2, Y = 40 + box * 0.56, PI = Math.PI, gap = 0.62, a0 = -PI / 2 + gap, all = 2 * PI - gap * 2;
    s.p = ease(s.p, on ? 1 : value, dt, 2.6);
    const full = on && s.p > 0.97, was = s.drop; s.drop = full ? Math.min(1, s.drop + dt * 3.2) : 0;
    if (was < 1 && s.drop === 1 && dt < 1) s.flash = 1;
    s.flash = Math.max(0, s.flash - dt * 0.9);
    const breathe = 0.8 + 0.2 * Math.sin(t * 1.7), power = breathe * (0.45 + 0.55 * s.p) + s.drop * 0.25 + s.flash;
    glow(c, X, Y, R + 40 + box * 0.12, [[0, `rgba(230,140,60,${0.2 * power})`], [0.5, `rgba(230,140,60,${0.15 * power})`], [1, 'rgba(160,70,30,0)']]);
    c.strokeStyle = 'rgba(255,238,204,.17)'; c.lineWidth = 2.4; c.beginPath(); c.arc(X, Y, R, a0, a0 + all); c.stroke();
    const sweep = all * s.p, end = a0 + sweep;
    if (s.p > 0.01) filaments(c, (u, off) => { const a = a0 + sweep * u; return [X + Math.cos(a) * (R + off), Y + Math.sin(a) * (R + off)]; }, t,
      { n: 9, amp: R * 0.17 * (1 + s.flash * 0.8), waves: sweep * 5, steps: Math.ceil(12 + 70 * s.p), power: power + 0.25 });
    if (!on) spark(c, X + Math.cos(end) * R, Y + Math.sin(end) * R, 13 + 3 * breathe, 0.9);
    const y0 = Y - R * 1.27, y1 = Y - R * 0.2;
    if (s.drop > 0) {
      const lift = R * 0.9 * (1 - s.drop) * (1 - s.drop);
      for (const [w, col] of [[13, `rgba(230,130,40,${0.3 * s.drop})`], [6, `rgba(255,206,120,${0.6 * s.drop})`], [3, `rgba(255,250,236,${s.drop})`]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(X, y0 - lift); c.lineTo(X, y1 - lift); c.stroke(); }
      if (s.flash) { c.strokeStyle = `rgba(255,214,140,${s.flash * 0.6})`; c.lineWidth = 1.5; c.beginPath(); c.arc(X, Y, R + (1 - s.flash) * 46, 0, 2 * PI); c.stroke(); }
    } else {
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 2.2; c.setLineDash([0.5, 6.5]); c.beginPath(); c.moveTo(X, y0); c.lineTo(X, y1); c.stroke(); c.setLineDash([]);
    }
  });
  return <div className={`e-power ${className}`} aria-hidden="true"><canvas ref={ref} /></div>;
}

// Today's workout as one line of energy: a dash per set, grouped by exercise. Logged sets come alive, and heavier lifts swing higher.
function EnergyLine({ items, currentId, onPick }) {
  const s = React.useRef({}).current;
  const max = Math.max(0, ...items.filter((i) => i.unit !== 'sec' && i.unit !== 'rip').map((i) => i.weight || 0));
  const ref = useEnergy((c, W, H, t, dt) => {
    const groups = ref.current.parentNode.querySelectorAll('.e-bar-group'), Y = H / 2, pad = ref.current.offsetLeft;
    items.forEach((it, i) => {
      if (!groups[i]) return;
      const g = s[it.id] || (s[it.id] = { p: 0, surge: 0, done: it.done }), now = it.id === currentId;
      if (it.done > g.done && dt < 1) g.surge = 1;
      g.done = it.done; g.p = ease(g.p, it.done, dt, 5); g.surge = Math.max(0, g.surge - dt * 1.1);
      const x0 = groups[i].offsetLeft - pad, slot = groups[i].offsetWidth / it.sets, len = g.p * slot;
      c.lineWidth = 3;
      for (let k = 0; k < it.sets; k++) if ((k + 1) * slot > len + 1) {
        c.strokeStyle = now ? 'rgba(255,238,204,.5)' : 'rgba(255,238,204,.2)';
        c.beginPath(); c.moveTo(Math.max(x0 + k * slot + 2.5, x0 + len), Y); c.lineTo(x0 + (k + 1) * slot - 2.5, Y); c.stroke();
      }
      const swing = (7 + 15 * (max && it.weight ? Math.sqrt(it.weight / max) : 0.4)) * Math.min(1, 0.35 + len / 60) * (1 + g.surge * 0.7);
      if (len > 1.5) {
        glow(c, x0 + len / 2, Y, Math.max(20, len * 0.75), [[0, `rgba(230,140,60,${0.12 + g.surge * 0.25})`], [1, 'rgba(230,140,60,0)']]);
        filaments(c, (u, off) => [x0 + u * len, Y + off], t, { n: 7, amp: swing, waves: 2.5 + len * 0.085, steps: Math.ceil(8 + len / 3), power: 1 + g.surge, width: 2 });
      }
      if (now && it.done < it.sets) spark(c, x0 + len + 1, Y, 13 + 3 * Math.sin(t * 3) + g.surge * 14, 0.95);
    });
  });
  return (
    <div className="e-bar" role="group" aria-label="Esercizi">
      <canvas ref={ref} aria-hidden="true" />
      {items.map((it) => (
        <button key={it.id} className="e-bar-group" style={{ flexGrow: it.sets }} onClick={() => onPick(it.id)} aria-label={`${it.name}, ${it.done} di ${it.sets} serie`} />
      ))}
    </div>
  );
}

// The small still version: an open ring for something to do, a lit one for something done.
const RING = 'M210.42 65.35 A104 104 0 1 1 89.58 65.35';
const PowerMark = ({ lit = 0 }) => (
  <svg className="e-mark" viewBox="34 34 232 232" aria-hidden="true">
    <path d={RING} />
    {lit > 0 && <path className="is-lit" pathLength="100" strokeDasharray={`${lit * 100} 300`} d={RING} />}
  </svg>
);

function Sparkline({ data, color = C.green, width = 120, height = 36 }) {
  const valid = data.filter(v => v != null && !isNaN(v));
  if (valid.length < 2) return <div style={{ width, height, display:'flex', alignItems:'center', justifyContent:'center', color:C.muted, fontSize:11 }}>–</div>;
  const min = Math.min(...valid);
  const max = Math.max(...valid);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - (((v ?? min) - min) / range) * (height - 8) - 4;
    return `${x},${y}`;
  }).join(' ');
  const last = valid[valid.length - 1];
  const first = valid[0];
  const lineColor = last >= first ? C.green : C.alert;
  return (
    <svg width={width} height={height} style={{ overflow:'visible' }}>
      <polyline points={pts} fill="none" stroke={lineColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {data.map((v, i) => v != null ? (
        <circle key={i} cx={(i / (data.length - 1)) * width} cy={height - ((v - min) / range) * (height - 8) - 4} r="2.5" fill={lineColor} />
      ) : null)}
    </svg>
  );
}

function Badge({ label, color = C.green, bg }) {
  return (
    <span style={{ background: bg || color + '22', color, fontSize:12, fontWeight:600, borderRadius:6, padding:'3px 8px' }}>{label}</span>
  );
}

function SectionHeader({ title, action, onAction }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
      <h2 className="e-h2">{title}</h2>
      {action && <button onClick={onAction} style={{ background:'none', border:'none', color:C.green, fontSize:13, fontWeight:600, cursor:'pointer', padding:0 }}>{action}</button>}
    </div>
  );
}

function MealIcon({ type, size = 22 }) {
  const paths = {
    morning:    <><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/></>,
    snack:      <><path d="M12 8c-2-1.5-6-1-6 4 0 4 2.5 8 4.5 8 .7 0 1-.3 1.5-.3s.8.3 1.5.3c2 0 4.5-4 4.5-8 0-5-4-5.5-6-4z"/><path d="M12 8c0-2 1-4 3-4.5"/></>,
    lunch:      <><path d="M3.5 11h17a8.5 8.5 0 01-5 7.7V20h-7v-1.3a8.5 8.5 0 01-5-7.7z"/><path d="M9 7.5c0-1.5 1-1.5 1-3M14 7.5c0-1.5 1-1.5 1-3"/></>,
    preworkout: <path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>,
    dinner:     <><path d="M7 3v18M4 3v5a3 3 0 006 0V3"/><path d="M17 21v-7M17 14c-2 0-3-2-3-5s1.5-6 3-6z"/></>,
    night:      <path d="M20 13.5A8 8 0 1110.5 4a6.5 6.5 0 009.5 9.5z"/>,
  };
  return <Icon size={size}>{paths[type] || paths.lunch}</Icon>;
}

Object.assign(window, { Icon, CheckIcon, readJSON, Train, shine, EnergyRing, EnergyLine, PowerMark, Segments, BottomNav, Card, Sparkline, Badge, SectionHeader, MealIcon, C });
