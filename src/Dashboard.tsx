import { ArrowDownRight, ArrowRight, BookOpen, CalendarDays, ChevronRight, Clock3, FileText, History, ListChecks, RotateCcw, Target, TrendingUp } from 'lucide-react'
import type { Catalog, Pack } from './data'
import type { Exam, Settings } from './storage'
import { day, examDays, dateLabel, mastery, mean, percent, plan, priorities, topicLevel, type Evidence } from './learning'
import { Empty, Heading, Jump, Meter, TopicIcon } from './ui'

interface Props { data: Catalog; packs: Pack[]; stats: Evidence; settings: Settings; exams: Exam[]; updateMinutes: (minutes: number) => void }
export function Dashboard({ data, packs, stats, settings, exams, updateMinutes }: Props) {
  const ranked = priorities(data, stats, settings)
  const schedule = plan(ranked, settings.minutes)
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
  const recent = [...stats.ordered].reverse().filter((attempt, index, list) => list.findIndex(a => a.parentId === attempt.parentId && a.at === attempt.at) === index).slice(0, 4)
  return <>
    <Heading title="Centrum nauki" action={<div className="date-pill"><CalendarDays size={16} />{displayedDate}</div>}>Przygotowania do II etapu Olimpiady Geograficznej</Heading>
    <div className="hero-grid">
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-kicker"><span /> REKOMENDACJA NA DZIŚ</div>
          <h2>{first ? first.due ? 'Wróć do tego, co warto utrwalić' : 'Zacznij od najważniejszego tematu' : 'Zapanuj nad swoim planem nauki'}</h2>
          <p>{first?.topic.topic ?? 'Zaimportuj arkusz, aby rozpocząć naukę.'}</p>
          <Jump to={first ? first.due ? '/reviews/' + first.topic.id : '/learn/' + first.topic.id : '/settings'}>{first?.due ? 'Rozpocznij powtórkę' : first ? 'Rozpocznij naukę' : 'Importuj arkusz'}</Jump>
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
        <div className="panel-heading"><div><h2>Plan na dziś</h2><p>Kolejność dopasowana do Twoich wyników</p></div>
          <label className="time-select"><Clock3 size={15} /><select aria-label="Czas nauki na dziś" value={settings.minutes} onChange={event => updateMinutes(Number(event.target.value))}>
            {[...new Set([15, 30, 45, 60, 90, 120, settings.minutes])].sort((a,b) => a-b).map(n => <option value={n} key={n}>{n} min</option>)}
          </select></label>
        </div>
        {schedule.length ? <div className="rows">{schedule.map(({topic, reason, minutes, due}) => <a className="study-row" href={due ? '#/reviews/' + topic.id : '#/learn/' + topic.id} key={topic.id}>
          <TopicIcon department={topic.department} /><div className="row-copy"><strong>{topic.topic}</strong><small>{reason}</small></div><span className="row-time">{minutes} min</span><ChevronRight size={17} />
        </a>)}</div> : <Empty title="Brak tematów w planie" />}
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
            <span className="icon-chip blue"><Clock3 size={18} /></span><div className="row-copy"><strong>Symulacja · {packs.find(p => p.id === e.packId)?.name ?? e.packId}</strong><small>{dateLabel(e.ended!)} · {percent(mean(stats.ordered.filter(a => a.id.startsWith(e.id + ':')).map(a => a.score)))}</small></div><ChevronRight size={17} />
          </a>)}
        </div> : <Empty title="Twoja historia zaczyna się tutaj">Rozwiąż pierwsze zadanie, aby zobaczyć wyniki.</Empty>}
      </section>
      <section className="panel mastery-panel"><div className="panel-heading"><div><h2>Obszary do pracy</h2><p>Tematy o największym priorytecie</p></div><Target size={19} /></div>
        {ranked.slice(0, 3).map(({topic}) => <a className="study-row compact" key={topic.id} href={'#/learn/' + topic.id}><BookOpen size={16} /><div className="row-copy"><strong>{topic.topic}</strong><small>{topicLevel(topic, stats)}</small></div><ChevronRight size={16} /></a>)}
      </section>
    </div>
  </>
}

