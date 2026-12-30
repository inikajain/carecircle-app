import { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowRight, Bell, CalendarDays, Check, CheckCircle2,
  ChevronDown, CircleHelp, Clock3, Heart, Home, LogOut, Menu, MessageCircle,
  Plus, ShieldCheck, Sparkles, Stethoscope, Users, X, Pill, Droplet, Send,
  Settings, UserRound, FileText, Video, Phone, ClipboardList, TrendingUp
} from 'lucide-react';
import { isSupabaseConfigured, supabase, type CareProfile } from './lib/supabase';
import { askCareCircleAI, type ChatMessage } from './lib/ai';

type Tab = 'Overview' | 'Medicines' | 'Health' | 'Diary' | 'Visits' | 'Care AI' | 'Care plan';
type Toast = { title: string; message?: string } | null;

const nav: { label: Tab; icon: typeof Home }[] = [
  { label: 'Overview', icon: Home }, { label: 'Medicines', icon: Pill },
  { label: 'Health', icon: Activity }, { label: 'Diary', icon: FileText },
  { label: 'Visits', icon: CalendarDays }, { label: 'Care AI', icon: Sparkles },
  { label: 'Care plan', icon: ClipboardList }
];

const demoDoses = [
  { name: 'Vitamin D3', detail: 'After breakfast · 1 tablet', time: '9:00 AM', done: true },
  { name: 'Blood pressure medicine', detail: 'With water · 1 tablet', time: '1:00 PM', done: false },
  { name: 'Calcium supplement', detail: 'After lunch · 1 tablet', time: '2:00 PM', done: false }
];

function initials(name: string) { return name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase(); }

