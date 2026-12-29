// Calendar Screen

function CalendarScreen() {
  const { useState } = React;
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState(null);

  const calKey = `gym_cal_${viewYear}_${viewMonth}`;
  const [, refresh] = useState(0);
  const calData = readJSON(calKey, {}); // read per month, so other months show and save their own days

  const saveDay = (day, type) => {
    const next = { ...calData, [day]: type };
    localStorage.setItem(calKey, JSON.stringify(next));
    refresh(n => n + 1);
    setSelected(null);
  };

  const monthNames = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
  const dayNames = ['L','M','M','G','V','S','D'];

  const firstDay = new Date(viewYear, viewMonth, 1);
  let startOffset = firstDay.getDay() - 1;
  if (startOffset < 0) startOffset = 6;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const prevMonth = () => { setSelected(null); if (viewMonth===0){setViewMonth(11);setViewYear(y=>y-1);}else setViewMonth(m=>m-1); };
  const nextMonth = () => { setSelected(null); if (viewMonth===11){setViewMonth(0);setViewYear(y=>y+1);}else setViewMonth(m=>m+1); };

  const counts = {A:0,B:0,C:0,rest:0};
  Object.values(calData).forEach(v=>{if(counts[v]!==undefined)counts[v]++;});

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
          const day = i+1, type = calData[day], lit = litOn(day);
          const isToday = day===today.getDate()&&viewMonth===today.getMonth()&&viewYear===today.getFullYear();
          return (
            <button key={day} onClick={()=>setSelected(selected===day?null:day)} aria-expanded={selected===day} aria-current={isToday?'date':undefined}
              className={(isToday?'is-today ':'') + (type?'is-set ':'') + (type==='rest'?'is-rest ':'') + (lit?'is-lit':'')}>
              {(lit>0||Train.types.includes(type))&&<PowerMark lit={lit}/>}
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
          <div>
            {[...Train.types.map(t => [t, t, Train.short(t)]), ['rest', 'Riposo', 'Recupero']].map(([key, label, sub])=>(
              <button key={key} aria-pressed={calData[selected]===key} onClick={()=>saveDay(selected,key)}><strong>{label}</strong> <small>{sub}</small></button>
            ))}
          </div>
          {calData[selected]&&<button className="e-remove" onClick={()=>saveDay(selected,undefined)}>Togli da questo giorno</button>}
        </section>
      )}

      <section className="e-section">
        <h2 className="e-h2">Riepilogo del mese</h2>
        <dl className="e-stats is-four">
          {[['A','Workout A'],['B','Workout B'],['C','Workout C'],['rest','Riposo']].map(([k,label])=><div key={k}><dd>{counts[k]}</dd><dt>{label}</dt></div>)}
        </dl>
      </section>
    </main>
  );
}

window.CalendarScreen = CalendarScreen;
