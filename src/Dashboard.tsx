import { LibraryActions, taskProgress } from './TaskLibrary'
import { ArrowDownRight, ArrowRight, BookOpen, CalendarDays, ChevronRight, Clock3, FileText, History, ListChecks, RotateCcw, Target, TrendingUp } from 'lucide-react'
import { packTitle, type Catalog, type Pack } from './data'
import type { Exam, Settings } from './storage'
import { answered, confirmed, skill, examDays, dateLabel, mastery, mean, percent, plan, priorities, topicLevel, type Evidence } from './learning'
import { Empty, Heading, Jump, Meter, TopicIcon } from './ui'

interface Props { progress: ReturnType<typeof taskProgress>; data: Catalog; packs: Pack[]; stats: Evidence; settings: Settings; exams: Exam[]; updateMinutes: (minutes: number) => void }
export function Dashboard({ data, packs, progress, stats, settings, exams, updateMinutes }: Props) {
  const pending = progress.find(e=>e.ready && e.status === 'fresh') ?? progress.find(e=>e.ready && e.status === 'started')
  const unfinished = new Set(progress.filter(e=>e.status === 'fresh' || e.status === 'started').map(e=>e.parent.id))
  const ranked = priorities(data, stats, settings).filter(item=>!pending || unfinished.has(item.question.parent_id))
  const {schedule,done,goal} = plan(ranked, settings.minutes, stats)
  const gaps = weaknesses(data,stats).slice(0,3)
  const first = schedule[0]
  const studied = new Set([...stats.levels.values()].map(item => item.last.parentId))
  const total = packs.reduce((value, pack) => value + pack.parents.length, 0)
  const overall = mean(data.topics.map(topic => mastery(topic, stats)))
  const values = [
    { icon: TrendingUp, title: 'Opanowanie materiału', value: percent(overall), hint: 'Na podstawie wyników zadań', className: 'mint' },
    { icon: FileText, title: 'Ćwiczone zadania', value: studied.size, extra: ' / ' + total, hint: stats.levels.size + ' z ' + data.questions.size + ' jedn. odpowiedzi', className: 'blue' },
    { icon: Target, title: 'Skuteczność', value: stats.ordered.length ? percent(mean(stats.ordered.map(a => a.score))) : '—', hint: stats.ordered.length ? stats.ordered.length + ' zapisanych prób' : 'Pojawi się po pierwszej próbie', className: 'lilac' },
    { icon: RotateCcw, title: 'Do powtórki', value: stats.due.length, hint: stats.due.length ? 'Jednostki do przećwiczenia' : 'Brak zaległych powtórek', className: 'amber' },
  ]
  const displayedDate = new Intl.DateTimeFormat('pl', { weekday: 'long', month: 'long', day: 'numeric' }).format(stats.now)
  const recent = []
  const sessions = new Set<string>()
  for (let i = stats.ordered.length - 1; i >= 0 && recent.length < 4; i--) {
    const attempt = stats.ordered[i]
    const key = attempt.parentId + ':' + attempt.at
    if (attempt.mode === 'simulation' || sessions.has(key)) continue
    sessions.add(key)
    recent.push(attempt)
  }
  return <>
    <Heading title="Centrum nauki" action={<div className="date-pill"><CalendarDays size={16} />{displayedDate}</div>}>Przygotowania do II etapu Olimpiady Geograficznej</Heading>
    <div className="hero-grid">
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-kicker"><span /> REKOMENDACJA NA DZIŚ</div>
          {pending ? <><h2>Rozwiąż oryginalne arkusze</h2><LibraryActions entries={progress}/></> : <><h2>{first ? first.due ? 'Sprawdź, co pamiętasz' : 'Spróbuj rozwiązać zadanie' : done >= goal ? 'Plan na dziś wykonany' : 'Czas na przerwę'}</h2>
          <p>{first ? first.topic.topic + ' · ' + first.reason : 'Kolejne powtórki pojawią się w swoim terminie.'}</p>
          <Jump to={first?.path ?? '/analytics'}>{first?.due ? 'Rozpocznij powtórkę' : first ? 'Rozpocznij naukę' : 'Zobacz postępy'}</Jump></>}
        </div>
      </section>
      <section className="countdown panel"><span className="icon-chip mint"><CalendarDays size={20} /></span>
        <div className="countdown-label">DO II ETAPU</div>
        <div className="count-num">{examDays(settings, stats.now)} <small>dni</small></div>
        <p>{settings.date ? dateLabel(new Date(settings.date + 'T12:00:00').getTime()) : 'Luty 2027 · orientacyjnie'}</p>
        <a href="#/settings">Ustaw datę etapu <ChevronRight size={15} /></a>
      </section>
    </div>
    <div className="stats-grid">
      {values.map(({icon: Icon, title, value, extra, hint, className}) => <section className="stat panel" key={title}>
        <div className="stat-title"><span className={'icon-chip ' + className}><Icon size={17} strokeWidth={2} /></span><span>{title}</span></div>
        <div className="stat-number">{value}<small>{extra}</small></div><div className="stat-hint">{hint}</div>
      </section>)}
    </div>
    <div className="dashboard-body">
      <section className="panel plan-panel">
        <div className="panel-heading"><div><h2>Plan na dziś</h2><p>Wykonano {done} z {goal} · do planu liczy się pierwszy zapisany podpunkt każdego zadania.</p></div>
          <label className="time-select"><Clock3 size={15} /><select aria-label="Czas nauki na dziś" value={settings.minutes} onChange={event => updateMinutes(Number(event.target.value))}>
            {[...new Set([15, 30, 45, 60, 90, 120, settings.minutes])].sort((a,b) => a-b).map(n => <option value={n} key={n}>{n} min</option>)}
          </select></label>
        </div>
        {schedule.length ? <div className="rows">{schedule.map(({topic, question, pack, reason, minutes, skill, path, departmentCount}) => <a className="study-row" href={'#' + path} key={question.id}>
          <TopicIcon department={topic.department} /><div className="row-copy"><strong>{topic.topic}</strong><small>{reason} · {skill}</small><small>{topic.department} · dział w {departmentCount} z {packs.length} ark.</small><small>{pack.name} · cz. {pack.session} · zad. {question.question_number}, {question.subpart_id}</small></div><span className="row-time">{minutes} min</span><ChevronRight size={17} />
        </a>)}</div> : <Empty title={done >= goal ? "Plan na dziś wykonany" : "Brak kolejnych zadań na dziś"} />}
      </section>
      <section className="panel mastery-panel">
        <div className="panel-heading"><div><h2>Opanowanie działów</h2><p>Postęp na podstawie prób</p></div><a className="icon-button" href="#/analytics" aria-label="Otwórz analizę opanowania"><ArrowDownRight size={18} /></a></div>
        <div className="mastery-list">{[...new Set(data.topics.map(t => t.department))].map(department => {
          const value = mean(data.topics.filter(t => t.department === department).map(t => mastery(t, stats)))
          return <div key={department}><div className="meter-label"><span>{department}</span><b>{percent(value)}</b></div><Meter value={value} label={department} /></div>
        })}</div>
        <a className="text-link" href="#/analytics">Zobacz pełną analizę <ArrowRight size={15} /></a>
      </section>
      <section className="panel plan-panel">
        <div className="panel-heading"><div><h2>Ostatnia aktywność</h2><p>Ćwiczenia i zakończone symulacje</p></div><History size={19} /></div>
        {recent.length || exams.some(exam => exam.ended) ? <div className="rows">
          {recent.map(a => { const item = data.questions.get(a.questionId); return item && <a className="study-row" key={a.id} href={'#/tasks/' + a.parentId}>
            <span className="icon-chip mint"><ListChecks size={18} /></span><div className="row-copy"><strong>Zadanie {item.question.question_number} · {item.pack.name}</strong><small>{dateLabel(a.at)} · {a.mode === 'simulation' ? 'Symulacja' : 'Ćwiczenie'}</small></div><ChevronRight size={17} />
          </a> })}
          {exams.filter(e => e.ended).sort((a,b) => b.ended! - a.ended!).slice(0, 3).map(e => <a className="study-row" href={'#/simulation/' + e.id} key={e.id}>
            <span className="icon-chip blue"><Clock3 size={18} /></span><div className="row-copy"><strong>Symulacja · {packTitle(packs,e.packId)}</strong><small>{dateLabel(e.ended!)} · {percent(mean(stats.ordered.filter(a => a.id.startsWith(e.id + ':')).map(a => a.score)))}</small></div><ChevronRight size={17} />
          </a>)}
        </div> : <Empty title="Twoja historia zaczyna się tutaj">Rozwiąż pierwsze zadanie, aby zobaczyć wyniki.</Empty>}
      </section>
      <section className="panel mastery-panel"><div className="panel-heading"><div><h2>Obszary do pracy</h2><p>Najsłabsze spośród ćwiczonych tematów</p></div><Target size={19} /></div>
        {!gaps.length && <p className="muted">Po zapisaniu prób zobaczysz tu tematy wymagające pracy.</p>}
        {gaps.map(({topic}) => <a className="study-row compact" key={topic.id} href={'#/learn/' + topic.id}><BookOpen size={16} /><div className="row-copy"><strong>{topic.topic}</strong><small>{topicLevel(topic, stats)}</small></div><ChevronRight size={16} /></a>)}
      </section>
    </div>
  </>
}

