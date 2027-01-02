// The shell: tabs, the entry question and the hand-over from the loading screen
// Training or rest: what the calendar says for today, else what you last chose on the Meals page
const dayTypeNow = () => { const t = Train.typeOn(new Date()); return t === 'rest' ? 'rest' : t ? 'training' : localStorage.getItem('gym_daytype_' + new Date().toDateString()) || 'training'; };

function App() {
  const { useState, useEffect } = React;
  const [tab, setTab] = useState(() => { const t = localStorage.getItem('gym_tab') || 'home'; return t === 'fridge' ? 'nutrition' : t; });
  const [showProfile, setShowProfile] = useState(false);
  const [welcome, setWelcome] = useState(welcomeDue); // the question before the app opens
  const [awake, setAwake] = useState(false);         // true once the loading logo has finished

  const [dayType, setDayType] = useState(dayTypeNow);
  // An app left open overnight moves on to the new day as soon as you look at it again
  const [day, setDay] = useState(() => new Date().toDateString());
  useEffect(() => {
    const look = () => { const now = new Date().toDateString(); if (document.visibilityState === 'visible' && now !== day) { setDay(now); setDayType(dayTypeNow()); } };
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [day]);

  useEffect(shine); // keep the light behind the pages in step with today's sets
  // Lift the splash once the app is on screen and the animation has finished
  useEffect(() => {
    const splash = document.getElementById('splash');
    if (!splash) { setAwake(true); return; }
    // The ring gets time to light up, and the letters are ready before anything is shown.
    const ready = Math.max(0, (welcomeDue() ? 200 : 560) - (performance.now() - (window.__splashAt || 0)));
    const font = document.fonts?.load ? Promise.race([document.fonts.load('700 26px Archivo'), new Promise((r) => setTimeout(r, 800))]) : null;
    Promise.all([font, new Promise((r) => setTimeout(r, ready))]).catch(() => {}).then(() => {
      splash.classList.add('is-done'); setAwake(true);
      setTimeout(() => splash.remove(), 360);
    });
  }, []);
  const handleNav = (t) => {
    if (t.startsWith('profile')) { setShowProfile(t.split(':')[1] || 'profile'); window.scrollTo(0, 0); return; }
    setTab(t);
    window.scrollTo(0, 0);
    localStorage.setItem('gym_tab', t);
  };

  // The back button of the Android app: true when there was something to go back from
  useEffect(() => { window.elevateBack = () => { if (showProfile) { setShowProfile(false); return true; } if (tab !== 'home') { handleNav('home'); return true; } return false; }; });

  const handleDayType = (t) => {
    setDayType(t);
    localStorage.setItem('gym_daytype_' + new Date().toDateString(), t);
  };

  useEffect(() => { if (!showProfile) setDayType(dayTypeNow()); }, [showProfile]);

  if (showProfile) {
    return (
      <div className="slide-up" style={{ minHeight:'100vh', overflowY:'auto' }}>
        <ProfileScreen initialTab={showProfile} onBack={() => setShowProfile(false)} />
      </div>
    );
  }

  const screenMap = {
    home:      <HomeScreen      dayType={dayType} onDayTypeChange={handleDayType} onNav={handleNav} />,
    workout:   <WorkoutScreen onNav={handleNav} />,
    calendar:  <CalendarScreen onChange={() => setDayType(dayTypeNow())} />,
    nutrition: <NutritionScreen dayType={dayType} onDayTypeChange={handleDayType} onNav={handleNav} />,
  };

  return (
    <>
    {welcome && <Welcome live={awake} onOpen={() => setWelcome(false)} />}
    <div style={{ minHeight:'100vh' }} inert={welcome ? '' : undefined}>
      <div key={`${tab} ${day}`} className="screen-enter" style={{ minHeight:'calc(100vh - 60px)', overflowY:'auto' }}>
        {screenMap[tab] || screenMap.home}
      </div>
      <RestPill onOpen={() => tab === 'workout' ? window.scrollTo({ top: 0, behavior: 'smooth' }) : handleNav('workout')} />
      <BottomNav active={tab} onNav={handleNav} />
    </div>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
