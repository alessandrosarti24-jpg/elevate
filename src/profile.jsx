// Profile & Settings — your details, gym plan and meal plan

// One choice from a list of plans, saved on this device.
function PlanPicker({ title, storageKey, plans, current, onPick }) {
  return (
    <fieldset className="e-plans">
      <legend>{title}</legend>
      {Object.values(plans).map((p) => (
        <label key={p.id} className={p.id === current ? 'is-on' : ''}>
          <input type="radio" name={storageKey} checked={p.id === current} onChange={() => { localStorage.setItem(storageKey, p.id); onPick(p.id); }} />
          <span><strong>{p.name}</strong><small>{p.about}</small></span>
        </label>
      ))}
    </fieldset>
  );
}

// Kept outside the screen: defined inside it, the field was rebuilt on every keystroke and lost focus.
const InputRow = ({ label, value, onChange, type='text', placeholder='' }) => (
  <div className="e-field">
    <label className="e-label">{label}</label>
    <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} className="e-input" />
  </div>
);

function ProfileScreen({ onBack, initialTab }) {
  const { useState, useRef } = React;
  const [subTab, setSubTab] = useState(initialTab || 'profile');
  const [planId, setPlanId] = useState(GYM_DATA.plan.id);
  const [mealPlanId, setMealPlanId] = useState(GYM_DATA.mealPlan.id);

  // ── PROFILE ─────────────────────────────────────────────────────────────────
  const [profile, setProfile] = useState(() =>
    JSON.parse(localStorage.getItem('gym_profile') || '{"name":"Alessandro Sarti","age":"","height":"","startWeight":"","goalWeight":"","goalType":"muscle","units":"kg"}')
  );
  const [, setWeighed] = useState(0); // redraws your details after a weigh-in
  const saveProfile = (updates) => {
    const next = { ...profile, ...updates };
    setProfile(next);
    localStorage.setItem('gym_profile', JSON.stringify(next));
  };

  // ── EXERCISE EDITOR ─────────────────────────────────────────────────────────
  const [editingWorkout, setEditingWorkout] = useState('A');
  const [disabledEx, setDisabledEx] = useState(() => JSON.parse(localStorage.getItem('gym_disabled_ex')||'[]'));
  const loadCustom = () => Object.fromEntries(Train.types.map((t) => [t, readJSON(Train.customKey(t), [])]));
  const [customEx, setCustomEx] = useState(loadCustom);
  const [newEx, setNewEx] = useState({ name:'', sets:'3', reps:'10', unit:'kg', link:'' });
  const [addingEx, setAddingEx] = useState(false);

  const toggleEx = (id) => {
    const next = disabledEx.includes(id) ? disabledEx.filter(x=>x!==id) : [...disabledEx, id];
    setDisabledEx(next);
    localStorage.setItem('gym_disabled_ex', JSON.stringify(next));
  };
  const addCustomEx = () => {
    if (!newEx.name.trim()) return;
    const ex = { ...newEx, id:`custom_${Date.now()}`, sets:parseInt(newEx.sets)||3, history:[], muscle:'custom' };
    const next = { ...customEx, [editingWorkout]: [...(customEx[editingWorkout]||[]), ex] };
    setCustomEx(next);
    localStorage.setItem(Train.customKey(editingWorkout), JSON.stringify(next[editingWorkout]));
    setNewEx({ name:'', sets:'3', reps:'10', unit:'kg', link:'' });
    setAddingEx(false);
  };
  const removeCustomEx = (type, id) => {
    const next = { ...customEx, [type]: customEx[type].filter(e=>e.id!==id) };
    setCustomEx(next);
    localStorage.setItem(Train.customKey(type), JSON.stringify(next[type]));
  };

  // ── RECIPES ────────────────────────────────────────────────
  const [recipes, setRecipes] = useState(() => JSON.parse(localStorage.getItem('gym_custom_recipes')||'[]'));
  const [newRecipe, setNewRecipe] = useState({ name:'', mealType:'Lunch', ingredients:'', prep:'', kcal:'' });
  const [addingRecipe, setAddingRecipe] = useState(false);
  const saveRecipe = () => {
    if (!newRecipe.name.trim()) return;
    const next = [...recipes, { ...newRecipe, id: Date.now() }];
    setRecipes(next);
    localStorage.setItem('gym_custom_recipes', JSON.stringify(next));
    setNewRecipe({ name:'', mealType:'Lunch', ingredients:'', prep:'', kcal:'' });
    setAddingRecipe(false);
  };
  const deleteRecipe = (id) => {
    const next = recipes.filter(r=>r.id!==id);
    setRecipes(next);
    localStorage.setItem('gym_custom_recipes', JSON.stringify(next));
  };

  const initials = (profile.name||'AS').split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
  const kg = Scale.now(profile); // from the scale, else the starting weight
  const bmi = profile.height && kg
    ? (kg/((parseFloat(profile.height)/100)**2)).toFixed(1) : null;

  return (
    <main className="e-screen is-profile">
      <button className="e-back" onClick={onBack}><Icon size={20} stroke={2}><polyline points="15 18 9 12 15 6"/></Icon>Indietro</button>
      <h1 className="e-h1"><span>Profilo e settings</span></h1>

      <div className="e-who">
        <span><PowerMark lit={1}/>{initials}</span>
        <div>
          <strong>{profile.name||'Il tuo nome'}</strong>
          <p className="e-muted">{[profile.height&&`${profile.height} cm`, kg&&`${Train.num(kg)} kg`, bmi&&`BMI ${Train.num(bmi)}`].filter(Boolean).join(', ') || 'Aggiungi altezza e peso qui sotto'}</p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="e-gap"><Segments label="Settings" options={[['profile', 'Profilo'], ['scale', 'Bilancia'], ['workout', 'Workout'], ['meals', 'Pasti']]} value={subTab} onChange={setSubTab} /></div>

      <div>

        {/* ── PROFILE TAB ── */}
        {subTab==='profile' && (
          <div>
            <InputRow label="Nome completo" value={profile.name||''} onChange={v=>saveProfile({name:v})} placeholder="Alessandro Sarti"/>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:4 }}>
              {[{label:'Età',key:'age',ph:'25'},{label:'Altezza (cm)',key:'height',ph:'175'},{label:'Peso iniziale (kg)',key:'startWeight',ph:'80'},{label:'Peso obiettivo (kg)',key:'goalWeight',ph:'75'}].map(f=>(
                <div key={f.key}>
                  <label className="e-label">{f.label}</label>
                  <input type="number" step="0.1" value={profile[f.key]||''} onChange={e=>saveProfile({[f.key]:e.target.value})} placeholder={f.ph} className="e-input"/>
                </div>
              ))}
            </div>

            {(profile.height&&kg) && (
              <dl className="e-stats e-gap">
                <div><dd>{Train.num(bmi)}</dd><dt>BMI</dt></div>
                <div><dd>{profile.goalWeight ? Train.num(Math.abs(kg-parseFloat(profile.goalWeight)).toFixed(1)) : '–'}</dd><dt>kg all'obiettivo</dt></div>
                <div><dd>{profile.height}</dd><dt>cm di altezza</dt></div>
              </dl>
            )}

            <div className="e-gap">
              <p className="e-label">Obiettivo</p>
              <Segments label="Obiettivo" options={[['muscle','Massa'],['fat','Dimagrimento'],['maint','Mantenimento']]} value={profile.goalType} onChange={v=>saveProfile({goalType:v})} />
            </div>

            <p className="e-note">Le modifiche si salvano da sole, solo su questo dispositivo.</p>
            <ReminderPanel />
            <BackupPanel />
          </div>
        )}

        {subTab==='scale' && <ScalePanel profile={profile} onChange={() => setWeighed((n) => n + 1)} />}

        {/* ── WORKOUT TAB ── */}
        {subTab==='workout' && (
          <div>
            <PlanPicker title="Scheda di allenamento" storageKey="gym_plan" plans={GYM_DATA.plans} current={planId} onPick={(id) => { setPlanId(id); setCustomEx(loadCustom()); setAddingEx(false); setEditingWorkout('A'); }} />
            <h2 className="e-h2">Esercizi</h2>
            <div className="e-gap is-tight"><Segments className="is-workout" label="Workout da modificare" value={editingWorkout} onChange={setEditingWorkout} options={Train.types.map((t) => [t, <><strong>{t}</strong><span>{Train.short(t)}</span></>])} /></div>

            <p className="e-note">Attiva o disattiva gli esercizi, o aggiungine di tuoi qui sotto.</p>
            <ul className="e-switches">
              {GYM_DATA.workouts[editingWorkout].exercises.map(ex=>{
                const on = !disabledEx.includes(ex.id);
                return (
                  <li key={ex.id} className={on?'':'is-off'}>
                    <span><strong>{ex.name}</strong><small>{ex.sets} × {Train.reps(ex)}, {ex.muscle}</small></span>
                    <button className="e-switch" role="switch" aria-checked={on} aria-label={ex.name} onClick={()=>toggleEx(ex.id)}/>
                  </li>
                );
              })}
              {(customEx[editingWorkout]||[]).map(ex=>(
                <li key={ex.id}>
                  <span><strong>{ex.name}</strong><small>{ex.sets} × {ex.reps} {ex.unit}, aggiunto da te</small></span>
                  <button className="e-x" onClick={()=>removeCustomEx(editingWorkout,ex.id)} aria-label={`Togli ${ex.name}`}><Icon size={18} stroke={2}><path d="M7 7l10 10M17 7L7 17"/></Icon></button>
                </li>
              ))}
            </ul>

            {addingEx ? (
              <div className="e-form">
                <h3>Nuovo esercizio per il workout {editingWorkout}</h3>
                <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                  <div>
                    <label className="e-label">Nome dell'esercizio *</label>
                    <input value={newEx.name} onChange={e=>setNewEx(p=>({...p,name:e.target.value}))} placeholder="es. Panca piana bilanciere" className="e-input"/>
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8 }}>
                    {[{label:'Serie',key:'sets',ph:'3'},{label:'Reps',key:'reps',ph:'10'},{label:'Unità',key:'unit',ph:'kg'}].map(f=>(
                      <div key={f.key}>
                        <label className="e-label">{f.label}</label>
                        <input value={newEx[f.key]} onChange={e=>setNewEx(p=>({...p,[f.key]:e.target.value}))} placeholder={f.ph} className="e-input"/>
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="e-label">Link YouTube (facoltativo)</label>
                    <input value={newEx.link} onChange={e=>setNewEx(p=>({...p,link:e.target.value}))} placeholder="https://youtu.be/..." className="e-input"/>
                  </div>
                </div>
                <div className="e-actions">
                  <button onClick={()=>setAddingEx(false)}>Annulla</button>
                  <button className="is-main" onClick={addCustomEx}>Aggiungi</button>
                </div>
              </div>
            ) : (
              <button className="e-add" onClick={()=>setAddingEx(true)}>Aggiungi un esercizio</button>
            )}
          </div>
        )}

        {/* ── MEALS TAB ── */}
        {subTab==='meals' && (
          <div>
            <PlanPicker title="Piano alimentare" storageKey="gym_meal_plan" plans={GYM_DATA.mealPlans} current={mealPlanId} onPick={setMealPlanId} />

            <div className="e-row">
              <h2 className="e-h2">Ricette salvate</h2>
              <p className="e-count"><strong>{recipes.length}</strong> {recipes.length === 1 ? 'salvata' : 'salvate'}</p>
            </div>
            <p className="e-note">Le tue ricette compaiono per prime nei Suggerimenti del pasto che scegli.</p>
            {!addingRecipe && <button className="e-add" onClick={()=>setAddingRecipe(true)}>Aggiungi una ricetta</button>}

            {addingRecipe && (
              <div className="e-form">
                <h3>Nuova ricetta</h3>
                {[{label:'Nome della ricetta *',key:'name',ph:'es. Pollo e riso integrale'},{label:'Ingredienti (con le quantità)',key:'ingredients',ph:'Petto di pollo 160 g, riso integrale 100 g…'},{label:'Preparazione',key:'prep',ph:'1. Cuoci il riso… 2. Griglia il pollo…'}].map(f=>(
                  <div key={f.key} className="e-field">
                    <label className="e-label">{f.label}</label>
                    <textarea value={newRecipe[f.key]} onChange={e=>setNewRecipe(p=>({...p,[f.key]:e.target.value}))} placeholder={f.ph} rows={2} className="e-input"/>
                  </div>
                ))}
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:14 }}>
                  <div>
                    <label className="e-label">Pasto</label>
                    <select value={newRecipe.mealType} onChange={e=>setNewRecipe(p=>({...p,mealType:e.target.value}))} className="e-input">
                      {Object.entries(MEAL_TYPES).map(([m, text])=><option key={m} value={m}>{text}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="e-label">Kcal, stima</label>
                    <input type="number" value={newRecipe.kcal} onChange={e=>setNewRecipe(p=>({...p,kcal:e.target.value}))} placeholder="500" className="e-input"/>
                  </div>
                </div>
                <div className="e-actions">
                  <button onClick={()=>setAddingRecipe(false)}>Annulla</button>
                  <button className="is-main" onClick={saveRecipe}>Salva ricetta</button>
                </div>
              </div>
            )}

            <ul className="e-recipes">
              {recipes.map(r=>(
                <li key={r.id}>
                  <div className="e-row is-top">
                    <div><strong>{r.name}</strong><small>{MEAL_TYPES[r.mealType] || r.mealType}{r.kcal ? `, ${r.kcal} kcal` : ''}</small></div>
                    <button className="e-x" onClick={()=>deleteRecipe(r.id)} aria-label={`Elimina ${r.name}`}><Icon size={18} stroke={2}><path d="M7 7l10 10M17 7L7 17"/></Icon></button>
                  </div>
                  {r.ingredients&&<p>{r.ingredients}</p>}
                  {r.prep&&<p className="e-muted">{r.prep}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}

window.ProfileScreen = ProfileScreen;
