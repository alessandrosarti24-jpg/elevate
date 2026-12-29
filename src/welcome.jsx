// Welcome — a power symbol made of living energy, missing its last stroke. "Yes" drops the stroke in and you fly through into the app.
// welcomeDue() is defined next to the splash in the page, because the splash needs it before the app has loaded.

const QUESTION = 'Ready to beat yesterday?';

function PowerRing({ live, leaving }) {
  const { useRef, useEffect } = React;
  const ref = useRef(null), state = useRef(null);
  state.current = { live, leaving };
  useEffect(() => {
    const el = ref.current, c = el.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, PI = Math.PI;
    const sparks = Array.from({ length: 90 }, () => ({ a: Math.random() * 2 * PI, p: Math.random(), s: 0.5 + Math.random(), w: 0.7 + Math.random() * 1.5 }));
    let W, H, raf, last = performance.now(), t = 0, gone = 0, v = 0.1, d = 0, tx = 0, ty = 0, sx = 0, sy = 0;
    const glow = (x, y, r, stops) => { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([p, s]) => g.addColorStop(p, s)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

    // The fly-through: rings of light and sparks rushing past
    const fly = (X, Y, out, dt) => {
      const q = Math.min(1, Math.max(0, (out - 0.08) * 5)), at = (p) => 40 * Math.pow(Math.hypot(W, H) * 1.1 / 40, p);
      v += (1.7 - v) * Math.min(1, dt * 3.4); d += v * dt;
      for (let i = 0; i < 13; i++) {
        const p = (i / 13 + d) % 1, r = at(p), a = q * Math.min(1, p / 0.16) * Math.pow(1 - p, 0.7), tone = i % 3 === 0 ? '255,206,120' : '214,204,186', turn = i * 0.7 + d * (i % 2 ? 2.2 : -2.2);
        c.strokeStyle = `rgba(${tone},${a})`; c.lineWidth = 0.9 + r * 0.006; c.beginPath(); c.arc(X, Y, r, 0, 2 * PI); c.stroke();
        c.strokeStyle = `rgba(${tone},${a * 0.45})`; c.beginPath(); c.arc(X, Y, r * 0.84, 0, 2 * PI); c.stroke();
        c.strokeStyle = `rgba(${tone},${a * 0.32})`; c.lineWidth = r * 0.06;
        for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(X, Y, r * 0.92, turn + k * 2.094, turn + k * 2.094 + 0.62); c.stroke(); }
      }
      for (const s of sparks) {
        s.p += v * s.s * dt * 1.5; if (s.p > 1) { s.p -= 1; s.a = Math.random() * 2 * PI; continue; }
        const r1 = at(Math.max(0, s.p - 0.045 * v)), r2 = at(s.p), x = Math.cos(s.a), y = Math.sin(s.a);
        c.strokeStyle = `rgba(255,244,218,${q * (1 - s.p) * 0.9})`; c.lineWidth = s.w; c.beginPath(); c.moveTo(X + x * r1, Y + y * r1); c.lineTo(X + x * r2, Y + y * r2); c.stroke();
      }
    };

    const draw = (dt) => {
      const { live, leaving } = state.current;
      if (live) t += dt; if (leaving) gone += dt; if (calm) t = 6;
      sx += (tx - sx) * Math.min(1, dt * 3); sy += (ty - sy) * Math.min(1, dt * 3);
      const out = calm ? 0 : Math.min(1, gone / 1.3), hit = out > 0, R = Math.min(104, W * 0.27, H * 0.135), X = W / 2 + sx * 9, Y = H * 0.386 + sy * 7, unit = R / 104;
      const drawn = Math.min(1, t / 1.5), e = 1 - Math.pow(1 - drawn, 3), drop = Math.min(1, out / 0.2), blow = Math.max(0, (out - 0.24) / 0.76), power = hit ? 1 + 1.4 * drop : 0.75 + 0.25 * Math.sin(t * 1.7);
      const gap = 0.62, a0 = -PI / 2 + gap, all = 2 * PI - gap * 2, grow = 1 + blow * blow * 5.5, fade = 1 - blow;
      c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
      glow(X, Y, 300 * unit, [[0, `rgba(230,140,60,${0.16 * power * e})`], [0.36, `rgba(230,140,60,${0.2 * power * e})`], [1, 'rgba(160,70,30,0)']]);
      c.strokeStyle = `rgba(255,238,204,${0.16 * (1 - out)})`; c.lineWidth = 2.4 * unit; c.beginPath(); c.arc(X, Y, R, a0, a0 + all); c.stroke();   // same dim ring as the loading frame
      if (e > 0) for (let j = 0; j < 13; j++) {                             // filaments of energy around the ring
        const m = Math.abs(j - 6), amp = (3.5 + m * 3.4) * unit * (hit ? 1 + drop * 0.8 : 1), core = m < 2;
        c.beginPath();
        for (let i = 0; i <= 120; i++) {
          const u = i / 120, a = a0 + all * e * u, n = Math.sin(a * 5 + t * (1.5 + j * 0.13) + j * 2.1) * 0.6 + Math.sin(a * 9 - t * (2.3 + j * 0.09) + j) * 0.4, r = (R + n * amp * Math.pow(Math.sin(PI * u), 0.55)) * grow;
          i ? c.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r) : c.moveTo(X + Math.cos(a) * r, Y + Math.sin(a) * r);
        }
        if (core) { c.strokeStyle = `rgba(230,140,50,${0.16 * fade * power})`; c.lineWidth = 15 * unit; c.stroke(); }
        c.strokeStyle = core ? `rgba(255,238,204,${0.85 * fade})` : `rgba(230,160,74,${(0.72 - m * 0.075) * fade * power})`; c.lineWidth = core ? 2.4 : 1.1; c.stroke();
      }
      const y0 = Y - R - 26 * unit, y1 = Y - 22 * unit;                     // the missing stroke
      if (!hit) {
        c.strokeStyle = `rgba(255,255,255,${0.17 * e})`; c.lineWidth = 3 * unit; c.setLineDash([1, 10 * unit]); c.beginPath(); c.moveTo(X, y0); c.lineTo(X, y1); c.stroke(); c.setLineDash([]);
        if (drawn === 1) { const s = (t * 0.55) % 1; glow(X, y0 + (y1 - y0) * s, 15 * unit, [[0, `rgba(255,240,206,${0.8 * Math.sin(s * PI)})`], [1, 'rgba(230,150,60,0)']]); }
      } else {
        const top = y0 - 260 * (1 - drop), at = (y) => Y + (y - Y) * grow;
        for (const [w, s] of [[22, `rgba(230,130,40,${0.3 * fade})`], [8, `rgba(255,206,120,${0.6 * fade})`], [4, `rgba(255,250,236,${fade})`]]) { c.strokeStyle = s; c.lineWidth = w * unit * (1 + blow); c.beginPath(); c.moveTo(X, at(top)); c.lineTo(X, at(top + y1 - y0)); c.stroke(); }
        if (drop === 1) { glow(X, Y, 150 + blow * 120, [[0, `rgba(255,240,206,${0.7 * fade})`], [0.5, `rgba(236,170,80,${0.35 * fade})`], [1, 'rgba(230,120,50,0)']]); fly(X, Y, blow, dt); }
      }
    };
    const size = () => { const k = Math.min(2, window.devicePixelRatio || 1); W = el.clientWidth; H = el.clientHeight; el.width = W * k; el.height = H * k; c.setTransform(k, 0, 0, k, 0, 0); if (calm) draw(0); };
    const lean = (e) => { tx = (e.clientX / W - 0.5) * 2; ty = (e.clientY / H - 0.5) * 2; };
    const tilt = (e) => { if (e.gamma == null) return; tx = Math.max(-1, Math.min(1, e.gamma / 28)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 28)); };
    const loop = (now) => { draw(Math.min(0.05, (now - last) / 1000)); last = now; raf = requestAnimationFrame(loop); };
    size(); window.addEventListener('resize', size);
    if (!calm) { raf = requestAnimationFrame(loop); window.addEventListener('pointermove', lean); window.addEventListener('deviceorientation', tilt); }
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); window.removeEventListener('pointermove', lean); window.removeEventListener('deviceorientation', tilt); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" />;
}

function Welcome({ live, onOpen }) {
  const { useState } = React;
  const [leaving, setLeaving] = useState(false);
  const yes = () => {
    if (leaving) return;
    setLeaving(true); localStorage.setItem('gym_welcome', Date.now());
    try { navigator.vibrate?.([12, 60, 22]); } catch (e) {}
    setTimeout(onOpen, matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 1300);
  };
  return (
    <div className={'e-welcome' + (live ? ' is-live' : '') + (leaving ? ' is-leaving' : '')} role="dialog" aria-modal="true" aria-labelledby="welcome-q">
      <PowerRing live={live} leaving={leaving} />
      <div className="e-w-text">
        <h1 id="welcome-q" lang="en" aria-label={QUESTION}>{QUESTION.split(' ').map((w, i) => <span key={i} aria-hidden="true"><i style={{ animationDelay: `${0.25 + i * 0.08}s` }}>{w}</i> </span>)}</h1>
        <button lang="en" onClick={yes}>Yes</button>
      </div>
    </div>
  );
}

window.Welcome = Welcome;
