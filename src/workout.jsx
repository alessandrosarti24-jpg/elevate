// Workout Screen — one exercise at a time, one tap per set

function getYouTubeId(url) {
  if (!url) return null;
  const patterns = [/youtu\.be\/([^?&\s]+)/,/youtube\.com\/watch\?v=([^&\s]+)/,/youtube\.com\/shorts\/([^?&\s]+)/,/youtube\.com\/embed\/([^?&\s]+)/];
  for (const p of patterns) { const m = url.match(p); if (m) return m[1]; }
  return null;
}

function YouTubeEmbed({ url }) {
  const { useState } = React;
  const [loaded, setLoaded] = useState(false);
  const id = getYouTubeId(url);
  if (!id) return null;
  return (
    <div style={{ borderRadius:10, overflow:'hidden', background:'#000', aspectRatio:'16/9', position:'relative' }}>
      {!loaded && (
        <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'#111', cursor:'pointer' }} onClick={()=>setLoaded(true)}>
          <img src={`https://img.youtube.com/vi/${id}/mqdefault.jpg`} alt="" onError={(e)=>{e.target.style.visibility='hidden'}} style={{ width:'100%', height:'100%', objectFit:'cover', opacity:0.7 }} />
          <div style={{ position:'absolute', width:52, height:52, borderRadius:'50%', background:C.green, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill={C.ink}><polygon points="5 3 19 12 5 21 5 3"/></svg>
          </div>
        </div>
      )}
      {loaded && (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen style={{ width:'100%', height:'100%', border:'none', display:'block' }} />
      )}
    </div>
  );
}

// Start and finish photos, then the steps
function HowTo({ id }) {
  const it = GYM_DATA.library[id];
  return (
    <div className="e-howto">
      <div className="e-photos">
        {['Inizio', 'Fine'].map((label, i) => <figure key={label}><img src={`/exercises/${id}-${i}.webp`} alt={`${it.name}, posizione: ${label.toLowerCase()}`} onError={(e) => { e.target.style.visibility = 'hidden'; }} /><figcaption>{label}</figcaption></figure>)}
      </div>
      <ol>{it.steps.map((t, i) => <li key={i}>{t}</li>)}</ol>
      {it.link && <YouTubeEmbed url={it.link} />}
    </div>
  );
}

// Warm-up, rest and stretching advice of the plan. Its links open a video, or the photos of an exercise right here.
function PlanNotes({ notes }) {
  const [open, setOpen] = React.useState(null);
  return (
    <dl className="e-notes">
      {notes.map(([title, text, links]) => {
        const mine = links.some(([, url]) => url === open);
        return (
          <div key={title}><dt>{title}</dt><dd>{text.replace('{progression}', () => Train.planStory())}
            {links.length > 0 && <span className="e-links">{links.map(([label, url]) => url.startsWith('lib:')
              ? <button key={url} aria-expanded={open === url} onClick={() => setOpen(open === url ? null : url)}>{label}</button>
              : <a key={url} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}</span>}
            {mine && <HowTo key={open} id={open.slice(4)} />}</dd></div>
        );
      })}
    </dl>
  );
}

// Similar exercises: tap one for start and finish photos, written steps and, where there is one, a video.
function AlternativesPanel({ ex }) {
  const { useState } = React;
  const [open, setOpen] = useState(null);
  const hide = (e) => { e.target.style.visibility = 'hidden'; };
  return (
    <ul className="e-alts">
      {ex.alts.map((key) => {
        const alt = GYM_DATA.library[key], isOpen = open === key;
        return (
          <li key={key}>
            <button aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : key)}>
              <img src={`/exercises/${key}-1.webp`} alt="" loading="lazy" width="72" height="54" onError={hide} />
              <span><strong>{alt.name}</strong><small>{alt.link ? 'Foto, istruzioni e video' : 'Foto e istruzioni'}</small></span>
              <Icon size={18}><polyline points={isOpen ? '6 15 12 9 18 15' : '6 9 12 15 18 9'} /></Icon>
            </button>
            {isOpen && <HowTo id={key} />}
          </li>
        );
      })}
    </ul>
  );
}

