// Meals — the chosen nutrition plan, with prepared suggestions for every option

// Saved recipes keep the English meal type they were stored with; this is what you read on screen.
const MEAL_TYPES = { 'Breakfast':'Colazione', 'Morning Snack':'Spuntino mattina', 'Lunch':'Pranzo', 'Afternoon Snack':'Spuntino pomeriggio', 'Dinner':'Cena', 'Evening Snack':'Spuntino sera' };
window.MEAL_TYPES = MEAL_TYPES;

function MealIdeas({ meal, option }) {
  const { useState } = React;
  // Your own saved recipes for this meal come first, then the prepared ones. The starting point changes daily.
  const own = readJSON('gym_custom_recipes', []).filter(r => meal.name.startsWith(MEAL_TYPES[r.mealType])).map(r => ({ name:r.name, own:true, kcal:parseInt(r.kcal) || null, items:r.ingredients ? [r.ingredients] : [], how:r.prep }));
  const ideas = option.ideas || [];
  const start = ideas.length > 3 ? (new Date().getDate() * 3) % ideas.length : 0;
  const all = [...own, ...ideas.slice(start), ...ideas.slice(0, start)];
  const [page, setPage] = useState(0);
  const pages = Math.ceil(all.length / 3);
  return (
    <div className="e-ideas">
      {all.slice(page * 3, page * 3 + 3).map((r) => (
        <article key={r.name}>
          <header><h3>{r.name}</h3>{r.kcal && <span>{r.own ? '' : 'circa '}{r.kcal} kcal</span>}</header>
          {r.own && <p className="e-it">La tua ricetta</p>}
          <ul>{r.items.map((t) => <li key={t}>{t}</li>)}</ul>
          {r.how && <p>{r.how}</p>}
        </article>
      ))}
      {pages > 1 && <button onClick={() => setPage((page + 1) % pages)}>Mostra altri, {page + 1} di {pages}</button>}
    </div>
  );
}

function NutritionScreen({ dayType, onDayTypeChange, onNav }) {
  const { useState } = React;
  const [expandedMeal, setExpandedMeal] = useState(null);
  const [selectedOption, setSelectedOption] = useState({});
  const [showIdeas, setShowIdeas] = useState(null);
  const [checkedMeals, setCheckedMeals] = useState(() => {
    const today = new Date().toDateString();
    return JSON.parse(localStorage.getItem('gym_meals_'+today)||'{}');
  });

  const today = new Date().toDateString();

  const plan = GYM_DATA.nutrition[dayType];

  const toggleMeal = (id) => {
    const next = {...checkedMeals, [id]:!checkedMeals[id]};
    setCheckedMeals(next);
    localStorage.setItem('gym_meals_'+today, JSON.stringify(next));
  };

  const totalKcal = plan.meals.reduce((sum,m)=>{
    const idx = selectedOption[m.id]||0;
    return sum+(m.options[idx]?.kcal||0);
  },0);
  const doneCount = plan.meals.filter(m=>checkedMeals[m.id]).length;

  const hour = new Date().getHours();
  const nextUp = plan.meals.find(m=>!checkedMeals[m.id] && parseInt(m.time)>=hour);

  return (
    <main className="e-screen">
      <h1 className="e-h1"><span>Pasti</span></h1>

      {/* Day type toggle, only when the plan has separate days */}
      {GYM_DATA.nutrition.split && <div className="e-gap"><Segments label="Tipo di giornata" options={[['training', 'Allenamento'], ['rest', 'Riposo']]} value={dayType} onChange={onDayTypeChange} /></div>}

      <dl className="e-stats is-four">
        <div><dd>{totalKcal}</dd><dt>kcal totali</dt></div>
        <div><dd>{doneCount}</dd><dt>pasti fatti</dt></div>
        <div><dd>{plan.meals.length-doneCount}</dd><dt>da fare</dt></div>
        <div><dd>1</dd><dt>pasto libero</dt></div>
      </dl>

      {/* The day as one thread of light: it glows between the meals you have eaten */}
      <ol className="e-day">
        {plan.meals.map((meal, i)=>{
          const open = expandedMeal===meal.id, eaten = !!checkedMeals[meal.id];
          const selOpt = selectedOption[meal.id]||0, option = meal.options[selOpt];
          return (
            <li key={meal.id} className={(eaten?'is-eaten ':'') + (eaten&&checkedMeals[plan.meals[i+1]?.id]?'is-linked ':'') + (open?'is-open ':'') + (nextUp===meal?'is-next':'')}>
              <button className="e-check" aria-pressed={eaten} aria-label={`${meal.name} fatto`} onClick={()=>toggleMeal(meal.id)}>
                <i>{eaten ? <CheckIcon size={16}/> : <PowerMark/>}</i>
              </button>
              <button className="e-meal" aria-expanded={open} onClick={()=>setExpandedMeal(open?null:meal.id)}>
                <MealIcon type={meal.icon} size={22}/>
                <span><b><strong>{meal.name}</strong> <time>{meal.time}</time></b><small>{option.kcal} kcal, {option.name}</small></span>
                <Icon size={18}><polyline points={open ? '6 15 12 9 18 15' : '6 9 12 15 18 9'}/></Icon>
              </button>

              {open&&(
                <div className="e-meal-body">
                  {meal.options.length>1&&(
                    <div className="e-options" role="group" aria-label="Scegli un'opzione">
                      {meal.options.map((opt,oi)=><button key={oi} aria-pressed={selOpt===oi} onClick={()=>setSelectedOption(p=>({...p,[meal.id]:oi}))}>{opt.name}</button>)}
                    </div>
                  )}
                  <h3>Cosa mangiare</h3>
                  <ul>{option.items.map((item,ii)=><li key={ii}>{item}</li>)}</ul>
                  <div className="e-row">
                    <p className="e-count"><strong>{option.kcal} kcal</strong>, stima</p>
                    {(option.ideas||[]).length > 0 && <button className="e-chip" aria-expanded={showIdeas===meal.id} onClick={()=>setShowIdeas(showIdeas===meal.id ? null : meal.id)}>
                      {showIdeas===meal.id ? 'Nascondi' : 'Suggerimenti'}
                    </button>}
                  </div>
                  {showIdeas===meal.id && <MealIdeas key={option.name} meal={meal} option={option} />}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <section className="e-section">
        <h2 className="e-h2">Note sulla dieta</h2>
        <p className="e-note">{GYM_DATA.nutrition.notes}</p>
      </section>
      <button className="e-plan-link" onClick={() => onNav('profile:meals')}><span>Piano</span><strong>{GYM_DATA.nutrition.name}</strong><em>Cambia</em></button>
    </main>
  );
}

window.NutritionScreen = NutritionScreen;
