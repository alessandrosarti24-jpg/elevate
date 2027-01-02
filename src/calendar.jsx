// Calendar Screen

// Your usual week: a workout or rest for each weekday, repeated by itself from today on
function FixedWeek({ onChange }) {
  const { useState } = React;
  const [open, setOpen] = useState(null);
  const order = [1, 2, 3, 4, 5, 6, 0], letters = ['D', 'L', 'M', 'M', 'G', 'V', 'S'], names = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
  const all = Train.week()?.days || {}, kept = (t) => t === 'rest' || Train.types.includes(t) ? t : undefined;
  const days = Object.fromEntries(Object.entries(all).filter(([, t]) => kept(t))), empty = order.filter((d) => !days[d]), on = empty.length < 7;
  const save = (next, changed) => { Train.setWeek(next, changed); setOpen(null); onChange(); };
  const set = (d, type) => { const next = { ...days }; if (type) next[d] = type; else delete next[d]; save(next, [d]); };
  return (
    <section className="e-section" aria-label="Settimana fissa">
      <h2 className="e-h2">Settimana fissa</h2>
      <p className="e-note">{on ? 'Si ripete ogni settimana, da oggi in poi. Per cambiare un solo giorno, toccalo nel calendario qui sopra.' : 'Scegli allenamento o riposo per ogni giorno: il calendario si riempie da solo, tutte le settimane.'}</p>
      <div className="e-week-days is-fixed">
        {order.map((d) => (
          <button key={d} aria-expanded={open === d} aria-label={`${names[d]}, ${days[d] === 'rest' ? 'riposo' : days[d] ? `workout ${days[d]}` : 'niente'}`} onClick={() => setOpen(open === d ? null : d)}>
            <span>{letters[d]}</span>
            <strong>{days[d] === 'rest' ? <Icon size={19}><path d="M19 14.5A7.5 7.5 0 019.5 5a7.5 7.5 0 109.5 9.5z" /></Icon> : days[d] ? <><PowerMark />{days[d]}</> : '+'}</strong>
            <em>{days[d] === 'rest' ? 'Riposo' : days[d] ? Train.short(days[d]) : ''}</em>
          </button>
        ))}
      </div>
      {open !== null && (
        <div className="e-pick">
          <p>Ogni {names[open].toLowerCase()}</p>
          <div style={{ gridTemplateColumns: `repeat(${Train.types.length + 2}, 1fr)` }}>
            {[...Train.types.map((t) => [t, t]), ['rest', 'Riposo'], [undefined, 'Niente']].map(([type, label]) => <button key={label} aria-pressed={days[open] === type} onClick={() => set(open, type)}>{label}</button>)}
          </div>
        </div>
      )}
      {on && <div className="e-actions">
        <button onClick={() => save({}, [])}>Togli tutto</button>
        {empty.length > 0 && <button onClick={() => save({ ...days, ...Object.fromEntries(empty.map((d) => [d, 'rest'])) }, empty)}>Riposo negli altri giorni</button>}
      </div>}
    </section>
  );
}