function WorkoutScreen({ onNav }) {
  const { useState, useEffect, useRef } = React;
  const planned = Train.typeOn(new Date());
  const [type, setType] = useState(() => Train.types.includes(planned) ? planned : 'A');
  const readLogs = () => {
    const all = {};
    Train.types.forEach((t) => Train.exercises(t).forEach((ex) => { all[`${t}_${ex.id}`] = readJSON(Train.logKey(t, ex.id), []); }));
    return all;
  };
  const [logs, setLogs] = useState(readLogs);
  const [picked, setPicked] = useState(null);     // exercise chosen by hand, else the first unfinished one
  const [setIdx, setSetIdx] = useState(null);     // set chosen by hand, else the first unlogged one
  const [panel, setPanel] = useState(null);       // 'video' | 'history' | 'alternatives'
  const [justDone, setJustDone] = useState(null); // last finished exercise, for undo
  const [typing, setTyping] = useState(null);     // text in the weight field while it has focus
  const [burst, setBurst] = useState(0);          // counts logged sets, to replay the flash of light
  const topRef = useRef(null);
  useEffect(shine, [logs]);

  const workout = GYM_DATA.workouts[type];
  const sessions = Train.lastSessions(type);
  const logOf = (ex) => logs[`${type}_${ex.id}`] || [];
  const items = Train.exercises(type).map((ex) => ({ ...ex, weight: Train.lastWeight(ex, sessions), done: Train.doneCount(logOf(ex), ex) }));
  const totalSets = items.reduce((s, i) => s + i.sets, 0), doneSets = items.reduce((s, i) => s + i.done, 0);
  const firstOpen = items.find((i) => i.done < i.sets);
  const ex = items.find((i) => i.id === picked) || firstOpen || null;

  const pick = (id, scroll) => {
    setPicked(id); setSetIdx(null); setPanel(null); setJustDone(null);
    if (scroll) topRef.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const write = (exId, log) => {
    setLogs((prev) => ({ ...prev, [`${type}_${exId}`]: log }));
    localStorage.setItem(Train.logKey(type, exId), JSON.stringify(log));
  };

  // ── Current set ──
  const log = ex ? logOf(ex) : [];
  const nextIdx = ex ? Array.from({ length: ex.sets }).findIndex((_, i) => !Train.isDone(log[i])) : -1;
  const idx = setIdx ?? (nextIdx < 0 ? 0 : nextIdx);
  const editing = ex ? Train.isDone(log[idx]) : false;
  // Typed weight, else the set before it today, else the same set last time, else the history.
  const weightFor = (i) => {
    if (!ex) return '';
    for (let j = i; j >= 0; j--) if (Train.weightOf(log[j])) return Train.weightOf(log[j]);
    const last = sessions[ex.id]?.weights;
    return (last && (last[i] || last[last.length - 1])) || (ex.weight ? String(ex.weight) : '');
  };
  const weight = weightFor(idx);
  const digits = String(typing ?? weight);
  const setWeight = (value) => {
    const next = [...log], entry = next[idx];
    next[idx] = { ...(typeof entry === 'object' && entry ? entry : { done: false }), weight: value };
    write(ex.id, next);
  };
  const step = (dir) => {
    const now = parseFloat(weight) || 0;
    const by = ex.unit === 'sec' ? 5 : ex.unit === 'rip' ? 1 : (dir > 0 ? now >= 10 : now > 10) ? 2.5 : 0.5;
    setWeight(String(Math.max(0, Math.round((now + dir * by) * 10) / 10)));
  };
  const logSet = () => {
    const next = [...log];
    next[idx] = { weight: String(weight), done: true };
    write(ex.id, next);
    setSetIdx(null); setBurst((n) => n + 1);
    const finished = Array.from({ length: ex.sets }).every((_, i) => Train.isDone(next[i]));
    // Rest before the next set, unless this was the last one of the workout
    if (finished && items.every((i) => i.id === ex.id || i.done >= i.sets)) Rest.stop(); else Rest.start(ex);
    if (!finished) { setPicked(ex.id); setJustDone(null); return; }
    // Move on to the next unfinished exercise after this one, wrapping round to any that were skipped.
    const at = items.findIndex((i) => i.id === ex.id);
    const after = [...items.slice(at + 1), ...items.slice(0, at)].find((i) => i.done < i.sets);
    setPicked(after ? after.id : null); setPanel(null);
    setJustDone({ id: ex.id, name: ex.name, idx });
  };
  const clearSet = (exId, i) => {
    const next = [...(logs[`${type}_${exId}`] || [])];
    next[i] = { ...next[i], done: false };
    write(exId, next); setPicked(exId); setSetIdx(null); setJustDone(null); Rest.stop();
  };

  const tools = ex ? [
    getYouTubeId(ex.link) ? ['video', 'Video'] : ex.how && ['how', 'Foto'],
    ['history', 'Storico'],
    ex.alts?.length > 0 && ['alternatives', 'Simili'],
  ].filter(Boolean) : [];

  return (
    <main className="e-screen">
      <h1 className="e-sr">Workout</h1>
      <Segments className="is-workout" label="Workout" value={type}
        options={Train.types.map((t) => [t, <><strong>{t}</strong><span>{planned === t ? 'Oggi' : Train.short(t)}</span></>])}
        onChange={(t) => { setType(t); setPicked(null); setSetIdx(null); setPanel(null); setJustDone(null); }} />

      <div className="e-row e-progress" ref={topRef}>
        <p className="e-muted">{workout.optional ? 'Extra facoltativo' : workout.focus}</p>
        <p className="e-count"><strong>{doneSets}</strong> di {totalSets} serie</p>
      </div>
      <EnergyLine key={type} items={items} currentId={ex?.id} onPick={(id) => pick(id)} />

      <p className="e-status" role="status">
        {justDone && <><CheckIcon size={16} /><span>Fatto: {justDone.name}</span><button onClick={() => clearSet(justDone.id, justDone.idx)}>Annulla ultima serie</button></>}
      </p>

      {ex ? (
        <section className="e-focus" aria-label={ex.name}>
          {burst > 0 && <i key={burst} className="e-flash" aria-hidden="true" />}
          <h2>{ex.name}</h2>
          <p className="e-muted">{ex.sets} serie{ex.reps === 'MAX' ? ', tieni più che puoi' : ex.reps === 'Max' ? ' a cedimento' : ex.reps === 'Max-1' ? ', fermati una prima del massimo' : ` da ${ex.reps}`}{ex.weight ? `, ultima volta ${Train.num(ex.weight)} ${ex.unit}` : ''}</p>

          <div className="e-weight">
            <button onClick={() => step(-1)} aria-label={Train.word(ex, 'Meno peso', 'Meno tempo', 'Meno ripetizioni')}><Icon size={26} stroke={2.2}><path d="M6 12h12" /></Icon></button>
            <label>
              <input style={{ width: `${Math.min(4.4, Math.max(1, digits.replace(".", "").length) + (digits.includes(".") ? 0.5 : 0)) + 0.15}ch` }} type="number" inputMode="decimal" step="0.5" min="0" value={typing ?? weight} placeholder="0" aria-label={`Serie ${idx + 1} in ${ex.unit}`}
                onFocus={(e) => e.target.select()} onBlur={() => setTyping(null)}
                onChange={(e) => { setTyping(e.target.value); if (e.target.value !== '') setWeight(e.target.value); }} />
              <span>{ex.unit}</span>
            </label>
            <button onClick={() => step(1)} aria-label={Train.word(ex, 'Più peso', 'Più tempo', 'Più ripetizioni')}><Icon size={26} stroke={2.2}><path d="M6 12h12M12 6v12" /></Icon></button>
          </div>

          <div className="e-sets" role="group" aria-label="Serie">
            {Array.from({ length: ex.sets }).map((_, i) => {
              const done = Train.isDone(log[i]);
              return (
                <button key={i} className={(done ? 'is-done ' : '') + (i === idx ? 'is-current' : '')} aria-pressed={i === idx}
                  aria-label={`Serie ${i + 1}, ${done ? `registrata ${Train.weightOf(log[i]) || 'senza peso'}` : 'da fare'}`} onClick={() => setSetIdx(i)}>
                  <span>Serie {i + 1}</span>
                  {done ? <strong><CheckIcon size={13} />{Train.num(Train.weightOf(log[i]))}</strong> : <strong>{i === idx ? 'Ora' : ''}</strong>}
                </button>
              );
            })}
          </div>

          {editing ?
            <button className="e-btn is-big is-quiet" onClick={() => clearSet(ex.id, idx)}>Cancella serie {idx + 1}</button> :
            <LogButton text={`Registra serie ${idx + 1}`} onClick={logSet} />}
          <RestRow ex={ex} />

          {ex.note && <p className="e-tip">{ex.note}</p>}
          <div className="e-tools">
            {tools.map(([id, label]) => <button key={id} aria-expanded={panel === id} onClick={() => setPanel(panel === id ? null : id)}>{label}</button>)}
          </div>
          {panel === 'video' && <div className="e-panel"><YouTubeEmbed key={ex.id} url={ex.link} /></div>}
          {panel === 'how' && <div className="e-panel"><HowTo key={ex.id} id={ex.how} /></div>}
          {panel === 'history' && <HistoryPanel key={ex.id} ex={ex} onChange={() => setLogs(readLogs())} />}
          {panel === 'alternatives' && <div className="e-panel"><AlternativesPanel key={ex.id} ex={ex} /></div>}
        </section>
      ) : (
        <section className={'e-focus' + (totalSets ? ' is-finished' : '')}>
          {totalSets > 0 && <EnergyRing className="is-large" value={1} on />}
          <h2>{totalSets ? `${workout.name} completato` : 'Nessun esercizio qui'}</h2>
          <p className="e-muted">{totalSets ? `Hai registrato tutte le ${totalSets} serie. Tocca un esercizio qui sotto per cambiarne una.` : 'Riattiva gli esercizi, o aggiungine di tuoi, nel Profilo.'}</p>
          <button className="e-btn is-big" onClick={() => onNav(totalSets ? 'home' : 'profile')}>{totalSets ? 'Torna alla Home' : 'Apri il Profilo'}</button>
        </section>
      )}

      <ol className="e-list">
        {items.map((it) => (
          <li key={it.id}>
            <button className={(it.id === ex?.id ? 'is-current ' : '') + (it.done >= it.sets ? 'is-done' : '')} aria-current={it.id === ex?.id || undefined} onClick={() => pick(it.id, true)}>
              <span className="e-list-name"><strong>{it.name}</strong><small>{it.sets} × {Train.reps(it)}{it.weight ? `, ${Train.num(it.weight)} ${it.unit}` : ''}</small></span>
              <span className="e-ticks" aria-label={`${it.done} di ${it.sets} serie`}>{Array.from({ length: it.sets }).map((_, i) => <i key={i} className={i < it.done ? 'is-done' : ''} />)}</span>
            </button>
          </li>
        ))}
      </ol>

      {GYM_DATA.plan.notes.length > 0 && <PlanNotes key={GYM_DATA.plan.id} notes={GYM_DATA.plan.notes} />}
      <button className="e-plan-link" onClick={() => onNav('profile:workout')}><span>Scheda</span><strong>{GYM_DATA.plan.name}</strong><em>Cambia</em></button>
    </main>
  );
}

window.WorkoutScreen = WorkoutScreen;