export function Analytics({ data, packs, stats }: Pick<Props, 'data' | 'packs' | 'stats'>) {
  const attempts = stats.ordered.filter(a => data.questions.has(a.questionId))
  const days = new Map<number, number[]>()
  for (const a of attempts) {
    const date = new Date(a.at).setHours(0, 0, 0, 0)
    const group = days.get(date) ?? []
    group.push(a.score); days.set(date, group)
  }
  const categories = [...new Set([...data.questions.values()].map(x => x.question.type))]
  const errors = [...stats.levels].filter(([id, x]) => x.errors && data.questions.has(id)).sort((a, b) => b[1].errors - a[1].errors)
  const sim = attempts.filter(a => a.mode === 'simulation')
  return <>
    <Heading title="Analityka">Próba: {packs.length} ark. · {data.questions.size} jedn. odpowiedzi · {attempts.length} zapisanych prób</Heading>
    <div className="dashboard-body">
      <section className="panel padded"><h2>Postęp w czasie</h2><p className="muted">Skuteczność dzienna · ostatnie 14 dni</p>
        {days.size ? <div className="activity-chart">{Array.from({ length: 14 }, (_, i) => {
          const date = new Date(stats.now - (13-i) * day).setHours(0, 0, 0, 0)
          const scores = days.get(date)
          return <div key={date} title={dateLabel(date) + ' · ' + (scores ? percent(mean(scores)) + ' · ' + scores.length + ' prób' : 'brak prób')} aria-label={dateLabel(date) + ': ' + (scores ? percent(mean(scores)) : 'brak prób')}><span style={{ height: scores ? Math.max(4, mean(scores) * 100) + '%' : '2px' }}/></div>
        })}</div> : <Empty title="Jeszcze bez historii wyników" />}
      </section>
      <section className="panel padded"><h2>Wyniki według typu zadania</h2><div className="mastery-list">{categories.map(type => {
        const sample = attempts.filter(a => data.questions.get(a.questionId)?.question.type === type)
        const value = mean(sample.map(a => a.score))
        return <div key={type}><div className="meter-label"><span>{type} · {sample.length} prób</span><b>{sample.length ? percent(value) : '—'}</b></div><Meter label={type} value={value} /></div>
      })}</div></section>
      <section className="panel padded"><h2>Tematy w arkuszach</h2><p className="muted">Częstotliwość w próbie {packs.length} ark. Temat może być przypisany do kilku zadań. Dane opisują dostępne arkusze.</p>
        <div className="rows">{[...data.topics].sort((a,b) => b.question_ids.length - a.question_ids.length).map(topic => <a className="study-row compact" key={topic.id} href={'#/learn/' + topic.id}><TopicIcon department={topic.department} /><div className="row-copy"><strong>{topic.topic}</strong><small>{topic.question_ids.length} jedn. · {new Set(topic.question_ids.map(id => data.questions.get(id)?.pack.id).filter(Boolean)).size} ark. · {topicLevel(topic, stats)}</small></div><b>{percent(mastery(topic, stats))}</b></a>)}</div>
      </section>
      <section className="panel padded"><h2>Najczęstsze błędy</h2>
        {errors.length ? <div className="rows">{errors.slice(0, 8).map(([id, x]) => { const {question} = data.questions.get(id)!; return <a className="study-row compact" href={'#/tasks/' + x.last.parentId + '/' + id} key={id}><div className="row-copy"><strong>Zadanie {question.question_number}, {question.subpart_id}</strong><small>{question.prompt}</small></div><b>{x.errors}</b></a> })}</div> : <Empty title="Brak zapisanych błędów" />}
        <h3>Symulacje</h3><p className="muted">{sim.length ? percent(mean(sim.map(a => a.score))) + ' · ' + sim.length + ' ocenionych jednostek' : 'Wyniki pojawią się po zakończeniu symulacji.'}</p>
      </section>
    </div>
  </>
}