export default function App() {
  const [tab, setTab] = useState<Tab>('Overview');
  const [profile, setProfile] = useState<CareProfile | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [doses, setDoses] = useState(demoDoses);
  const [chat, setChat] = useState<ChatMessage[]>([
    { role: 'assistant', text: 'Hi, I’m CareCircle AI. I can help you organise care, understand general health information, and prepare questions for a clinician. What’s on your mind?' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authError, setAuthError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState('');

  useEffect(() => {
    let alive = true;
    if (!supabase) { setSessionLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      if (alive) { setProfile(data.session?.user ? { id: data.session.user.id, email: data.session.user.email, full_name: data.session.user.user_metadata?.full_name || 'Your profile', role: data.session.user.user_metadata?.role || 'parent' } : null); setSessionLoading(false); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (alive) setProfile(session?.user ? { id: session.user.id, email: session.user.email, full_name: session.user.user_metadata?.full_name || 'Your profile', role: session.user.user_metadata?.role || 'parent' } : null);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const firstName = useMemo(() => (profile?.full_name || 'Inika').split(' ')[0], [profile]);
  const showToast = (title: string, message?: string) => setToast({ title, message });

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault(); setAuthError('');
    if (!supabase) { setAuthError('Add your Supabase URL and anon key to .env.local first.'); return; }
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: authEmail, password: authPassword, options: { data: { full_name: authName, role: 'parent' } } });
        if (error) throw error;
        if (!data.session) { setAuthError('Account created. Check your email to confirm it, then sign in.'); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
        if (error) throw error;
      }
      setShowAuth(false); showToast(authMode === 'signup' ? 'Welcome to CareCircle' : 'You’re signed in');
    } catch (err) { setAuthError(err instanceof Error ? err.message : 'Could not sign in.'); }
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setProfile(null); showToast('Signed out');
  }

  async function sendChat(e: React.FormEvent) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || chatBusy) return;
    const next = [...chat, { role: 'user' as const, text }];
    setChat(next); setChatInput(''); setChatBusy(true);
    try {
      const answer = await askCareCircleAI(next);
      setChat(prev => [...prev, { role: 'assistant', text: answer }]);
    } catch (err) {
      setChat(prev => [...prev, { role: 'assistant', text: err instanceof Error ? err.message : 'I couldn’t respond just now. Please try again.' }]);
    } finally { setChatBusy(false); }
  }

  function addDose(e: React.FormEvent) {
    e.preventDefault();
    if (!newItem.trim()) return;
    setDoses(prev => [...prev, { name: newItem.trim(), detail: 'Add timing and instructions with your care team', time: 'Not scheduled', done: false }]);
    setNewItem(''); setShowAdd(false); showToast('Added to your list', 'You can update the timing with your care team.');
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark"><Heart size={21} fill="currentColor" /></div><span>carecircle<span className="brand-dot">.</span></span><button className="icon-button mobile-close" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={19} /></button></div>
        <div className="workspace-label">YOUR SPACE</div>
        <button className="circle-switch" onClick={() => showToast('Family circle', 'Circle management will connect to your Supabase data schema.')}><div className="circle-avatar">F</div><div className="circle-switch-copy"><strong>Family circle</strong><span>Personal care space</span></div><ChevronDown size={16} /></button>
        <nav className="side-nav" aria-label="Main navigation">
          {nav.map(item => { const Icon = item.icon; return <button key={item.label} className={`nav-item ${tab === item.label ? 'active' : ''}`} onClick={() => { setTab(item.label); setMobileNav(false); }}><Icon size={19} strokeWidth={1.9} /><span>{item.label}</span>{item.label === 'Care AI' && <span className="new-pill">AI</span>}</button>; })}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><ShieldCheck size={18} /></div><strong>Care that feels closer.</strong><p>Keep your family on the same page, wherever life takes you.</p><button onClick={() => showToast('CareCircle help', 'For urgent medical emergencies in India, call 112.')} >Get help <ArrowRight size={14} /></button></div>
          <button className="profile-row" onClick={() => profile ? showToast(profile.full_name || 'Your profile', profile.email || '') : setShowAuth(true)}><div className="profile-avatar">{initials(profile?.full_name || 'Inika Jain')}</div><div className="profile-copy"><strong>{profile?.full_name || 'Family member'}</strong><span>{profile?.email || 'Guest preview'}</span></div><Settings size={17} /></button>
        </div>
      </aside>
      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={21} /></button><span className="breadcrumb">Your space</span><span className="crumb-slash">/</span><strong>{tab}</strong></div>
          <div className="topbar-actions"><div className="privacy-label"><span className="status-dot" /> Private family space</div><button className="icon-button notification-button" aria-label="Notifications" onClick={() => showToast('You’re all caught up', 'New reminders will appear here.')}><Bell size={19} /><span className="notification-dot" /></button>{profile ? <button className="top-avatar" onClick={signOut} title="Sign out">{initials(profile.full_name || 'Care')}</button> : <button className="button button-small button-outline" onClick={() => { setAuthMode('signin'); setShowAuth(true); }}>Sign in</button>}</div>
        </header>

        <div className="page-content">
          {tab === 'Overview' && <Overview firstName={firstName} doses={doses} setDoses={setDoses} onAdd={() => setShowAdd(true)} onGo={setTab} showToast={showToast} />}
          {tab === 'Medicines' && <Medicines doses={doses} setDoses={setDoses} onAdd={() => setShowAdd(true)} showToast={showToast} />}
          {tab === 'Health' && <Health showToast={showToast} />}
          {tab === 'Diary' && <Diary showToast={showToast} />}
          {tab === 'Visits' && <Visits showToast={showToast} />}
          {tab === 'Care AI' && <CareAI chat={chat} input={chatInput} setInput={setChatInput} busy={chatBusy} onSend={sendChat} />}
          {tab === 'Care plan' && <CarePlan showToast={showToast} />}
          <footer className="footer"><span>Made for the people who matter.</span><span><ShieldCheck size={13} /> Your family’s care, kept together</span></footer>
        </div>
      </main>

      {showAuth && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setShowAuth(false); }}><section className="modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title"><button className="modal-close" onClick={() => setShowAuth(false)} aria-label="Close"><X size={19} /></button><div className="modal-logo"><Heart size={24} fill="currentColor" /></div><p className="eyebrow">YOUR FAMILY, CONNECTED</p><h2 id="auth-title">{authMode === 'signin' ? 'Welcome back' : 'Create your space'}</h2><p className="modal-subtitle">A little more peace of mind, every day.</p><form onSubmit={handleAuth} className="auth-form">{authMode === 'signup' && <label>Your name<input required value={authName} onChange={e => setAuthName(e.target.value)} placeholder="e.g. Inika Jain" /></label>}<label>Email address<input required type="email" value={authEmail} onChange={e => setAuthEmail(e.target.value)} placeholder="you@example.com" /></label><label>Password<input required type="password" minLength={6} value={authPassword} onChange={e => setAuthPassword(e.target.value)} placeholder="At least 6 characters" /></label>{authError && <p className="form-error">{authError}</p>}<button className="button button-primary button-full" type="submit">{authMode === 'signin' ? 'Sign in' : 'Create account'} <ArrowRight size={17} /></button></form><p className="switch-auth">{authMode === 'signin' ? 'New to CareCircle?' : 'Already have an account?'} <button onClick={() => { setAuthMode(authMode === 'signin' ? 'signup' : 'signin'); setAuthError(''); }}>{authMode === 'signin' ? 'Create an account' : 'Sign in'}</button></p><p className="auth-note"><ShieldCheck size={14} /> Private by design. Your family’s information stays yours.</p></section></div>}

      {showAdd && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setShowAdd(false); }}><section className="modal add-modal" role="dialog" aria-modal="true" aria-labelledby="add-title"><button className="modal-close" onClick={() => setShowAdd(false)} aria-label="Close"><X size={19} /></button><p className="eyebrow">MEDICINE TRACKER</p><h2 id="add-title">Add a medicine</h2><p className="modal-subtitle">Add the name now. Confirm dosage and timing with the prescribing clinician.</p><form onSubmit={addDose} className="auth-form"><label>Medicine name<input autoFocus required value={newItem} onChange={e => setNewItem(e.target.value)} placeholder="Medicine or supplement" /></label><button className="button button-primary button-full" type="submit"><Plus size={17} /> Add medicine</button></form></section></div>}
      {toast && <div className="toast" role="status"><div className="toast-check"><Check size={16} /></div><div><strong>{toast.title}</strong>{toast.message && <p>{toast.message}</p>}</div><button onClick={() => setToast(null)} aria-label="Dismiss"><X size={16} /></button></div>}
      {sessionLoading && <div className="loading-indicator"><span className="loading-dot" /> Checking your space…</div>}
      {!isSupabaseConfigured && <div className="setup-banner"><CircleHelp size={17} /><span><strong>Preview mode</strong> · Add your Supabase keys to enable sign-in and Care AI.</span><button onClick={() => showToast('Quick setup', 'Copy .env.example to .env.local, then add your existing Supabase URL and anon key. Restart npm run dev.')}>Setup</button></div>}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div>{action}</div>;
}