function CalendarScreen({ onChange }) {
  const { useState } = React;
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState(null);

  const [, refresh] = useState(0);
  const changed = () => { refresh(n => n + 1); onChange(); };
  // Past days show what was planned then, even if today's plan no longer has that workout
  const typeOf = (day) => { const d = new Date(viewYear, viewMonth, day, 12); return localDay(d) < localDay(today) ? Train.stored(d) : Train.typeOn(d); };
  const saveDay = (day, type) => { Train.setDay(new Date(viewYear, viewMonth, day, 12), type); setSelected(null); changed(); };

  const monthNames = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
  const dayNames = ['L','M','M','G','V','S','D'];

  const firstDay = new Date(viewYear, viewMonth, 1);
  let startOffset = firstDay.getDay() - 1;
  if (startOffset < 0) startOffset = 6;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const prevMonth = () => { setSelected(null); if (viewMonth===0){setViewMonth(11);setViewYear(y=>y-1);}else setViewMonth(m=>m-1); };
  const nextMonth = () => { setSelected(null); if (viewMonth===11){setViewMonth(0);setViewYear(y=>y+1);}else setViewMonth(m=>m+1); };

  const counts = {A:0,B:0,C:0,rest:0};
  for (let day = 1; day <= daysInMonth; day++) { const t = typeOf(day); if (t) counts[t]++; }
  const totals = [['A','Workout A'],['B','Workout B'],['C','Workout C'],['rest','Riposo']].filter(([k]) => k === 'rest' || Train.types.includes(k) || counts[k]);

  const trained = Train.trainedDays();
  const litOn = (day) => {
    const noon = new Date(viewYear, viewMonth, day, 12);
    return noon.toDateString() === today.toDateString() ? Train.today() : trained.has(Train.dayId(noon)) ? 1 : 0;
  };
  const say = { A:'A', B:'B', C:'C', rest:'Riposo' };

  return (
    <main className="e-screen">
      <h1 className="e-h1"><span>Calendario</span></h1>

      <div className="e-month">
        <button onClick={prevMonth} aria-label="Mese precedente"><Icon size={20} stroke={2}><polyline points="15 18 9 12 15 6"/></Icon></button>
        <h2 className="e-h2">{monthNames[viewMonth]} {viewYear}</h2>
        <button onClick={nextMonth} aria-label="Mese successivo"><Icon size={20} stroke={2}><polyline points="9 18 15 12 9 6"/></Icon></button>
      </div>

      <div className="e-cal">
        {dayNames.map((d,i)=><span key={'n'+i} aria-hidden="true">{d}</span>)}
        {Array.from({length:startOffset}).map((_,i)=><i key={'e'+i}/>)}
        {Array.from({length:daysInMonth}).map((_,i)=>{
          const day = i+1, type = typeOf(day), lit = litOn(day);
          const isToday = day===today.getDate()&&viewMonth===today.getMonth()&&viewYear===today.getFullYear();
          return (
            <button key={day} onClick={()=>setSelected(selected===day?null:day)} aria-expanded={selected===day} aria-current={isToday?'date':undefined}
              className={(isToday?'is-today ':'') + (type?'is-set ':'') + (type==='rest'?'is-rest ':'') + (lit?'is-lit':'')}>
              {(lit>0||(type&&type!=='rest'))&&<PowerMark lit={lit}/>}
              <strong>{day}</strong>
              {say[type]&&<em>{say[type]}</em>}
            </button>
          );
        })}
      </div>
      <p className="e-legend"><span><PowerMark/>Pianificato</span><span><PowerMark lit={1}/>Fatto</span></p>

      {selected && (
        <section className="e-pick is-day">
          <p>{selected} {monthNames[viewMonth].toLowerCase()}</p>
          <div style={{ gridTemplateColumns:`repeat(${Train.types.length+1}, 1fr)` }}>
            {[...Train.types.map(t => [t, t, Train.short(t)]), ['rest', 'Riposo', 'Recupero']].map(([key, label, sub])=>(
              <button key={key} aria-pressed={typeOf(selected)===key} onClick={()=>saveDay(selected,key)}><strong>{label}</strong> <small>{sub}</small></button>
            ))}
          </div>
          {typeOf(selected)&&<button className="e-remove" onClick={()=>saveDay(selected,undefined)}>Togli da questo giorno</button>}
        </section>
      )}

      <FixedWeek onChange={changed} />

      <section className="e-section">
        <h2 className="e-h2">Riepilogo del mese</h2>
        <dl className="e-stats is-four" style={{ gridTemplateColumns:`repeat(${totals.length}, 1fr)` }}>
          {totals.map(([k,label])=><div key={k}><dd>{counts[k]}</dd><dt>{label}</dt></div>)}
        </dl>
      </section>
    </main>
  );
}

window.CalendarScreen = CalendarScreen;
