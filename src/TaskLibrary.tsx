import { useState } from 'react'
import { isReady, record, type Pack, type Question, type Value } from './data'
import { answered, normalize, type Evidence } from './learning'
import type { Draft, Exam } from './storage'
import { Heading, Empty } from './ui'

const labels = { fresh:'Niezrobione', started:'W trakcie', retry:'Do poprawy', mastered:'Opanowane' }
type Status = keyof typeof labels
const statuses = Object.keys(labels) as Status[]

function complete(q: Question, response: Value) {
  if (!answered(response)) return false
  const fields = Object.keys(record(q.answer)).filter(field=>field !== 'unit' && !(field === 'rock' && record(q.data).prefilled_rock))
  if (fields.length) {
    const values = record(response)
    return fields.every(field=>Object.hasOwn(values,field) && (values[field] === null || answered(values[field])))
  }
  if (record(q.data).pair || q.type === 'ustalanie kolejności' || q.id === 'OG_052_II_P1_Q04_C') {
    return Array.isArray(response) && Array.isArray(q.answer) &&
      q.answer.every((_,index)=>answered(response[index]))
  }
  return true
}

export function taskProgress(packs: Pack[], stats: Evidence, drafts: Draft[], exams: Exam[]) {
  const questions = new Map(packs.flatMap(pack=>pack.questions.map(q=>[q.id,q] as const)))
  const tried = new Set<string>()
  const finished = new Set<string>()
  for (const attempt of stats.ordered) {
    const q = questions.get(attempt.questionId)
    if (!q || !answered(attempt.response)) continue
    tried.add(q.id)
    if (complete(q,attempt.response)) finished.add(q.id)
  }
  const started = new Set(drafts.filter(d => d.hints || Object.values(d.partHints ?? {}).some(Boolean) ||
    Object.values(d.answers).some(answered)).map(d => d.id))
  for (const exam of exams) if (!exam.ended) {
    for (const [id,value] of Object.entries(exam.answers)) if (answered(value)) started.add(id)
  }
  return packs.flatMap(pack => pack.parents.map(parent => {
    const missing = parent.part_ids.find(id => !finished.has(id))
    const status: Status = missing
      ? started.has(parent.id) || parent.part_ids.some(id => started.has(id) || tried.has(id)) ? 'started' : 'fresh'
      : parent.part_ids.every(id => stats.levels.get(id)?.last.score === 1) ? 'mastered' : 'retry'
    return {pack,parent,status,ready:isReady(pack,parent), path:parent.id + (missing && status === 'started' ? '/' + missing : '')}
  }))
}
type Entry = ReturnType<typeof taskProgress>[number]
export function StatusBadge({status}: {status: Status}) {
  return <span className={'task-status '+status}>{labels[status]}</span>
}
function year(pack: Pack) {
  const match = /^OG_(\d+)$/.exec(pack.edition)
  const end = match ? 1974 + Number(match[1]) : 0
  return pack.schoolYear ?? (end > 1974 && end < 2100 ? (end-1)+'/'+end : 'Brak danych')
}
function Summary({entries, compact = false}: {entries: Entry[]; compact?: boolean}) {
  const counts = {fresh:0,started:0,retry:0,mastered:0}
  for (const entry of entries) counts[entry.status]++
  const solved = counts.retry + counts.mastered
  return <div className={'library-summary'+(compact?' compact':'')}>
    <span>Rozwiązane {solved}/{entries.length} · Opanowane {counts.mastered}/{entries.length}</span>
    <div className="library-bars"><progress aria-label="Rozwiązane zadania" value={solved} max={entries.length || 1}/>
    <progress aria-label="Opanowane zadania" value={counts.mastered} max={entries.length || 1}/></div>
    <div className="library-counts">{statuses.map(status => <span key={status} className={'task-status '+status}>{labels[status]} {counts[status]}</span>)}</div>
  </div>
}
export function LibraryActions({entries, queue = true}: {entries: Entry[]; queue?: boolean}) {
  const next = entries.find(e => e.ready && e.status === 'fresh')
  const resume = entries.find(e => e.ready && e.status === 'started')
  return <div className="library-actions">
    {next && queue && <a className="button primary" href={'#/tasks/'+next.path}>Następne niezrobione zadanie</a>}
    {(resume ?? next) && <a className="button secondary" href={'#/tasks/'+(resume ?? next)!.path}>Kontynuuj rozwiązywanie</a>}
    {queue && <a className="button secondary" href="#/tasks/poprawki">Kolejka do poprawy</a>}
  </div>
}
export function TaskLibrary({entries, repair}: {entries: Entry[]; repair: boolean}) {
  const [query,setQuery] = useState('')
  const [schoolYear,setYear] = useState('')
  const [stage,setStage] = useState('')
  const [status,setStatus] = useState('')
  const [opened,setOpened] = useState(new Set<string>())
  const years = [...new Set(entries.map(e=>year(e.pack)))].sort().reverse()
  const stages = [...new Set(entries.map(e=>e.pack.stage))].sort((a,b)=>a-b)
  const editions = new Map<string, Map<number, Map<Pack,Entry[]>>>()
  const matched = new Set<Entry>()
  for (const entry of entries) {
    const {pack,parent} = entry
    const name = [pack.name,pack.edition,year(pack),'etap '+pack.stage,'arkusz '+pack.session,'zadanie '+parent.question_number].join(' ')
    if ((schoolYear && year(pack)!==schoolYear) || (stage && String(pack.stage)!==stage)) continue
    const match = (!query || normalize(name).includes(normalize(query))) && (!(repair || status) || entry.status === (repair ? 'retry' : status))
    const levels = editions.get(pack.edition) ?? new Map()
    const sheets = levels.get(pack.stage) ?? new Map()
    const items = sheets.get(pack) ?? []
    items.push(entry)
    sheets.set(pack,items)
    levels.set(pack.stage,sheets)
    editions.set(pack.edition,levels)
    if (match) matched.add(entry)
  }
  return <>
    <Heading title={repair ? 'Kolejka do poprawy' : 'Zadania olimpijskie'}/>
    <section className="panel padded library-overview">
      <Summary entries={entries}/>
      {repair ? <a href="#/tasks" className="button secondary">Wszystkie arkusze</a> : <LibraryActions entries={entries}/>}
    </section>
    <div className="toolbar library-filters">
      <input aria-label="Szukaj arkusza" placeholder="Szukaj edycji, roku lub zadania" value={query} onChange={e=>setQuery(e.target.value)}/>
      <select aria-label="Rok szkolny" value={schoolYear} onChange={e=>setYear(e.target.value)}><option value="">Wszystkie lata</option>{years.map(y=><option key={y}>{y}</option>)}</select>
      <select aria-label="Etap" value={stage} onChange={e=>setStage(e.target.value)}><option value="">Wszystkie etapy</option>{stages.map(n=><option key={n} value={n}>Etap {n}</option>)}</select>
      {!repair && <select aria-label="Status zadania" value={status} onChange={e=>setStatus(e.target.value)}><option value="">Wszystkie statusy</option>{statuses.map(s=><option key={s} value={s}>{labels[s]}</option>)}</select>}
    </div>
    {!matched.size && <Empty title={repair ? 'Brak zadań do poprawy w tym widoku' : 'Brak pasujących zadań'}/>}
    {[...editions].sort(([a],[b])=>b.localeCompare(a,undefined,{numeric:true})).map(([edition,levels])=>{
      const all = [...levels.values()].flatMap(sheets=>[...sheets.values()].flat())
      if (!all.some(e=>matched.has(e))) return null
      return <section className="panel padded library-edition" key={edition}>
        <h2>{all[0].pack.name} · {year(all[0].pack)}</h2><Summary entries={entries.filter(e=>e.pack.edition===edition)} compact/>
        {[...levels].sort(([a],[b])=>a-b).map(([stage,sheets])=>{
          const visible = [...sheets].filter(([,items])=>items.some(e=>matched.has(e))).sort(([a],[b])=>a.session-b.session)
          if (!visible.length) return null
          return <div key={stage}><h3>Etap {stage}</h3>{visible.map(([pack,items])=>
            <div className="library-sheet" key={pack.id}>
              <details onToggle={event=>{
                const open = event.currentTarget.open
                setOpened(prev=>{const next=new Set(prev);if(open)next.add(pack.id);else next.delete(pack.id);return next})
              }}>
                <summary>Arkusz {pack.session}{pack.selection && <small> · wybór</small>} <small>· {pack.name} · {year(pack)}</small></summary>
                {opened.has(pack.id) && items.filter(e=>matched.has(e)).map(({parent,status,path,ready})=>
                  <a className="study-row" key={parent.id} href={'#/tasks/'+path}><span className="row-copy"><strong>Zadanie {parent.question_number}</strong>{!ready && <small>Wymaga przeglądu</small>}</span><StatusBadge status={status}/></a>
                )}
              </details>
              <Summary entries={items} compact/>
              {!repair && <LibraryActions entries={items} queue={false}/>}
            </div>)}</div>
        })}
      </section>
    })}
  </>
}
