// Rest between sets: starts by itself when you log a set. The end time is saved, so it survives a reload or a look at another page.
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const Rest = {
  now: readJSON('gym_rest_now', null),   // { exId, from, total } while resting
  ended: 0,                              // when the last rest ran out, to show it for a moment
  buttonInView: false,                   // the log button shows the countdown; when it is out of sight the pill does
  subs: new Set(), timer: 0, shown: null, audio: null, lock: null,

  // Your own time for the exercise, else the one in the plan, else a minute and a half
  secondsFor: (ex) => readJSON('gym_rest', {})[ex.id] || (ex.rest ? ex.rest.split(':').reduce((m, s) => m * 60 + Number(s), 0) : 90),
  left: () => Rest.now ? Math.max(0, Math.ceil((Rest.now.from + Rest.now.total * 1000 - Date.now()) / 1000)) : 0,
  fresh: () => Date.now() - Rest.ended < 6000,
  sound: () => localStorage.getItem('gym_rest_sound') !== 'off',
  tell: () => Rest.subs.forEach((f) => f()),

  start(ex) { Rest.now = { exId: ex.id, from: Date.now(), total: Rest.secondsFor(ex) }; Rest.ended = 0; Rest.save(); Rest.unlock(); Rest.run(); if (Native.on) Native.ready(true); },
  stop() { Rest.now = null; Rest.ended = 0; Rest.save(); Rest.run(); },
  setSeconds(exId, seconds) {
    const s = Math.max(15, Math.min(600, seconds));
    localStorage.setItem('gym_rest', JSON.stringify({ ...readJSON('gym_rest', {}), [exId]: s }));
    if (Rest.now?.exId === exId) { Rest.now = { ...Rest.now, total: s }; Rest.save(); }
    Rest.run();
  },
  toggleSound() { localStorage.setItem('gym_rest_sound', Rest.sound() ? 'off' : 'on'); if (Rest.sound()) { Rest.unlock(); Rest.beep(); } Rest.tell(); },
  save: () => Rest.now ? localStorage.setItem('gym_rest_now', JSON.stringify(Rest.now)) : localStorage.removeItem('gym_rest_now'),

  run() {
    clearInterval(Rest.timer); Rest.shown = null; Rest.awake();
    if (Rest.now) Rest.timer = setInterval(Rest.tick, 200);
    Rest.tick(); Rest.tell();
  },
  tick() {
    if (!Rest.now) return;
    const late = Date.now() - (Rest.now.from + Rest.now.total * 1000);
    if (late < 0) { const left = Rest.left(); if (left !== Rest.shown) { Rest.shown = left; Rest.tell(); } return; }
    clearInterval(Rest.timer); Rest.now = null; Rest.save(); Rest.awake();
    // If the phone was locked or the app closed meanwhile, the rest is simply over: no late alarm.
    // In the Android app, behind other apps, the notification does the talking.
    if (late < 3000 && !(Native.on && document.visibilityState !== 'visible')) { Rest.ended = Date.now(); try { navigator.vibrate?.([180, 90, 180]); } catch (e) {} if (Rest.sound()) Rest.beep(); setTimeout(Rest.tell, 6100); }
    Rest.tell();
  },

  // Phones only allow sound that starts from a tap, so it is prepared when you log the set. It plays over your music without stopping it.
  unlock() {
    if (!Rest.sound()) return;
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
      Rest.audio = Rest.audio || new (window.AudioContext || window.webkitAudioContext)();
      if (Rest.audio.state !== 'running') Rest.audio.resume();
    } catch (e) {}
  },
  beep() {
    const a = Rest.audio; if (!a) return;
    try {
      [[660, 0], [660, 0.2], [990, 0.4]].forEach(([hz, at]) => {
        const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at + 0.02;
        o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + (hz > 700 ? 0.5 : 0.16));
        o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.55);
      });
    } catch (e) {}
  },
  // Keeps the screen on while the countdown runs, where the phone allows it
  async awake() {
    try {
      if (Rest.now && !Rest.lock && document.visibilityState === 'visible') {
        const lock = await navigator.wakeLock?.request('screen');
        if (!lock) return;
        if (!Rest.now || Rest.lock) { lock.release(); return; }
        Rest.lock = lock; lock.addEventListener('release', () => { if (Rest.lock === lock) Rest.lock = null; });
      } else if (!Rest.now && Rest.lock) { const lock = Rest.lock; Rest.lock = null; await lock.release(); }
    } catch (e) {}
  },
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { Rest.tick(); Rest.awake(); } });
if (Rest.now) Rest.run();