function Overview({ firstName, doses, setDoses, onAdd, onGo, showToast }: { firstName: string; doses: typeof demoDoses; setDoses: React.Dispatch<React.SetStateAction<typeof demoDoses>>; onAdd: () => void; onGo: (t: Tab) => void; showToast: (t: string, m?: string) => void }) {
  const done = doses.filter(d => d.done).length;
  return <>
    <div className="welcome-banner"><div className="welcome-copy"><div className="welcome-date"><span className="welcome-sparkle"><Sparkles size={14} /></span> YOUR DAILY CHECK-IN <span className="welcome-date-line" /></div><h1>A little care goes<br className="desktop-break" /> a long way, <em>{firstName}.</em></h1><p>Here’s what’s happening with your family today.</p><div className="welcome-actions"><button className="button button-light" onClick={() => onGo('Medicines')}>View today’s care <ArrowRight size={16} /></button><span className="welcome-reassurance"><Heart size={14} /> One day at a time</span></div></div><div className="welcome-art" aria-hidden="true"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-sun" /><div className="art-leaf leaf-one" /><div className="art-leaf leaf-two" /><div className="art-stem" /><div className="art-flower"><i /><i /><i /><i /><i /><b /></div><div className="art-small-heart"><Heart size={20} fill="currentColor" /></div></div></div>
    <div className="section-title-row"><div><h2>Your care at a glance</h2><p>A simple view of the things that matter today.</p></div><button className="text-link" onClick={() => onGo('Care plan')}>View care plan <ArrowRight size={15} /></button></div>
    <div className="stats-grid">
      <button className="stat-card stat-mint" onClick={() => onGo('Medicines')}><div className="stat-top"><span className="stat-icon"><Pill size={19} /></span><span className="stat-trend"><TrendingUp size={13} /> Today</span></div><div className="stat-number">{done}<span> / {doses.length}</span></div><div className="stat-label">Medicines taken</div><div className="stat-bottom"><div className="mini-progress"><span style={{ width: `${doses.length ? done / doses.length * 100 : 0}%` }} /></div><span>{doses.length ? Math.round(done / doses.length * 100) : 0}%</span></div></button>
      <button className="stat-card stat-peach" onClick={() => onGo('Health')}><div className="stat-top"><span className="stat-icon"><Activity size={19} /></span><span className="stat-badge">Health log</span></div><div className="stat-number">—<span className="stat-unit"> / —</span></div><div className="stat-label">Latest blood pressure</div><div className="stat-note"><span className="tiny-dot peach-dot" /> Add a reading to get started</div></button>
      <button className="stat-card stat-lilac" onClick={() => onGo('Visits')}><div className="stat-top"><span className="stat-icon"><CalendarDays size={19} /></span><span className="stat-badge">This week</span></div><div className="stat-number">01</div><div className="stat-label">Care check-in planned</div><div className="stat-note"><span className="tiny-dot lilac-dot" /> Review your family’s schedule</div></button>
    </div>
    <div className="dashboard-grid">
      <section className="panel medicine-panel"><div className="panel-heading"><div><div className="panel-icon panel-icon-mint"><Pill size={17} /></div><h3>Today’s medicines</h3><p>Small steps, taken together.</p></div><button className="panel-more" onClick={() => onGo('Medicines')}>See all <ArrowRight size={14} /></button></div><div className="dose-list">{doses.slice(0, 3).map((dose, i) => <div className={`dose-row ${dose.done ? 'dose-done' : ''}`} key={`${dose.name}-${i}`}><button className={`dose-check ${dose.done ? 'checked' : ''}`} onClick={() => setDoses(prev => prev.map((d, j) => j === i ? { ...d, done: !d.done } : d))} aria-label={dose.done ? 'Mark as not taken' : 'Mark as taken'}>{dose.done && <Check size={14} />}</button><div className="dose-copy"><strong>{dose.name}</strong><span>{dose.detail}</span></div><span className="dose-time">{dose.time}</span></div>)}</div><button className="add-row" onClick={onAdd}><Plus size={15} /> Add a medicine</button></section>
      <section className="panel family-panel"><div className="panel-heading"><div><div className="panel-icon panel-icon-peach"><Users size={17} /></div><h3>Family circle</h3><p>Care works better when it’s shared.</p></div><button className="panel-more" onClick={() => showToast('Family circle', 'Invite family members once your circle tables are connected.')}>Manage <ArrowRight size={14} /></button></div><div className="family-illustration"><div className="family-avatars"><span className="family-person person-one">I</span><span className="family-person person-two">M</span><span className="family-person person-three">A</span><span className="family-person person-four"><Plus size={17} /></span></div><div className="family-dotted-line" /><div className="family-heart"><Heart size={22} fill="currentColor" /></div></div><div className="family-message"><strong>Your circle, your people.</strong><p>Bring everyone who helps with care into one shared space.</p></div><button className="button button-outline button-full" onClick={() => showToast('Invite your family', 'Family invitations will be enabled when your circle schema is connected.')}> <Users size={16} /> Invite family members</button></section>
    </div>
    <div className="bottom-promo"><div className="promo-icon"><Sparkles size={19} /></div><div><strong>A question about care? Start here.</strong><p>Get general guidance and organise questions for your next appointment.</p></div><button className="button button-dark" onClick={() => onGo('Care AI')}>Ask Care AI <ArrowRight size={16} /></button></div>
  </>;
}