function weaknesses(data: Catalog, stats: Evidence) {
  return data.topics.map(topic => ({
    topic, value: mastery(topic,stats),
    seen: topic.question_ids.some(id => stats.levels.has(id))
  })).filter(item => item.seen && item.value < 0.9).sort((a,b) => a.value-b.value)
}

function Readiness({data,stats}: Pick<Props,'data'|'stats'>) {
  const questions = [...data.questions.values()].map(item => item.question)
  const groups = [...new Set(questions.map(skill))]
  const delayed = [...stats.levels.values()].filter(item => item.delayed)
  const retained = questions.filter(q => confirmed(stats,q.id)).length
  const issues = [
    {label:'Brak odpowiedzi',test:(a: typeof stats.ordered[number]) => !answered(a.response)},
    {label:'Częściowa odpowiedź',test:(a: typeof stats.ordered[number]) => a.score > 0 && a.score < 1},
    {label:'Błędna odpowiedź',test:(a: typeof stats.ordered[number]) => answered(a.response) && a.score === 0},
    {label:'Poprawnie z pomocą',test:(a: typeof stats.ordered[number]) => a.score === 1 && a.hints > 0},
  ]
  return <>
    <section className="panel padded"><h2>Gotowość w zakresie arkuszy</h2>
      <p><strong>{retained} z {questions.length} podpunktów</strong> potwierdzonych samodzielnie po co najmniej 20 godzinach, przed terminem kolejnej powtórki.</p>
      <p className="muted">Sprawdzono po przerwie {delayed.length} podpunktów. To przybliżenie dla dostępnych zadań. Powtarzanie tych samych pytań i samoocena ograniczają możliwość przewidywania wyniku II etapu.</p>
      <div className="mastery-list">{groups.map(group => {
        const sample = questions.filter(q => skill(q) === group)
        const count = sample.filter(q => confirmed(stats,q.id)).length
        const seen = sample.filter(q => stats.levels.has(q.id)).length
        return <div key={group}><div className="meter-label"><span>{group} · ćwiczono {seen}</span><b>{count} / {sample.length}</b></div><Meter label={group} value={count/sample.length}/></div>
      })}</div>
      <small className="muted">Podział według dominującej umiejętności jest orientacyjny.</small>
    </section>
    <section className="panel padded"><h2>Co poprawić</h2><p className="muted">Ostatnia próba każdego podpunktu · {stats.levels.size} ocen</p>
      {issues.map(({label,test}) => {
        const sample = [...stats.levels.values()].filter(item => test(item.last))
        return <details key={label} className="diagnosis"><summary>{label} · {sample.length}</summary>
          {sample.length === 0 && <p>Brak takich prób.</p>}
          {sample.map(({last}) => {
            const {question:q,pack} = data.questions.get(last.questionId)!
            return <a className="study-row compact" key={q.id} href={'#/tasks/'+q.parent_id+'/'+q.id}><div className="row-copy"><strong>{pack.name} · cz. {pack.session} · zad. {q.question_number}, {q.subpart_id}</strong><small>{q.prompt}</small></div><ChevronRight size={16}/></a>
          })}
        </details>
      })}
    </section>
  </>
}