function useRest() {
  const [, again] = React.useState(0);
  React.useEffect(() => { const f = () => again((n) => n + 1); Rest.subs.add(f); return () => { Rest.subs.delete(f); }; }, []);
  return Rest.left();
}

// The log button. While you rest it fills with light and shows the time left; you can still log whenever you like.
function LogButton({ text, onClick }) {
  const left = useRest(), ref = React.useRef(null), now = Rest.now;
  React.useEffect(() => {
    const see = (v) => { if (Rest.buttonInView !== v) { Rest.buttonInView = v; Rest.tell(); } };
    const watch = new IntersectionObserver(([e]) => see(e.isIntersecting), { rootMargin: '0px 0px -90px 0px', threshold: 0.5 });
    watch.observe(ref.current);
    return () => { watch.disconnect(); see(false); };
  }, []);
  const face = <><strong>{clock(left)}</strong><span>{text}</span></>;
  const full = now ? Math.min(1, (now.total - left + 1) / now.total) : 1;
  return (
    <button ref={ref} className={'e-btn is-big' + (now ? ' is-charging' : Rest.fresh() ? ' is-inviting is-now' : '')} onClick={onClick} aria-label={now ? `${text}, recupero ancora ${clock(left)}` : undefined}>
      {now ? <>
        <span className="e-face" aria-hidden="true">{face}</span>
        <span key={now.from} className="e-face is-lit" aria-hidden="true" style={{ clipPath: `inset(0 ${((1 - full) * 100).toFixed(2)}% 0 0)` }}>{face}</span>
      </> : text}
    </button>
  );
}

// Under the button: how long you rest for this exercise. The app remembers it.
function RestRow({ ex }) {
  useRest();
  const now = Rest.now, id = now ? now.exId : ex.id, seconds = now ? now.total : Rest.secondsFor(ex), sound = Rest.sound();
  return (
    <div className="e-rest" role="group" aria-label="Recupero tra le serie">
      {now ? <button className="e-rest-skip" onClick={Rest.stop}>Salta</button> : <span role="status">{Rest.fresh() ? 'Recupero finito' : 'Recupero'}</span>}
      <button className="e-rest-step" onClick={() => Rest.setSeconds(id, seconds - 15)} aria-label="15 secondi in meno"><Icon size={20} stroke={2.2}><path d="M6 12h12" /></Icon></button>
      <strong>{clock(seconds)}</strong>
      <button className="e-rest-step" onClick={() => Rest.setSeconds(id, seconds + 15)} aria-label="15 secondi in più"><Icon size={20} stroke={2.2}><path d="M6 12h12M12 6v12" /></Icon></button>
      <button className="e-bell" aria-pressed={sound} onClick={Rest.toggleSound} aria-label="Suono a fine recupero">
        <Icon size={21}><path d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 1.5h-15zM10 21h4" />{!sound && <path d="M4 4l16 16" />}</Icon>
      </button>
    </div>
  );
}

// The countdown follows you to the other pages. Tap it to go back to your set.
function RestPill({ onOpen }) {
  const left = useRest(), now = Rest.now;
  if (Rest.buttonInView || (!now && !Rest.fresh())) return null;
  return (
    <button className="e-rest-pill" onClick={onOpen}>
      <span><PowerMark lit={now ? Math.max(0.02, left / now.total) : 1} /></span>
      {now ? <><strong>{clock(left)}</strong>di recupero</> : 'Recupero finito, torna al workout'}
    </button>
  );
}