function Medicines({ doses, setDoses, onAdd, showToast }: { doses: typeof demoDoses; setDoses: React.Dispatch<React.SetStateAction<typeof demoDoses>>; onAdd: () => void; showToast: (t: string, m?: string) => void }) {
  const done = doses.filter(d => d.done).length;
  return <><PageHeading eyebrow="DAILY ROUTINE" title="Medicines" description="A calmer way to keep track of the little things." action={<button className="button button-primary" onClick={onAdd}><Plus size={17} /> Add medicine</button>} /><div className="med-summary"><div className="med-summary-icon"><CheckCircle2 size={22} /></div><div><strong>{done} of {doses.length} marked as taken</strong><p>Tick off each item when it’s been taken as prescribed.</p></div><div className="med-summary-progress"><span style={{ width: `${doses.length ? done / doses.length * 100 : 0}%` }} /></div></div><section className="panel full-panel"><div className="panel-heading"><div><h3>Today’s schedule</h3><p>Your medicine checklist</p></div><span className="date-chip"><CalendarDays size={14} /> Today</span></div><div className="dose-list dose-list-large">{doses.map((dose, i) => <div className={`dose-row ${dose.done ? 'dose-done' : ''}`} key={`${dose.name}-${i}`}><button className={`dose-check ${dose.done ? 'checked' : ''}`} onClick={() => setDoses(prev => prev.map((d, j) => j === i ? { ...d, done: !d.done } : d))} aria-label={dose.done ? 'Mark as not taken' : 'Mark as taken'}>{dose.done && <Check size={14} />}</button><div className="dose-copy"><strong>{dose.name}</strong><span>{dose.detail}</span></div><span className="dose-time">{dose.time}</span><button className="row-menu" onClick={() => showToast('Medicine details', 'Confirm medicine names, doses, and timing with the prescribing clinician.')} aria-label="Medicine details"><ChevronDown size={17} /></button></div>)}</div><button className="add-row" onClick={onAdd}><Plus size={15} /> Add another medicine</button></section><div className="care-note"><ShieldCheck size={18} /><p><strong>Medicine safety</strong><br />CareCircle is a reminder tool. Always follow the prescription label and ask a pharmacist or clinician before making changes.</p></div></>;
}