export function Analytics({ data, packs, stats }: Pick<Props, 'data' | 'packs' | 'stats'>) {
  const attempts = stats.ordered.filter(a => data.questions.has(a.questionId))
  const days = new Map<number, number[]>()
  const daily = new Set<string>()
  for (const a of attempts) {
    const date = new Date(a.at).setHours(0, 0, 0, 0)
    const key = date + ':' + a.questionId
    if (daily.has(key)) continue
    daily.add(key)
    if (a.hints) continue
    const group = days.get(date) ?? []
    group.push(a.score); days.set(date, group)
  }
  const categories = [...new Set([...data.questions.values()].map(x => x.question.type))]
  const errors = [...stats.levels].filter(([id, x]) => x.errors && data.questions.has(id)).sort((a, b) => b[1].errors - a[1].errors)
  const topics = data.topics.map(topic => {
    const seen = topic.question_ids.filter(id => stats.levels.has(id)).length
    const sheets = new Set(topic.question_ids.map(id => data.questions.get(id)?.pack.id).filter(Boolean)).size
    return {topic, seen, sheets, value:mastery(topic,stats)}
  }).sort((a,b) => Number(!!b.seen)-Number(!!a.seen) || a.value-b.value || b.sheets-a.sheets)
  const sim = attempts.filter(a => a.mode === 'simulation')
  return <>
    <Heading title="Analityka">Próba: {packs.length} ark. · {data.questions.size} jedn. odpowiedzi · {attempts.length} zapisanych prób</Heading>
    <div className="dashboard-body">
      <Readiness data={data} stats={stats}/>
      <section className="panel padded"><h2>Postęp w czasie</h2><p className="muted">Pierwsza próba dziennie bez pomocy na podpunkt · 14 dni</p>
        {days.size ? <div className="activity-chart">{Array.from({ length: 14 }, (_, i) => {
          const local = new Date(stats.now)
          local.setDate(local.getDate() - 13 + i)
          const date = local.setHours(0,0,0,0)
          const scores = days.get(date)
          return <div key={date} title={dateLabel(date) + ' · ' + (scores ? percent(mean(scores)) + ' · ' + scores.length + ' prób' : 'brak prób')} aria-label={dateLabel(date) + ': ' + (scores ? percent(mean(scores)) : 'brak prób')}><span style={{ height: scores ? Math.max(4, mean(scores) * 100) + '%' : '2px' }}/></div>
        })}</div> : <Empty title="Jeszcze bez historii wyników" />}
      </section>
      <section className="panel padded"><h2>Wyniki według typu zadania</h2><div className="mastery-list">{categories.map(type => {
        const sample = attempts.filter(a => data.questions.get(a.questionId)?.question.type === type)
        const value = mean(sample.map(a => a.score))
        const sources = [...data.questions.values()].filter(item => item.question.type === type)
        return <div key={type}><div className="meter-label"><span>{type} · {new Set(sources.map(item => item.pack.id)).size} ark. · {sources.length} podpunktów · {sample.length} prób</span><b>{sample.length ? percent(value) : '—'}</b></div><Meter label={type} value={value} /></div>
      })}</div></section>
      <section className="panel padded"><h2>Mapa opanowania tematów</h2>
        <p className="muted">Najpierw najsłabsze ćwiczone tematy. Wskaźnik obejmuje wszystkie podpunkty tematu, także pominięte. Próba obejmuje {packs.length} części z {new Set(packs.map(p => p.edition)).size} edycji.</p>
        <div className="rows">{topics.map(({topic,seen,sheets,value}) =>
          <a className="study-row compact" key={topic.id} href={'#/learn/'+topic.id}>
            <TopicIcon department={topic.department}/>
            <div className="row-copy"><strong>{topic.topic}</strong>
              <small>{seen}/{topic.question_ids.length} podpunktów · {sheets} ark. · {topicLevel(topic,stats)}</small>
              {!!seen && <Meter label={topic.topic} value={value}/>}
            </div><b>{seen ? percent(value) : '—'}</b>
          </a>)}</div>
      </section>
      <section className="panel padded"><h2>Historia błędów i pominięć</h2>
        {errors.length ? <div className="rows">{errors.slice(0, 8).map(([id, x]) => { const {question} = data.questions.get(id)!; return <a className="study-row compact" href={'#/tasks/' + x.last.parentId + '/' + id} key={id}><div className="row-copy"><strong>{data.questions.get(id)!.pack.name} · zad. {question.question_number}, {question.subpart_id}</strong><small>{question.prompt}</small></div><b>{x.errors}</b></a> })}</div> : <Empty title="Brak zapisanych błędów" />}
        <h3>Symulacje</h3><p className="muted">{sim.length ? percent(mean(sim.map(a => a.score))) + ' · ' + sim.length + ' ocenionych jednostek' : 'Wyniki pojawią się po zakończeniu symulacji.'}</p>
      </section>
    </div>
  </>
}
