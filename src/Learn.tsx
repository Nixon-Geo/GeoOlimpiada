import { Transfer } from './Transfer'
import { useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, MapPinned, Search } from 'lucide-react'
import type { Catalog, Pack } from './data'
import { assetUrl, atlasTopics } from './data'
import type { Evidence } from './learning'
import { mastery, percent, topicLevel } from './learning'
import { Empty, Heading, Jump, Meter, TopicIcon } from './ui'
import { Gallery } from './Task'
import { lessonGuides, ReadingGuide } from './LessonGuide'

export function Learn({ data, packs, stats, id }: { data: Catalog; packs: Pack[]; stats: Evidence; id?: string }) {
  const [query, setQuery] = useState('')
  const [department, setDepartment] = useState('')
  const topic = data.topics.find(t => t.id === id)
  const departments = [...new Set(data.topics.map(t => t.department))]
  if (!id) {
    const matches = data.topics.filter(t => (!department || t.department === department) && [t.department, t.topic, t.theme, ...t.concepts].join(' ').toLowerCase().includes(query.toLowerCase()))
    return <>
      <Heading title="Nauka">Opracowania tematyczne oparte na zadaniach olimpijskich.</Heading>
      <div className="toolbar"><label className="search"><Search size={18} /><input placeholder="Szukaj tematu lub pojęcia…" aria-label="Szukaj tematu" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <select aria-label="Dział geografii" value={department} onChange={e => setDepartment(e.target.value)}><option value="">Wszystkie działy</option>{departments.map(d => <option key={d}>{d}</option>)}</select></div>
      {!matches.length && <Empty title="Brak pasujących tematów" />}
      {departments.map(d => {
        const group = matches.filter(t => t.department === d)
        return group.length > 0 && <section className="department" key={d}><h2>{d}</h2><div className="cards-grid">{group.map(t => <a className="panel topic-card" href={'#/learn/' + t.id} key={t.id}>
          <TopicIcon department={d} /><small>{t.theme}</small><h3>{t.topic}</h3><p>{t.concepts.join(' · ')}</p>
          <div className="meter-label"><span>{topicLevel(t, stats)}</span><b>{percent(mastery(t, stats))}</b></div><Meter label={t.topic} value={mastery(t, stats)} />
        </a>)}</div></section>
      })}
    </>
  }
  if (!topic) return <Empty title="Nie znaleziono tematu" />
  const lessons = packs.flatMap(pack => pack.lessons.filter(l => l.topic_id === id).map(lesson => ({ pack, lesson })))
  const exercises = topic.question_ids.flatMap(questionId => data.questions.get(questionId) ?? [])
  const ready = exercises.filter(({question}) => question.answer !== null && data.available.has(question.parent_id))
  const first = ready.sort((a,b) => {
    const readiness = mastery(topic,stats)
    const priority = ({question}: typeof a) => {
      const known = stats.levels.get(question.id)
      return (known ? known.due <= stats.now ? 8 : 0 : 5) + (readiness >= 0.6 ? question.difficulty : 6 - question.difficulty)
    }
    return priority(b) - priority(a)
  })[0]
  const illustrations = [...new Map(exercises.flatMap(({question, pack}) => question.illustrations.map(art => [pack.id + art.path, { art, pack }] as const))).values()]
  return <>
    <a className="back" href="#/learn"><ArrowLeft size={17} /> Wszystkie tematy</a>
    <Heading title={topic.topic}>{topic.department} / {topic.theme}</Heading>
    <div className="detail-grid">
      <div className="stack">
        {lessons.length ? lessons.map(({pack, lesson}) => {
          const guide = pack.base ? lessonGuides[id] : undefined
          return <article className="panel padded lesson" key={pack.id + lesson.id}>
          <div className="eyebrow">{pack.name}</div><h2>Jak to działa?</h2>
          {guide ? <ReadingGuide guide={guide} topic={id} pack={pack} /> : <>
            <p>{lesson.content}</p>
            {lesson.worked_example && <div className="lesson-example"><h3>{lesson.worked_example.title}</h3><p>{lesson.worked_example.text}</p></div>}
          </>}
          <h3>Pojęcia</h3><div className="tags">{lesson.concepts.map(c => <span key={c}>{c}</span>)}</div>
          <h3>Umiejętności</h3><ul>{lesson.skills.map(s => <li key={s}>{s}</li>)}</ul>
          {!!lesson.recommended_extensions.length && <><h3>Do pogłębienia</h3><ul>{lesson.recommended_extensions.map(s => <li key={s}>{s}</li>)}</ul></>}
          <small className="muted">Opracowanie dydaktyczne · {lesson.verification_status === 'source_aligned_not_externally_verified' ? 'zgodne z kluczem, bez niezależnej weryfikacji' : lesson.verification_status}</small>
        </article>
        }) : <article className="panel padded lesson"><h2>Jak to działa?</h2><p>{topic.lesson || 'Pakiet nie zawiera opracowania tego tematu.'}</p></article>}
        <Transfer topics={[topic.id]}/>
        {illustrations.length > 0 && <section className="panel padded"><h2>Materiały z arkusza</h2><Gallery items={illustrations.flatMap(({art, pack}) => {
          const path = pack.review?.assets[art.path]
          return path ? [{ label: art.description, path, pack }] : []
        })} /></section>}
        <section className="panel padded"><h2>Sprawdź zrozumienie</h2><p className="muted">Zastosuj materiał w oryginalnym zadaniu. Po odpowiedzi sprawdzisz wynik i wyjaśnienie.</p>
          {first && <Jump to={'/tasks/' + first.question.parent_id + '/' + first.question.id}>Przejdź do zadania</Jump>}
          <div className="rows">{[...new Map(exercises.map(x => [x.question.parent_id,x])).values()].map(({question, pack}) => <a key={question.parent_id} className="study-row compact" href={'#/tasks/' + question.parent_id}><BookOpen size={17} /><div className="row-copy"><strong>Zadanie {question.question_number}</strong><small>{pack.name} · str. {question.pdf_page}</small></div><ArrowRight size={16} /></a>)}</div>
        </section>
      </div>
      <aside className="stack">
        <section className="panel padded"><h2>Opanowanie</h2><p>{topicLevel(topic, stats)}</p><Meter value={mastery(topic, stats)} label={topic.topic} /><p className="muted">{percent(mastery(topic, stats))} · {topic.question_ids.length} jedn. odpowiedzi</p></section>
        {topic.related_topic_ids.some(id => data.topics.some(t => t.id === id)) && <section className="panel padded"><h2>Powiązane tematy</h2>{topic.related_topic_ids.flatMap(id => data.topics.find(t => t.id === id) ?? []).map(t => <a className="study-row compact" key={t.id} href={'#/learn/' + t.id}><div className="row-copy"><strong>{t.topic}</strong></div><ArrowRight size={16} /></a>)}</section>}
        {atlasTopics[topic.id] && <a className="panel padded atlas-link" href={'#/atlas/' + encodeURIComponent(atlasTopics[topic.id])}><MapPinned size={20} /> Otwórz w atlasie <ArrowRight size={16} /></a>}
      </aside>
    </div>
  </>
}
export function SourceLink({ pack, path, children }: { pack: Pack; path: string; children: string }) {
  const open = () => {
    const url = assetUrl(pack, path)
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer')
      if (!pack.base) window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    }
  }
  return <button className="button secondary" onClick={open} disabled={!pack.base && !pack.assets[path]}>{children}</button>
}