function Health({ showToast }: { showToast: (t: string, m?: string) => void }) {
  const [kind, setKind] = useState<'bp' | 'sugar' | 'symptom'>('bp');
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  const [entries, setEntries] = useState<{ kind: string; value: string; note: string; time: string }[]>([]);
  function save(e: React.FormEvent) { e.preventDefault(); if (!value.trim()) return; setEntries(p => [{ kind: kind === 'bp' ? 'Blood pressure' : kind === 'sugar' ? 'Blood sugar' : 'Symptom note', value: value.trim(), note: note.trim(), time: new Date().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) }, ...p]); setValue(''); setNote(''); showToast('Health note saved', 'This entry is currently saved in this browser session.'); }
  return <><PageHeading eyebrow="WELLBEING JOURNAL" title="Health" description="Keep readings and notes in one place, ready to share at an appointment." /><div className="health-grid"><section className="panel health-entry"><div className="panel-heading"><div><div className="panel-icon panel-icon-mint"><Activity size={18} /></div><h3>Add a health entry</h3><p>Record what you’ve noticed.</p></div></div><div className="entry-tabs">{([{id:'bp',label:'Blood pressure',icon:Activity},{id:'sugar',label:'Blood sugar',icon:Droplet},{id:'symptom',label:'Notes',icon:FileText}] as const).map(k => {const Icon=k.icon;return <button key={k.id} className={kind===k.id?'selected':''} onClick={()=>setKind(k.id)}><Icon size={15}/>{k.label}</button>})}</div><form className="health-form" onSubmit={save}><label>{kind === 'bp' ? 'Reading (e.g. 120/80 mmHg)' : kind === 'sugar' ? 'Reading (include unit)' : 'What would you like to note?'}<input required value={value} onChange={e=>setValue(e.target.value)} placeholder={kind==='bp'?'e.g. 120/80':kind==='sugar'?'e.g. 105 mg/dL':'e.g. felt tired after lunch'} /></label><label>Extra details <span className="optional-label">OPTIONAL</span><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Time, context, or questions for the doctor…" rows={3}/></label><button className="button button-primary" type="submit"><Plus size={16}/> Save entry</button></form></section><section className="panel health-history"><div className="panel-heading"><div><div className="panel-icon panel-icon-peach"><TrendingUp size={18}/></div><h3>Recent entries</h3><p>Your latest recorded notes.</p></div></div>{entries.length===0?<div className="empty-state"><div className="empty-icon"><Activity size={23}/></div><strong>Your health timeline starts here.</strong><p>Add a reading or note and it’ll appear here for this session.</p></div>:<div className="history-list">{entries.map((entry,i)=><div className="history-entry" key={i}><span className="history-dot"/><div><strong>{entry.kind}</strong><p className="history-value">{entry.value}</p>{entry.note&&<p>{entry.note}</p>}<span>{entry.time}</span></div></div>)}</div>}</section></div><div className="care-note"><ShieldCheck size={18}/><p><strong>For your records, not a diagnosis.</strong><br/>A single reading may not tell the whole story. If you’re worried about symptoms or readings, contact a qualified clinician. For emergencies in India, call 112.</p></div></>;
}

