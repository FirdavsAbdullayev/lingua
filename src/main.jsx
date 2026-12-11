import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BookOpen, Layers3, BrainCircuit, ListChecks, NotebookPen, Settings2, Sun, Moon,
  Plus, Search, Volume2, Check, X, ChevronRight, Trash2, Sparkles, Send,
  Menu, ArrowLeft, RotateCcw, GraduationCap, Clock3, ShieldCheck,
  PanelTop, CircleHelp, LoaderCircle, Headphones, WandSparkles, CheckCircle2,
  Download, RefreshCw, WifiOff, Smartphone
} from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import './style.css';

const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const navItems = [
  { id: 'home', label: 'Bosh sahifa', icon: PanelTop },
  { id: 'words', label: 'Mening so‘zlarim', icon: BookOpen },
  { id: 'review', label: 'Yodlash', icon: Layers3 },
  { id: 'ai', label: 'AI ustoz', icon: BrainCircuit },
  { id: 'tasks', label: 'Vazifalar', icon: ListChecks },
  { id: 'notes', label: 'Konspekt', icon: NotebookPen },
];
const today = () => new Date().toLocaleDateString('uz-UZ', { weekday: 'long', day: 'numeric', month: 'long' });

function App() {
  const [page, setPage] = useState('home');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('lingua_theme') || 'light');
  const [words, setWords] = useState(() => readStorage('lingua_words', []));
  const [tasks, setTasks] = useState(() => readStorage('lingua_tasks', []));
  const [note, setNote] = useState(() => localStorage.getItem('lingua_note') || '');
  const [wordSearch, setWordSearch] = useState('');
  const [wordEn, setWordEn] = useState('');
  const [wordUz, setWordUz] = useState('');
  const [wordExample, setWordExample] = useState('');
  const [bulkWords, setBulkWords] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [newTask, setNewTask] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [reviewIndex, setReviewIndex] = useState(0);
  const [showTranslation, setShowTranslation] = useState(false);
  const [chat, setChat] = useState(() => readStorage('lingua_chat', [{ role: 'assistant', content: 'Salom! Men sening shaxsiy AI ingliz tili ustozingman. So‘zlarni tarjima qilish, grammatikani sodda tushuntirish, mashq tuzish yoki ustoz bergan so‘zlarni yodlashga yordam beraman.' }]));
  const [prompt, setPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState('');
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('lingua_theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#1b1d29' : '#6657d9');
  }, [theme]);
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e) => { e.preventDefault(); setDeferredPrompt(e); };
    const onInstalled = () => { setIsInstalled(true); setDeferredPrompt(null); setToast('Lingua qurilmaga o‘rnatildi.'); };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);
  useEffect(() => { localStorage.setItem('lingua_words', JSON.stringify(words)); }, [words]);
  useEffect(() => { localStorage.setItem('lingua_tasks', JSON.stringify(tasks)); }, [tasks]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { localStorage.setItem('lingua_note', note); }, [note]);
  useEffect(() => { localStorage.setItem('lingua_chat', JSON.stringify(chat)); }, [chat]);

  function saveTheme(next) {
    setTheme(next);
  }
  function addWord(e) {
    e?.preventDefault(); if (!wordEn.trim() || !wordUz.trim()) return;
    const data = { id: crypto.randomUUID(), english: wordEn.trim(), uzbek: wordUz.trim(), example: wordExample.trim(), level: 'new', due_at: new Date().toISOString(), review_count: 0, created_at: new Date().toISOString() };
    setWords(v => [data, ...v]); setWordEn(''); setWordUz(''); setWordExample(''); setToast('Yangi so‘z saqlandi.');
  }
  function addBulk() {
    const now = new Date().toISOString();
    const rows = bulkWords.split('\n').map(x => x.trim()).filter(Boolean).map(line => {
      const [english, uzbek, ...example] = line.split(/[|;—–]/).map(x => x.trim());
      return { id: crypto.randomUUID(), english, uzbek: uzbek || '', example: example.join(' — '), level: 'new', due_at: now, review_count: 0, created_at: now };
    }).filter(x => x.english && x.uzbek);
    if (!rows.length) return setToast('Har qatorni: English — Uzbek ko‘rinishida yoz.');
    setWords(v => [...rows, ...v]); setBulkWords(''); setShowBulk(false); setToast(`${rows.length} ta so‘z qo‘shildi.`);
  }
  function removeWord(id) {
    setWords(v => v.filter(x => x.id !== id));
  }
  function updateWordLevel(word, level) {
    const due = new Date();
    due.setDate(due.getDate() + (level === 'known' ? 7 : level === 'learning' ? 1 : 0));
    const updated = { ...word, level, due_at: due.toISOString(), review_count: (word.review_count || 0) + 1 };
    setWords(v => v.map(x => x.id === word.id ? updated : x)); setShowTranslation(false);
    setReviewIndex(i => Math.min(i + 1, dueWords.length - 1));
  }
  function addTask(e) {
    e.preventDefault(); if (!newTask.trim()) return;
    const data = { id: crypto.randomUUID(), title: newTask.trim(), done: false, created_at: new Date().toISOString() };
    setTasks(v => [data, ...v]); setNewTask('');
  }
  function toggleTask(task) {
    setTasks(v => v.map(x => x.id === task.id ? { ...x, done: !x.done } : x));
  }
  function deleteTask(id) {
    setTasks(v => v.filter(x => x.id !== id));
  }
  async function installApp() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') setIsInstalled(true);
  }
  function saveNote(value) { setNote(value); }
  function speak(text) {
    if (!window.speechSynthesis) return setToast('Bu brauzer ovozli o‘qishni qo‘llamaydi.');
    window.speechSynthesis.cancel(); const utterance = new SpeechSynthesisUtterance(text); utterance.lang = 'en-US'; utterance.rate = 0.82; window.speechSynthesis.speak(utterance);
  }
  async function askAI(e) {
    e?.preventDefault(); if (!prompt.trim() || aiBusy) return;
    const next = [...chat, { role: 'user', content: prompt.trim() }]; setChat(next); setPrompt(''); setAiBusy(true); setAiStatus('AI javob tayyorlayapti…');
    try {
      const response = await fetch('/api/ai/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'system', content: 'Sen Lingua ichidagi shaxsiy ingliz tili ustozisan. Foydalanuvchi o‘zbek tilida o‘rganadi. Sodda, aniq va amaliy tushuntir. So‘z yodlash uchun English — Uzbek — example shaklida yordam ber.' }, ...next.slice(-12)] }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'AI server xatosi.');
      setChat(v => [...v, { role: 'assistant', content: result.answer }]); setAiStatus(result.fallbackUsed ? `Zaxira AI ishlatildi: ${result.provider}` : `Ulandi: ${result.provider}`);
    } catch (err) { setChat(v => [...v, { role: 'assistant', content: `Hozir AI javob bera olmadi: ${err.message}\n\nAPI sozlamalari .env faylida to‘g‘ri kiritilganini tekshir.` }]); setAiStatus('AI ulanishida muammo'); }
    finally { setAiBusy(false); }
  }

  const dueWords = useMemo(() => words.filter(w => !w.due_at || new Date(w.due_at) <= new Date()).sort((a,b) => (a.level === 'known') - (b.level === 'known')), [words]);
  const filteredWords = useMemo(() => words.filter(w => `${w.english} ${w.uzbek}`.toLowerCase().includes(wordSearch.toLowerCase())), [words, wordSearch]);
  const currentReview = dueWords[reviewIndex % Math.max(dueWords.length, 1)];
  const knownCount = words.filter(w => w.level === 'known').length;
  const pendingTasks = tasks.filter(t => !t.done).length;
  const currentLabel = navItems.find(n => n.id === page)?.label || 'Sozlamalar';

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu?'mobile-open':''}`}>
      <Brand/><div className="side-caption">O‘QUV MENYUSI</div>
      <nav>{navItems.map(({id,label,icon:Icon})=><button key={id} className={`nav-link ${page===id?'active':''}`} onClick={()=>{setPage(id);setMobileMenu(false)}}><Icon size={19}/><span>{label}</span>{page===id&&<i/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-tip"><div className="icon-3d small violet"><GraduationCap/></div><b>Har kuni 10 daqiqa</b><p>Oz-ozdan takrorlash — mustahkam xotira.</p></div><button className="nav-link" onClick={()=>setPage('settings')}><Settings2 size={19}/><span>Sozlamalar</span></button></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={()=>setMobileMenu(v=>!v)}><Menu/></button><div className="breadcrumb"><span>Lingua</span><ChevronRight size={15}/><b>{currentLabel}</b></div><div className="top-actions">{!isOnline&&<span className="offline-pill"><WifiOff size={13}/> Offline</span>}<span className="today-label">{today()}</span><button className="theme-toggle" onClick={()=>saveTheme(theme==='light'?'dark':'light')} aria-label="Mavzuni almashtirish">{theme==='light'?<Moon size={18}/>:<Sun size={18}/>}</button></div></header>
      {needRefresh&&<div className="pwa-banner" role="status"><div><RefreshCw size={16}/><span>Yangi versiya mavjud. Saqlanmagan matnlaringiz yo‘qolmaydi.</span></div><div className="pwa-banner-actions"><button className="btn primary" onClick={()=>updateServiceWorker(true)}>Update now</button><button className="quiet-icon" onClick={()=>setNeedRefresh(false)} aria-label="Keyinroq"><X size={16}/></button></div></div>}
      {toast&&<div className="toast"><span>{toast}</span><button onClick={()=>setToast('')}><X size={16}/></button></div>}
      {loadingData ? <div className="loading-panel"><LoaderCircle className="spin"/> Ma’lumotlar yuklanmoqda…</div> : <div className="page-content">
        {page==='home'&&<>
          <section className="welcome"><div><p className="kicker">BUGUNGI REJANG</p><h1>Salom! Bugun nechta so‘z <em>yodlaymiz?</em></h1><p className="subtle">Ustoz bergan so‘zlaringni shu yerda jamla va oson takrorla.</p></div><div className="date-chip"><Clock3 size={16}/>{today()}</div></section>
          <section className="hero-card"><div className="hero-text"><span className="hero-tag">SENING SHAXSIY ENGLISH SPACE’ING</span><h2>So‘zlarni yodla.<br/><em>Natijani ko‘r.</em></h2><p>Yangi so‘zlarni kirit, talaffuzini eshit va takrorlash rejasini Lingua’ga topshir.</p><button className="btn primary" onClick={()=>setPage('words')}>So‘z qo‘shish <Plus size={17}/></button></div><div className="hero-object"><div className="hero-orb orb-a"/><div className="hero-orb orb-b"/><div className="book-3d"><div className="book-cover"><BookOpen size={45}/><b>ENGLISH</b><small>VOCABULARY</small></div><div className="book-pages"/></div><div className="floating-gem"><BrainCircuit size={26}/></div></div></section>
          <section className="stats-grid"><Stat icon={BookOpen} label="Jami so‘zlar" value={words.length} tone="violet"/><Stat icon={BrainCircuit} label="Yodlangan" value={knownCount} tone="mint"/><Stat icon={ListChecks} label="Bajarilmagan vazifa" value={pendingTasks} tone="amber"/></section>
          <section className="home-grid"><div className="panel"><div className="panel-head"><div><h2>Bugungi takrorlash</h2><p>Yodingda qolishi kerak bo‘lgan so‘zlar</p></div><button className="text-button" onClick={()=>setPage('review')}>Boshlash <ChevronRight size={15}/></button></div>{dueWords.length?dueWords.slice(0,4).map(w=><div className="compact-word" key={w.id}><div className="word-avatar"><BookOpen size={17}/></div><div><b>{w.english}</b><small>{w.uzbek}</small></div><button className="quiet-icon" onClick={()=>speak(w.english)}><Volume2 size={18}/></button></div>):<Empty title="Hozircha takrorlash yo‘q" text="Yangi so‘z qo‘shsang, ular shu yerda chiqadi."/>}</div>
          <div className="panel quick-panel"><div className="panel-head"><div><h2>Tezkor amallar</h2><p>Kerakli bo‘limga bir bosishda o‘t</p></div></div><Quick icon={Plus} title="Yangi so‘z qo‘shish" sub="Ustoz bergan so‘zlar" onClick={()=>setPage('words')}/><Quick icon={Layers3} title="Kartochkalarni takrorlash" sub="Yodlash mashqi" onClick={()=>setPage('review')}/><Quick icon={BrainCircuit} title="AI ustoz bilan ishlash" sub="Savol ber yoki mashq tuz" onClick={()=>setPage('ai')}/></div></section>
        </>}
        {page==='words'&&<><PageTitle kicker="SHAXSIY LUG‘AT" title="Mening so‘zlarim" desc="Ustoz bergan yangi so‘zlarni shu yerga yoz. Lingua ularni tartiblab saqlaydi."/><section className="panel add-word-panel"><div className="panel-head"><div><h2>Yangi so‘z kiritish</h2><p>Har bir so‘zga tarjima va misol qo‘shishing mumkin.</p></div><div className="icon-3d small violet"><Plus/></div></div><form className="word-form" onSubmit={addWord}><label>Inglizcha so‘z<input value={wordEn} onChange={e=>setWordEn(e.target.value)} placeholder="Masalan: remarkable" required/></label><label>O‘zbekcha tarjimasi<input value={wordUz} onChange={e=>setWordUz(e.target.value)} placeholder="Masalan: ajoyib, hayratlanarli" required/></label><label className="wide">Misol gap (ixtiyoriy)<input value={wordExample} onChange={e=>setWordExample(e.target.value)} placeholder="It was a remarkable achievement."/></label><button className="btn primary" disabled={saving}>{saving?<LoaderCircle className="spin" size={16}/>:<Plus size={17}/>} Saqlash</button><button type="button" className="btn secondary" onClick={()=>setShowBulk(v=>!v)}><Layers3 size={16}/> Ko‘p so‘z kiritish</button></form>{showBulk&&<div className="bulk-box"><b>Har qatorga bitta so‘z yoz:</b><p>English — Uzbek — Example (misol ixtiyoriy)</p><textarea value={bulkWords} onChange={e=>setBulkWords(e.target.value)} placeholder={'remarkable — ajoyib\noutlier — noodatiy holat\nconclude — xulosa qilmoq'} rows={5}/><button className="btn primary" onClick={addBulk} disabled={saving}>Barchasini saqlash</button></div>}</section><div className="list-toolbar"><div className="search-field"><Search size={17}/><input value={wordSearch} onChange={e=>setWordSearch(e.target.value)} placeholder="So‘z yoki tarjimani qidir…"/></div><span>{filteredWords.length} ta so‘z</span></div><div className="word-grid">{filteredWords.map(w=><article className="word-card" key={w.id}><div className="word-card-top"><span className={`level ${w.level||'new'}`}>{w.level==='known'?'Yodlangan':w.level==='learning'?'O‘rganilmoqda':'Yangi'}</span><button className="quiet-icon" onClick={()=>removeWord(w.id)} aria-label="O‘chirish"><Trash2 size={16}/></button></div><h3>{w.english}</h3><p className="translation">{w.uzbek}</p>{w.example&&<p className="example">“{w.example}”</p>}<div className="word-card-actions"><button className="sound-action" onClick={()=>speak(w.english)}><Volume2 size={17}/> Eshitish</button><button className="quiet-icon" onClick={()=>{setPage('review');setReviewIndex(0)}}><Layers3 size={17}/></button></div></article>)}{!filteredWords.length&&<Empty title="So‘z topilmadi" text="Birinchi so‘zingni yuqoridagi maydondan qo‘sh."/>}</div></>}
        {page==='review'&&<><PageTitle kicker="ESLAB QOLISH MASHQI" title="So‘zlarni yodlaymiz" desc="Avval inglizcha so‘zni esla. Keyin tarjimani ochib, o‘zingni tekshir."/><div className="review-area">{dueWords.length? <><div className="review-progress"><span>{Math.min(reviewIndex+1,dueWords.length)} / {dueWords.length} so‘z</span><div><i style={{width:`${Math.min((reviewIndex+1)/dueWords.length*100,100)}%`}}/></div></div><div className="review-card"><span className="kicker">{showTranslation?'TARJIMASI':'INGLIZCHA SO‘Z'}</span><h2>{showTranslation?currentReview.uzbek:currentReview.english}</h2>{showTranslation&&currentReview.example&&<p>“{currentReview.example}”</p>}<div className="review-card-actions"><button className="btn secondary" onClick={()=>speak(currentReview.english)}><Volume2 size={18}/> Talaffuz</button><button className="btn primary" onClick={()=>setShowTranslation(v=>!v)}>{showTranslation?'So‘zni ko‘rish':'Tarjimani ko‘rish'} <ChevronRight size={17}/></button></div></div>{showTranslation&&<div className="review-rating"><p>Bu so‘zni qanchalik eslading?</p><button onClick={()=>updateWordLevel(currentReview,'learning')} className="rating-learning"><RotateCcw size={17}/> Yana takrorla</button><button onClick={()=>updateWordLevel(currentReview,'known')} className="rating-known"><CheckCircle2 size={17}/> Bilaman</button></div>}</>:<Empty title="Ajoyib! Hozircha takrorlash kerak emas" text="Yangi so‘z qo‘shganingda ular shu yerda paydo bo‘ladi."/>}</div></>}
        {page==='ai'&&<><PageTitle kicker="SENING AI YORDAMCHING" title="AI ingliz tili ustoz" desc="Tarjima, grammatika, misol gaplar, testlar va so‘z yodlash bo‘yicha yordam ol."/><div className="ai-shell"><div className="ai-top"><div className="icon-3d violet"><BrainCircuit size={26}/></div><div><b>Lingua AI</b><small>{aiStatus||'Shaxsiy o‘quv yordamching'}</small></div><span className="online-dot"/></div><div className="chat-messages">{chat.map((m,i)=><div key={i} className={`chat-row ${m.role==='user'?'mine':''}`}><div className={`chat-avatar ${m.role==='user'?'user-avatar':''}`}>{m.role==='user'?'S':<BrainCircuit size={17}/>}</div><div className="chat-bubble">{m.content}</div></div>)}{aiBusy&&<div className="chat-row"><div className="chat-avatar"><BrainCircuit size={17}/></div><div className="chat-bubble typing"><span/><span/><span/></div></div>}</div><div className="suggestions"><button onClick={()=>setPrompt('Menga quyidagi inglizcha so‘zlarni yodlash uchun usul va mini test tuz: '+words.slice(0,8).map(w=>w.english+' — '+w.uzbek).join(', '))}>So‘zlarimdan test tuz</button><button onClick={()=>setPrompt('Present Simple grammatikasini A2 darajada sodda tushuntir va 5 ta mashq ber.')}>Grammatikani tushuntir</button><button onClick={()=>setPrompt('Menga bugun yodlash uchun 10 ta foydali B1 so‘z ber, tarjimasi va misoli bilan.')}>10 ta yangi so‘z ber</button></div><form className="chat-form" onSubmit={askAI}><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Savolingni shu yerga yoz…" rows={1}/><button className="send-button" disabled={aiBusy||!prompt.trim()}><Send size={19}/></button></form><p className="ai-footnote"><ShieldCheck size={14}/> API kalitlari serverda saqlanadi. AI ishlashi uchun .env sozlanishi kerak.</p></div></>}
        {page==='tasks'&&<><PageTitle kicker="O‘QUV REJANG" title="Vazifalarim" desc="Ustoz bergan uy vazifalari va bajarishing kerak bo‘lgan ishlar."/><form className="task-add" onSubmit={addTask}><input value={newTask} onChange={e=>setNewTask(e.target.value)} placeholder="Masalan: Unit 5 dagi 20 ta so‘zni yodlash…"/><button className="btn primary"><Plus size={17}/> Qo‘shish</button></form><div className="task-stats"><b>{tasks.length} <small>Jami</small></b><b>{pendingTasks} <small>Qolgan</small></b><b>{tasks.length-pendingTasks} <small>Bajarilgan</small></b></div><div className="task-list">{tasks.map(t=><div className={`task-row ${t.done?'is-done':''}`} key={t.id}><button className="check-button" onClick={()=>toggleTask(t)}>{t.done&&<Check size={16}/>}</button><span>{t.title}</span><button className="quiet-icon" onClick={()=>deleteTask(t.id)}><Trash2 size={16}/></button></div>)}{!tasks.length&&<Empty title="Vazifa yo‘q" text="Yuqoridan birinchi vazifangni qo‘sh."/>}</div></>}
        {page==='notes'&&<><PageTitle kicker="SHAXSIY DAFTAR" title="Konspektim" desc="Ustoz tushuntirgan qoidalar, misollar va eslatmalarni shu yerda saqla."/><div className="notes-panel"><div className="notes-head"><div><b>Ingliz tili qaydlarim</b><small>O‘zgarishlar avtomatik saqlanadi</small></div><NotebookPen size={20}/></div><textarea value={note} onChange={e=>saveNote(e.target.value)} placeholder={'Masalan:\nPresent Perfect — have/has + V3\n\nUstoz bergan topshiriq:\n…'}/></div></>}
        {page==='settings'&&<><PageTitle kicker="SHAXSIY SOZLAMALAR" title="Sozlamalar" desc="Lingua ko‘rinishi, ilova o‘rnatish va mavzu sozlamalari."/><div className="panel settings-panel"><h2>Ko‘rinish</h2><p>O‘zingga qulay rang rejimini tanla.</p><div className="theme-options"><button className={theme==='light'?'selected':''} onClick={()=>saveTheme('light')}><Sun size={22}/><b>Light mode</b><small>Yorug‘ ko‘rinish</small></button><button className={theme==='dark'?'selected':''} onClick={()=>saveTheme('dark')}><Moon size={22}/><b>Dark mode</b><small>Qorong‘i ko‘rinish</small></button></div><div className="settings-divider"/><h2>Ilovani o‘rnatish</h2>{isInstalled?<div className="pwa-status"><CheckCircle2 size={18}/><span>Lingua ilovasi qurilmaga o‘rnatilgan.</span></div>:deferredPrompt?<><p>Lingua’ni telefoningiz bosh ekraniga ilova sifatida o‘rnating.</p><button className="btn primary" onClick={installApp}><Download size={17}/> Install Lingua</button></>:<div className="pwa-guide"><div className="pwa-guide-head"><Smartphone size={18}/><b>Qo‘lda o‘rnatish ko‘rsatmasi</b></div><ol><li><b>Android Chrome:</b> yuqori o‘ng burchakdagi <b>⋮</b> menyusini oching va <b>Add to Home screen</b> / <b>Install app</b> ni bosing.</li><li><b>Samsung Internet:</b> pastki <b>☰</b> menyusidan <b>Add page to</b> → <b>Home screen</b> ni tanlang.</li><li><b>iOS Safari:</b> pastdagi <b>Share</b> tugmasini bosib <b>Add to Home Screen</b> ni tanlang.</li></ol></div>}<div className="settings-divider"/><h2>Offline va Internet</h2><p>So‘zlar, yodlash kartochkalari, vazifalar va konspekt internetsiz ishlaydi. AI ustoz bo‘limi uchun internet aloqasi kerak.</p></div></>}
      </div>}
      <nav className="mobile-bottom-nav">{[{id:'home',label:'Asosiy',icon:PanelTop},{id:'words',label:'So‘zlar',icon:BookOpen},{id:'review',label:'Yodlash',icon:Layers3},{id:'ai',label:'AI ustoz',icon:BrainCircuit},{id:'tasks',label:'Vazifa',icon:ListChecks}].map(({id,label,icon:Icon})=><button key={id} className={page===id?'current':''} onClick={()=>setPage(id)}><Icon size={20}/><span>{label}</span></button>)}</nav>
    </main>
  </div>;
}

function Brand(){return <button className="brand" onClick={()=>window.location.reload()}><span className="brand-mark"><BookOpen size={20}/></span><span>lingua<span className="brand-dot">.</span></span></button>}
function Stat({icon:Icon,label,value,tone}){return <div className="stat-card"><div className={`icon-3d ${tone}`}><Icon size={22}/></div><div><small>{label}</small><strong>{value}</strong></div></div>}
function PageTitle({kicker,title,desc}){return <div className="page-heading"><p className="kicker">{kicker}</p><h1>{title}</h1><p className="subtle">{desc}</p></div>}
function Empty({title,text}){return <div className="empty-state"><div className="icon-3d small muted-icon"><BookOpen size={20}/></div><b>{title}</b><p>{text}</p></div>}
function Quick({icon:Icon,title,sub,onClick}){return <button className="quick-action" onClick={onClick}><div className="quick-icon"><Icon size={18}/></div><span><b>{title}</b><small>{sub}</small></span><ChevronRight size={17}/></button>}

createRoot(document.getElementById('root')).render(<App/>);
