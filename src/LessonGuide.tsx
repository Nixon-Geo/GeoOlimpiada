import { ArrowUpRight, MapPinned } from 'lucide-react'
import { assetUrl, type Pack } from './data'
import guides from './content/lesson-guides.json'
import { lessonMaps } from './content/lesson-maps'
import { Gallery } from './Task'

interface LessonVisual {
  path: string
  title: string
  caption: string
}

interface Guide {
  sections: { title: string; paragraphs: string[]; visual: LessonVisual }[]
  checks: { prompt: string; answer: string }[]
}

export const lessonGuides: Record<string, Guide> = guides

export function ReadingGuide({ guide, topic, pack }: { guide: Guide; topic: string; pack: Pack }) {
  const maps = lessonMaps[topic] ?? []
  const firstMapSection = Math.min(...maps.map(map => map.section))
  const destination = (i: number | 'mapy' | 'sprawdzian') => 'lesson-section-' + i
  function go(id: string) {
    const section = document.getElementById(id)
    section?.focus({ preventScroll: true })
    section?.scrollIntoView({ block: 'start' })
  }
  return <div className="reading-guide">
    <nav className="lesson-contents" aria-label="Spis treści lekcji">
      <h3>W tej lekcji</h3>
      <ol>{guide.sections.map((section,i) => <li key={section.title}><button type="button" onClick={() => go(destination(i))}>{section.title}</button></li>)}</ol>
      <div className="lesson-jumps">
        {!!maps.length && <button className="text-link" type="button" onClick={() => go(destination('mapy'))}><MapPinned size={16}/> Materiały ZPE</button>}
        <button className="text-link" type="button" onClick={() => go(destination('sprawdzian'))}>Sprawdź się</button>
      </div>
    </nav>
    {guide.sections.map((section,i) => {
      const sectionMaps = maps.filter(map => map.section === i)
      const visual = section.visual
      const isZpe = sectionMaps.some(map => map.file && 'zpe/' + map.file === visual.path)
      return <section id={destination(i)} className="guide-section" tabIndex={-1} key={section.title}>
        <h3>{section.title}</h3>
        <p>{section.paragraphs[0]}</p>
        {!isZpe && <figure className="lesson-visual">
          <Gallery items={[{ label:visual.title, path:visual.path, pack }]} />
          <figcaption>{visual.caption}</figcaption>
        </figure>}
        {!!sectionMaps.length && <div className="lesson-maps" id={i === firstMapSection ? destination('mapy') : undefined} tabIndex={-1}>
          {sectionMaps.map(map => <article className="lesson-map" key={map.title}>
            <h4>{map.title}</h4>
            {map.file && <Gallery items={[{ label:map.title, path:'zpe/' + map.file, pack }]} />}
            {map.file && 'zpe/' + map.file === visual.path && <p>{visual.caption}</p>}
            <p><strong>Zadanie.</strong> {map.reading}</p>
            <div className="map-credit">
              {map.credits && <span>{map.credits}</span>}
              {map.file && <a href={assetUrl(pack,'zpe/' + map.file)} target="_blank" rel="noreferrer">Pełny rozmiar</a>}
              <a href={map.source} target="_blank" rel="noreferrer">{map.file ? 'Źródło w ZPE' : 'Otwórz materiał w ZPE (online)'} <ArrowUpRight size={14} /></a>
              {map.license && <a href={'https://creativecommons.org/licenses/by-sa/' + map.license + '/'} target="_blank" rel="noreferrer">CC BY-SA {map.license}</a>}
            </div>
          </article>)}
        </div>}
        {section.paragraphs.slice(1).map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      </section>
    })}
    <section id={destination('sprawdzian')} className="guide-section" tabIndex={-1}>
      <h3>Sprawdź się</h3>
      <div className="guide-checks">{guide.checks.map(check => <div className="lesson-example" key={check.prompt}>
        <p>{check.prompt}</p>
        <details><summary>Pokaż przykładową odpowiedź</summary><p>{check.answer}</p></details>
      </div>)}</div>
    </section>
  </div>
}