function Diary({ showToast }: { showToast: (t: string, m?: string) => void }) {
  const [text, setText] = useState(''); const [mood,setMood] = useState('A little better'); const [notes,setNotes] = useState<{text:string;mood:string;date:string}[]>([]);
  function save(e:React.FormEvent){e.preventDefault();if(!text.trim())return;setNotes(p=>[{text:text.trim(),mood,date:new Date().toLocaleString([], {dateStyle:'medium',timeStyle:'short'})},...p]);setText('');showToast('Diary entry added','Saved in this browser session.');}
  return <><PageHeading eyebrow="LITTLE MOMENTS" title="Care diary" description="A place for observations, small wins, and things worth remembering."/><div className="diary-layout"><section className="panel diary-compose"><div className="panel-heading"><div><div className="panel-icon panel-icon-peach"><Heart size={18}/></div><h3>How has today been?</h3><p>There’s no right way to write it.</p></div></div><form className="health-form" onSubmit={save}><label>Today feels…<div className="mood-options">{['A little better','About the same','A tough day','A good day'].map(m=><button type="button" key={m} className={`mood-chip ${mood===m?'selected':''}`} onClick={()=>setMood(m)}>{m}</button>)}</div></label><label>Your note<textarea required rows={5} value={text} onChange={e=>setText(e.target.value)} placeholder="A detail you want the family to know, a question for the next visit, or a moment worth keeping…"/></label><button className="button button-primary" type="submit"><Plus size={16}/> Save diary entry</button></form></section><section className="diary-side"><div className="diary-quote"><div className="quote-mark">“</div><p>Care is often found in the small things we remember to do for one another.</p><span>A NOTE TO YOURSELF</span></div><div className="panel diary-history"><div className="panel-heading"><div><h3>Recent notes</h3><p>Your moments, kept together.</p></div></div>{notes.length===0?<p className="muted-empty">Your saved notes will show here.</p>:notes.map((n,i)=><article className="diary-note" key={i}><span className="note-mood">{n.mood}</span><p>{n.text}</p><span>{n.date}</span></article>)}</div></section></div></>;
}

function Visits({ showToast }: { showToast: (t: string, m?: string) => void }) {
  const [view,setView] = useState<'upcoming'|'past'>('upcoming');
  return <><PageHeading eyebrow="SHOWING UP MATTERS" title="Visits & check-ins" description="Plan time together, whether it’s a visit, a call, or a quick hello." action={<button className="button button-primary" onClick={()=>showToast('Plan a visit','Visit booking needs your CareCircle visits table and verified Care Buddy workflow connected.')}><Plus size={17}/> Plan a visit</button>}/><div className="visit-highlight"><div className="visit-highlight-icon"><CalendarDays size={23}/></div><div><span className="eyebrow">A GENTLE REMINDER</span><h2>Being there counts.</h2><p>Set up a visit or video check-in to help everyone feel connected.</p></div><div className="visit-highlight-art"><div className="visit-art-circle"><Video size={29}/></div><span className="visit-art-dot dot-a"/><span className="visit-art-dot dot-b"/></div></div><div className="list-toolbar"><div className="entry-tabs compact-tabs"><button className={view==='upcoming'?'selected':''} onClick={()=>setView('upcoming')}>Upcoming</button><button className={view==='past'?'selected':''} onClick={()=>setView('past')}>Past visits</button></div></div><section className="panel full-panel"><div className="panel-heading"><div><h3>{view==='upcoming'?'Your upcoming check-ins':'Past check-ins'}</h3><p>Visits scheduled with your care circle.</p></div></div><div className="empty-state visits-empty"><div className="empty-icon"><CalendarDays size={23}/></div><strong>{view==='upcoming'?'No visits scheduled yet':'No past visits to show'}</strong><p>{view==='upcoming'?'When your family plans a visit or video call, it’ll appear here.':'Completed visits will be listed here.'}</p>{view==='upcoming'&&<button className="button button-outline" onClick={()=>showToast('Plan a visit','Connect the visits table to enable bookings and verified Care Buddy matching.')}><Plus size={16}/> Plan a visit</button>}</div></section><div className="care-note"><ShieldCheck size={18}/><p><strong>Safety comes first.</strong><br/>Care Buddy visits should only be booked through your verified CareCircle workflow. Never share passwords or one-time codes with a visitor.</p></div></>;
}

