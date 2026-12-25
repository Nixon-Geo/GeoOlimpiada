import { TaskLibrary, taskProgress, queueEntries, queuePath, type StudyMode } from './TaskLibrary'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BarChart3, BookOpen, ChevronRight, CircleCheck, UserRound, FileText, House, Map as MapIcon, Menu, Moon, RotateCcw, Settings as Gear, Sun, Timer, WifiOff, X } from 'lucide-react'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-ext-400.css'
import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-ext-500.css'
import '@fontsource/dm-sans/latin-600.css'
import '@fontsource/dm-sans/latin-ext-600.css'
import '@fontsource/dm-sans/latin-700.css'
import '@fontsource/dm-sans/latin-ext-700.css'
import '@fontsource/plus-jakarta-sans/latin-700.css'
import '@fontsource/plus-jakarta-sans/latin-ext-700.css'
import '@fontsource/plus-jakarta-sans/latin-800.css'
import '@fontsource/plus-jakarta-sans/latin-ext-800.css'
import { builtInPacks, catalog, type Pack } from './data'
import { all, defaults, get, persistAttempts, persistPack, put, type Attempt, type Draft, type Exam, type Settings as Preferences } from './storage'
import { evidence } from './learning'
import { Analytics, Dashboard } from './Dashboard'
import { Learn } from './Learn'
import { Practice, Reviews } from './Task'
import { Simulation } from './Simulation'
import { Settings } from './Settings'
import { Empty } from './ui'
import './styles.css'
import { cloud, initializeCloud } from './cloud'
import { syncEvents, validRoute } from './storage'

