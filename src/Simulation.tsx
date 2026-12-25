import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Clock3, Flag, Play } from 'lucide-react'
import { isReady, packTitle, type Pack } from './data'
import { answered, dateLabel, mean, percent } from './learning'
import { type Attempt, type Exam } from './storage'
import { AnswerLegend, attemptsFor, Exercise, Feedback, missingGrades, questionGroup } from './Task'
import { Empty, Heading, Modal } from './ui'

interface Props {
  packs: Pack[]; exams: Exam[]; attempts: Attempt[]; id?: string;
  update: (exam: Exam, completed?: Attempt[]) => Promise<void>;
}
export function Simulation(props: Props) {
  const { packs, id, update, exams } = props
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)
  const exam = exams.find(e => e.id === id)
  const pack = packs.find(p => p.id === exam?.packId)
  async function start(pack: Pack) {
    setStarting(true); setError('')
    const time = Date.now()
    const limit = pack.review?.duration_minutes
    const exam: Exam = { id: crypto.randomUUID(), packId: pack.id, started: time, answers: {}, flags: [], active: pack.parents[0].id, ...(limit ? { deadline: time + limit * 60_000 } : {}) }
    try { await update(exam); location.hash = '/simulation/' + exam.id }
    catch { setError('Nie można uruchomić symulacji.') }
    finally { setStarting(false) }
  }
  if (id) return exam && pack ? <ExamSession key={exam.id} {...props} exam={exam} pack={pack} /> : <Empty title="Brak symulacji lub pakietu">Przy przywracaniu kopii postępów zaimportuj odpowiadający jej pakiet.</Empty>
  return <><Heading title="Symulacja">Rozwiąż pełny arkusz w jednym podejściu.</Heading>
    <div className="cards-grid">{packs.map(pack => {
      const current = exams.filter(e => e.packId === pack.id && !e.ended).sort((a,b) => b.started - a.started)[0]
      const ready = pack.parents.every(parent => isReady(pack,parent))
      return <section className="panel padded" key={pack.id}><span className="icon-chip mint"><Clock3 size={21}/></span><h2>{pack.name} · część {pack.session}</h2><p className="muted">{pack.parents.length} zadań{pack.selection ? ' · wybór z arkusza' : ''} · {pack.review?.duration_minutes ? pack.review.duration_minutes + ' min' : 'brak oficjalnego limitu w pakiecie'}</p>
        {!ready ? <p className="warning">Arkusz wymaga sprawdzenia materiałów ćwiczeniowych.</p> : current ? <a href={'#/simulation/' + current.id} className="button primary">Wznów symulację <ArrowRight size={17} /></a> : <button disabled={starting} className="button primary" onClick={() => start(pack)}><Play size={16}/> Rozpocznij symulację</button>}
      </section>
    })}</div>
    {error && <p role="alert" className="warning">{error}</p>}
    <section className="panel padded archive"><h2>Wyniki symulacji</h2>{exams.some(e => e.ended) ? exams.filter(e => e.ended).sort((a,b) => b.ended! - a.ended!).map(e => <a key={e.id} className="study-row" href={'#/simulation/' + e.id}><Clock3 size={18}/><div className="row-copy"><strong>{packTitle(packs,e.packId)}</strong><small>{dateLabel(e.ended!)}</small></div><ArrowRight size={17}/></a>) : <Empty title="Brak zakończonych symulacji" />}</section>
  </>
}
function ExamSession({ pack, exam: initial, update, attempts }: Props & { pack: Pack; exam: Exam }) {
  const [exam, setExam] = useState(initial)
  const [confirm, setConfirm] = useState(false)
  const [scores, setScores] = useState<Record<string, number>>({})
  const [now, setNow] = useState(Date.now())
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const latest = useRef(exam)
  const queued = useRef(Promise.resolve())
  const qs = pack.parents.flatMap(parent => questionGroup(pack,parent))
  const parent = pack.parents.find(p => p.id === exam.active) ?? pack.parents[0]
  const index = pack.parents.indexOf(parent)
  const recorded = attempts.filter(a => a.id.startsWith(exam.id + ':'))
  const recordedScores = Object.fromEntries(recorded.map(a => [a.questionId, a.score]))
  const usedScores = recorded.length ? recordedScores : scores
  const allAnswered = qs.filter(q => answered(exam.answers[q.id])).length
  const remaining = exam.deadline === undefined ? undefined : Math.max(0, Math.ceil((exam.deadline-now)/1000))
  function change(partial: Partial<Exam>) {
    const next = { ...latest.current, ...partial }
    latest.current = next; setExam(next)
    const result = queued.current.then(() => update(next))
    queued.current = result.catch(() => { setError('Nie zapisano zmiany w symulacji. Spróbuj ponownie.') })
    return result
  }
  useEffect(() => {
    if (exam.ended || exam.deadline === undefined) return
    const clock = window.setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(clock)
  }, [exam.ended,exam.deadline])
  useEffect(() => {
    if (remaining === 0 && !latest.current.ended) change({ended:latest.current.deadline}).catch(() => undefined)
  }, [remaining])
  async function saveResults() {
    setPending(true)
    try { await queued.current; await update(exam, attemptsFor(qs, exam.answers, scores, { mode:'simulation',at:exam.ended!,examId:exam.id })); setError('') }
    catch { setError('Nie udało się zapisać wyniku.') }
    finally { setPending(false) }
  }
  const position = (i: number) => {
    const next = pack.parents[i]
    if (next) { change({active:next.id}).catch(() => undefined); window.scrollTo(0,0) }
  }
  return <><a href="#/simulation" className="back"><ArrowLeft size={17}/> Wszystkie symulacje</a>
    <Heading title={exam.ended ? 'Wynik symulacji' : 'Symulacja arkusza'} action={!exam.ended && <span className="date-pill"><Clock3 size={17}/>{remaining === undefined ? 'Bez limitu' : Math.floor(remaining/60) + ':' + String(remaining%60).padStart(2,'0')}</span>}>
      {pack.name} · II etap · część {pack.session}
    </Heading>
    {error && <p className="warning" role="alert">{error}</p>}
    {exam.ended ? <div className="stack">
      <section className="panel padded"><h2>{recorded.length ? 'Podsumowanie' : 'Sprawdź i zapisz wynik'}</h2>
        <p>{allAnswered}/{qs.length} uzupełnionych{recorded.length ? ' · ' + percent(mean(recorded.map(a => a.score))) + ' skuteczności' : ' · oceń odpowiedzi otwarte po porównaniu z kluczem'}</p>
        {recorded.length > 0 && (recorded.every(a => a.maxPoints !== undefined) ? <p>{recorded.reduce((sum,a) => sum + a.points!,0)} / {recorded.reduce((sum,a) => sum + a.maxPoints!,0)} pkt</p> : <p className="muted">Pakiet nie podaje pełnej oficjalnej punktacji.</p>)}
        {!recorded.length && <button className="button primary" disabled={pending || missingGrades(qs,exam.answers,scores)} onClick={saveResults}><Check size={17}/> Zapisz wynik</button>}
      </section>
      {pack.parents.map(p => <details className="panel padded" key={p.id} open={!recorded.length || undefined}><summary>Zadanie {p.question_number} {exam.flags.includes(p.id) ? ' · oznaczone' : ''}</summary>
        <details className="checked-sheet simulation-sheet"><summary>Zobacz zaznaczenia w arkuszu</summary><AnswerLegend />
          <Exercise pack={pack} parent={p} questions={questionGroup(pack,p)} answers={exam.answers} locked scores={usedScores} change={() => undefined} />
        </details>
        <Feedback pack={pack} questions={questionGroup(pack,p)} answers={exam.answers} scores={usedScores} setScore={(id,value) => { if (!recorded.length) setScores({...scores,[id]:value}) }} />
      </details>)}
    </div> : <div className="detail-grid practice-grid">
      <section className="panel padded"><h2>Zadanie {parent.question_number}</h2>
        <Exercise key={parent.id} pack={pack} parent={parent} questions={questionGroup(pack,parent)} answers={exam.answers} change={(id,value) => {
          if (exam.deadline !== undefined && Date.now() >= exam.deadline) return
          change({ answers:{...latest.current.answers, [id]:value} }).catch(() => undefined)
        }} hiddenResults />
        <div className="task-actions"><button className="button secondary" disabled={!index} onClick={() => position(index-1)}><ArrowLeft size={16}/> Wstecz</button><button className="button primary" disabled={index >= pack.parents.length-1} onClick={() => position(index+1)}>Dalej <ArrowRight size={16}/></button></div>
      </section>
      <aside className="stack"><section className="panel padded"><h2>Przebieg arkusza</h2><p className="muted">{allAnswered} z {qs.length} odpowiedzi</p><div className="exam-nav">{pack.parents.map((p,i) => <button key={p.id} onClick={() => position(i)} aria-current={p.id===parent.id ? 'step':undefined} aria-label={'Zadanie ' + p.question_number} title={p.part_ids.filter(id => answered(exam.answers[id])).length + '/' + p.part_ids.length}>
        {p.question_number}{exam.flags.includes(p.id) && <Flag size={12}/>}</button>)}</div>
        <button className="button secondary" onClick={() => change({flags:exam.flags.includes(parent.id) ? exam.flags.filter(id => id !== parent.id) : [...exam.flags, parent.id]}).catch(() => undefined)}><Flag size={16}/> {exam.flags.includes(parent.id) ? 'Usuń oznaczenie' : 'Oznacz do sprawdzenia'}</button>
        <button className="button primary" onClick={() => setConfirm(true)}>Zakończ symulację</button>
      </section></aside>
    </div>}
    {confirm && !exam.ended && <Modal title="Zakończyć symulację?" close={() => setConfirm(false)}><p>Masz {allAnswered} z {qs.length} uzupełnionych jednostek. Po zakończeniu zobaczysz klucz i ocenę.</p><div className="task-actions"><button className="button secondary" onClick={() => setConfirm(false)}>Wróć do arkusza</button><button className="button primary" onClick={() => { setConfirm(false); change({ended:Date.now()}).catch(() => undefined); window.scrollTo(0,0) }}>Zakończ i sprawdź</button></div></Modal>}
  </>
}