function CareAI({ chat, input, setInput, busy, onSend }: { chat: ChatMessage[]; input: string; setInput: (v:string)=>void; busy: boolean; onSend: (e:React.FormEvent)=>void }) {
  return <><PageHeading eyebrow="HERE WHEN YOU NEED A HAND" title="CareCircle AI" description="A helpful starting point for care questions and everyday planning."/><div className="ai-layout"><aside className="ai-aside"><div className="ai-bloom"><div className="ai-bloom-ring ring-1"/><div className="ai-bloom-ring ring-2"/><div className="ai-bloom-core"><Sparkles size={26}/></div></div><h3>A little more clarity.</h3><p>Ask general questions, organise a care routine, or prepare for an appointment.</p><div className="ai-prompt-list"><span>TRY ASKING</span>{['Help me prepare for a doctor visit','How can I organise medicine reminders?','What should I include in a care diary?'].map(p=><button key={p} onClick={()=>setInput(p)}>{p}<ArrowRight size={14}/></button>)}</div><div className="ai-safety"><ShieldCheck size={17}/><p>AI can make mistakes. It can’t diagnose, prescribe, or replace a healthcare professional.</p></div></aside><section className="panel ai-chat-panel"><div className="chat-header"><div className="chat-avatar"><Sparkles size={18}/></div><div><strong>Your care assistant</strong><span><i/> Ready to help</span></div><span className="chat-private"><ShieldCheck size={14}/> Private</span></div><div className="chat-messages">{chat.map((m,i)=><div className={`chat-message ${m.role==='user'?'user-message':''}`} key={i}><div className={`message-avatar ${m.role==='user'?'user-message-avatar':''}`}>{m.role==='user'?<UserRound size={15}/>:<Sparkles size={15}/>}</div><div className="message-content"><span>{m.role==='user'?'You':'CareCircle AI'}</span><p>{m.text}</p></div></div>)}{busy&&<div className="chat-message"><div className="message-avatar"><Sparkles size={15}/></div><div className="typing"><i/><i/><i/></div></div>}</div><form className="chat-compose" onSubmit={onSend}><textarea rows={2} value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask a care question…" onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();(e.currentTarget.form as HTMLFormElement)?.requestSubmit();}}}/><button className="send-button" type="submit" disabled={!input.trim()||busy} aria-label="Send message"><Send size={17}/></button><span>Enter to send · Shift + Enter for a new line</span></form></section></div></>;
}

function CarePlan({ showToast }: { showToast: (t:string,m?:string)=>void }) {
  const [checked,setChecked] = useState([true,false,false,false]);
  const tasks = ['Review medicine list with the prescribing clinician','Keep a note of questions for the next appointment','Check whether a follow-up visit is needed','Share relevant updates with the family circle'];
  return <><PageHeading eyebrow="ONE STEP AT A TIME" title="Care plan" description="Keep the next helpful steps visible for everyone involved." action={<button className="button button-primary" onClick={()=>showToast('Care plan','Shared care-plan storage will connect to your Supabase schema.')}><Plus size={17}/> Add a step</button>}/><div className="plan-intro"><div className="plan-intro-icon"><Heart size={24} fill="currentColor"/></div><div><span className="eyebrow">THIS WEEK</span><h2>Progress, at your own pace.</h2><p>Start with what’s manageable. Your family can work through the plan together.</p></div><div className="plan-progress-ring"><strong>{checked.filter(Boolean).length}/{tasks.length}</strong><span>steps</span></div></div><section className="panel full-panel plan-panel"><div className="panel-heading"><div><h3>Your checklist</h3><p>Tap a step when it’s done.</p></div><span className="date-chip"><CheckCircle2 size={14}/> {Math.round(checked.filter(Boolean).length/tasks.length*100)}% complete</span></div><div className="plan-progress-bar"><span style={{width:`${checked.filter(Boolean).length/tasks.length*100}%`}}/></div><div className="plan-tasks">{tasks.map((t,i)=><button key={t} className={`plan-task ${checked[i]?'task-complete':''}`} onClick={()=>setChecked(p=>p.map((v,j)=>i===j?!v:v))}><span className={`task-check ${checked[i]?'checked':''}`}>{checked[i]&&<Check size={14}/>}</span><span>{t}</span><ArrowRight size={16}/></button>)}</div></section><div className="care-note"><CircleHelp size={18}/><p><strong>Keep the plan personal.</strong><br/>These are general organisation prompts, not medical instructions. A qualified clinician should guide treatment decisions.</p></div></>;
}