const Atlas = lazy(() => import('./Atlas'))
const nav = [
  { label:'Centrum nauki', path:'', icon:House }, { label:'Nauka', path:'learn', icon:BookOpen },
  { label:'Zadania olimpijskie',path:'tasks',icon:FileText }, { label:'Powtórki',path:'reviews',icon:RotateCcw },
  { label:'Atlas',path:'atlas',icon:MapIcon }, { label:'Symulacja',path:'simulation',icon:Timer }, { label:'Analityka',path:'analytics',icon:BarChart3 },
]
function readRoute() {
  return location.hash.replace(/^#\/?/, '').split('/').map(segment => { try { return decodeURIComponent(segment) } catch { return segment } })
}
const menuTitle = (page: string) => nav.find(n => n.path===page)?.label ?? (page === 'settings' ? 'Ustawienia' : 'Centrum nauki')

function App() {
  const [,refresh] = useState(0)
  const [revision,setRevision] = useState(0)
  const [route,setRoute] = useState(readRoute)
  const [menu,setMenu] = useState(false)
  const [base,setBase] = useState<Pack[]>([])
  const [imported,setImported] = useState<Pack[]>([])
  const [attempts,setAttempts] = useState<Attempt[]>([])
  const [drafts,setDrafts] = useState<Draft[]>([])
  const [exams,setExams] = useState<Exam[]>([])
  const [settings,setSettings] = useState<Preferences>(defaults)
  const [ready,setReady] = useState(false)
  const [error,setError] = useState('')
  const [online,setOnline] = useState(navigator.onLine)
  const [offlineReady,setOfflineReady] = useState(Boolean(navigator.serviceWorker?.controller))
  const [now,setNow] = useState(Date.now())
  const [page,id,sub,modeParam] = route
  const queueViews = {poprawki:'retry',opanowane:'mastered',niezrobione:'fresh'} as const
  const libraryMode = id && Object.hasOwn(queueViews,id) ? queueViews[id as keyof typeof queueViews] : undefined
  const mode: StudyMode | undefined = modeParam === 'fresh' || modeParam === 'retry' || modeParam === 'mastered' ? modeParam : undefined
  const packs = useMemo(() => [...base, ...imported.filter(pack => !hiddenEdition(pack) && !base.some(item => item.id === pack.id))], [base,imported])
  const visibleExams = useMemo(() => exams.filter(exam => packs.some(pack => pack.id === exam.packId)), [exams,packs])
  const data = useMemo(() => catalog(packs), [packs])
  const stats = useMemo(() => evidence(attempts.filter(a => data.questions.has(a.questionId)),now), [attempts,data,now])

  const progress = useMemo(()=>taskProgress(packs,stats,drafts,exams),[packs,stats,drafts,exams])
  useEffect(()=>{
    if (page === '' || (page === 'tasks' && (!id || libraryMode))) void refreshDrafts()
  },[page,id,ready])
  async function refreshDrafts() { setDrafts((await all<Draft | null>('drafts')).filter((d): d is Draft=>!!d)) }

  useEffect(()=>{
    const update = () => refresh(x=>x+1)
    async function remote(event: Event) {
      const ids = (event as CustomEvent<Set<string>>).detail
      const [page,id] = readRoute()
      const current = page === 'tasks' ? 'drafts:' : page === 'simulation' ? 'exams:' : ''
      if ([...ids].some(key=>key.startsWith('attempts:') || key.startsWith('exams:') || key==='settings:settings')) await reload()
      if ([...ids].some(key=>key.startsWith('drafts:'))) await refreshDrafts()
      if (current && id && ids.has(current+encodeURIComponent(id))) setRevision(x=>x+1)
      update()
    }
    syncEvents.addEventListener('status',update)
    syncEvents.addEventListener('remote',remote)
    return ()=>{syncEvents.removeEventListener('status',update); syncEvents.removeEventListener('remote',remote)}
  },[])
  useEffect(()=>{
    if (validRoute(location.hash) && route[1]) void put('settings','resume',location.hash).catch(()=>setError('Nie zapisano miejsca nauki.'))
  },[route])
  async function reload() {
    const [packs,attempts,exams,preferences] = await Promise.all([all<Pack>('packs'),all<Attempt>('attempts'),all<Exam>('exams'),get<Preferences>('settings','settings')])
    setImported(packs);setAttempts(attempts);setExams(exams);setSettings(preferences ?? defaults)
  }
  useEffect(() => {
    Promise.all([builtInPacks().then(setBase),reload()]).then(() => setReady(true)).catch(e => setError(e instanceof Error ? e.message : 'Nie udało się otworzyć aplikacji.'))
  },[])
  useEffect(() => {
    function routeChange() {setRoute(readRoute());setMenu(false);setNow(Date.now());window.scrollTo(0,0)}
    function updateNetwork() {setOnline(navigator.onLine)}
    function cacheLoaded() {setOfflineReady(Boolean(navigator.serviceWorker?.controller))}
    addEventListener('hashchange',routeChange);addEventListener('online',updateNetwork);addEventListener('offline',updateNetwork)
    navigator.serviceWorker?.addEventListener('controllerchange',cacheLoaded)
    const interval = setInterval(() => setNow(Date.now()),60_000)
    return () => {removeEventListener('hashchange',routeChange);removeEventListener('online',updateNetwork);removeEventListener('offline',updateNetwork);navigator.serviceWorker?.removeEventListener('controllerchange',cacheLoaded);clearInterval(interval)}
  },[])
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => document.documentElement.dataset.theme = settings.theme === 'system' ? media.matches ? 'dark' : 'light' : settings.theme
    update();media.addEventListener('change',update)
    return () => media.removeEventListener('change',update)
  },[settings.theme])
  useEffect(() => {document.title = 'GeoOlympiad — ' + menuTitle(page)},[page])

  async function changeSettings(s: Preferences) {await put('settings','settings',s);setSettings(s)}
  function mergeAttempts(items: Attempt[]) {setAttempts(list => { const merged = new Map(list.map(a => [a.id,a])); items.forEach(a => merged.set(a.id,a)); return [...merged.values()] });setNow(Date.now())}
  async function savePractice(items: Attempt[], draft: string) {await persistAttempts(items,draft);mergeAttempts(items);setDrafts(list=>list.filter(d=>d.id!==draft))}
  async function changeExam(exam: Exam, completed?: Attempt[]) {
    if (completed) {await persistAttempts(completed,undefined,exam);mergeAttempts(completed)}
    else await put('exams',exam.id,exam)
    setExams(list => [...list.filter(e => e.id!==exam.id),exam])
  }
  async function addPack(pack: Pack) {
    if (hiddenEdition(pack)) throw Error('Starsze arkusze są tymczasowo wyłączone na czas weryfikacji.')
    if (packs.some(p => p.id===pack.id)) throw Error('Ten arkusz jest już w bibliotece. Zachowano materiały i postępy.')
    const parentIds = new Set(packs.flatMap(p => p.parents.map(x => x.id)))
    if (pack.parents.some(p => parentIds.has(p.id)) || pack.questions.some(q => data.questions.has(q.id))) throw Error('Identyfikatory zadań kolidują z innym pakietem.')
    try {await persistPack(pack)}
    catch (e) { if (e instanceof DOMException && e.name === 'ConstraintError') throw Error('Ten arkusz jest już w bibliotece.');throw e }
    setImported(list => [...list,pack])
  }
  const link = (path: string,label: string,Icon: typeof House) => <a key={path} href={'#/' + path} aria-label={label} title={label} aria-current={page===path?'page':undefined} className={'nav-link' + (page===path?' active':'')}><Icon size={19} strokeWidth={1.85}/><span>{label}</span>{page===path&&<span className="nav-indicator"/>}</a>
  function content() {
    if (error) return <div className="notice warning" role="alert">{error}</div>
    if (!ready) return <Empty title="Wczytywanie materiałów…" />
    switch(page) {
      case 'learn': return <Learn key={id ?? 'learn'} data={data} packs={packs} stats={stats} id={id}/>
      case 'tasks': {
        if (!id || libraryMode) return <TaskLibrary key={id} entries={progress} mode={libraryMode}/>
        const pack = packs.find(p => p.parents.some(parent => parent.id===id))
        const parent = pack?.parents.find(p => p.id===id)
        const next = queueEntries(progress,mode ?? 'fresh').find(e=>e.parent.id!==id)
        const nextHref = next && queuePath(next,mode ?? 'fresh',mode === 'retry' ? next.errors[0] : undefined)
        return pack && parent ? <Practice key={id + ':' + sub + ':' + mode + ':' + revision} pack={pack} parent={parent} questionId={sub} data={data} status={progress.find(e=>e.parent.id===id)!.status} nextHref={nextHref} autoSave={!!mode} onSave={savePractice}/> : <Empty title="Brak takiego zadania" />
      }
      case 'reviews': return <Reviews data={data} stats={stats} topic={id}/>
      case 'simulation': return <Simulation key={revision} packs={packs} exams={visibleExams} attempts={attempts} id={id} update={changeExam}/>
      case 'atlas': return <Suspense fallback={<Empty title="Ładowanie atlasu…" />}><Atlas data={data} key={id ?? 'atlas'} initial={id}/></Suspense>
      case 'analytics': return <Analytics data={data} packs={packs} stats={stats}/>
      case 'settings': return <Settings key={settings.minutes + settings.date} preferences={settings} change={changeSettings} packs={packs} add={addPack} reload={reload}/>
      default: return <Dashboard progress={progress} data={data} packs={packs} stats={stats} settings={settings} exams={visibleExams} updateMinutes={minutes=>changeSettings({...settings,minutes}).catch(()=>setError('Nie zapisano czasu nauki.'))}/>
    }
  }
  return <div className={'app-shell' + (id && ['tasks','simulation'].includes(page) ? ' exercise-shell' : '')}>
    <a className="skip" href="#main-content" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus()}}>Pomiń nawigację</a>
    {menu && <button className="mobile-backdrop" onClick={()=>setMenu(false)} aria-label="Zamknij menu"/>}
    <aside id="navigation" className={'sidebar' + (menu?' menu-open':'')}>
      <a href="#/" className="brand" aria-label="GeoOlympiad — centrum nauki" title="Centrum nauki"><img className="brand-mark" src={import.meta.env.BASE_URL + 'summit.svg'} alt=""/><span><strong><span>Geo</span>Olympiad</strong></span></a>
      <button className="icon-button mobile-close" onClick={()=>setMenu(false)} aria-label="Zamknij nawigację"><X size={20}/></button>
      <nav aria-label="Główna nawigacja">
        <div className="nav-label">PRZYGOTOWANIA</div>
        {nav.slice(0,4).map(n=>link(n.path,n.label,n.icon))}
        <div className="nav-label second">NARZĘDZIA</div>
        {nav.slice(4).map(n=>link(n.path,n.label,n.icon))}
      </nav>
      <div className="sidebar-bottom">
        {link('settings','Ustawienia',Gear)}
        <a href="#/settings" className="local-profile"><span className="profile-icon"><UserRound size={19}/></span><div><strong>Moje konto</strong><small>{cloud.email ? cloud.status : 'Profil lokalny'}</small></div></a>
      </div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="breadcrumbs"><button className="icon-button mobile-menu" onClick={()=>setMenu(true)} aria-expanded={menu} aria-controls="navigation" aria-label="Otwórz menu"><Menu size={23}/></button><span>Pracownia</span><ChevronRight size={14}/><strong>{menuTitle(page)}</strong></div>
        <div className="header-actions"><a href="#/settings" title="Konto i synchronizacja" className="status-pill">{online?<CircleCheck size={15}/>:<WifiOff size={15}/>}<span>{online ? cloud.status : offlineReady ? 'Tryb offline' : 'Brak połączenia'}</span></a>
          <button className="icon-button theme-toggle" aria-label="Przełącz motyw" onClick={()=>changeSettings({...settings,theme:document.documentElement.dataset.theme==='dark'?'light':'dark'}).catch(()=>setError('Nie zapisano motywu.'))}>{settings.theme==='dark'?<Sun size={19}/>:<Moon size={18}/>}</button></div>
      </header>
      <main id="main-content" className="main" tabIndex={-1}>{content()}</main>
    </div>
  </div>
}
initializeCloud().catch(()=>{ cloud.configured=false }).finally(()=>{
  createRoot(document.getElementById('root')!).render(<App/>)
})
if (import.meta.env.PROD && import.meta.env.MODE !== 'private-preview' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(error => console.error('Rejestracja trybu offline',error))
}

function hiddenEdition(pack: Pack) {
  const match = /^OG_(\d+)$/.exec(pack.edition)
  return match && Number(match[1]) < 51
}
