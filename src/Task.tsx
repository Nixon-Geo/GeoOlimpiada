import { optionLabel, readLegend, type Legend } from './answerLabels'
import { StatusBadge } from './TaskLibrary'
import { Transfer } from './Transfer'
import { createContext, Fragment, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, CircleHelp, Lightbulb, MapPinned, Maximize2, X } from 'lucide-react'
import { assetUrl, atlasTopics, isReady, layoutField, record, type Catalog, type LayoutBlock, type Pack, type Parent, type Question, type Value } from './data'
import { answered, dateLabel, matchesResponse, mean, percent, scoreResponse, type Evidence } from './learning'
import { practiceDraft, put, type Attempt, type Draft } from './storage'
import { Empty, Heading, Modal } from './ui'

export type Answers = Record<string, Value>
type Art = { label: string; path: string; pack: Pack }
export function Gallery({ items }: { items: Art[] }) {
  const [images, setImages] = useState<{ label: string; url: string; local: boolean }[]>([])
  const [selected, setSelected] = useState<number>()
  const key = items.map(a => a.pack.id + ':' + a.path).join(',')
  useEffect(() => {
    const images = items.map(a => ({ label: a.label, url: assetUrl(a.pack, a.path), local: !a.pack.base })).filter(a => a.url)
    setImages(images)
    return () => images.filter(a => a.local).forEach(a => URL.revokeObjectURL(a.url))
  }, [key])
  if (!images.length) return null
  return <>
    <div className={'gallery ' + (images.length > 1 ? 'many' : '')}>
      {images.map((image, i) => <button key={image.url} className="figure" type="button" onClick={() => setSelected(i)} aria-label={'Powiększ: ' + image.label}>
        <img src={image.url} alt={image.label} loading="lazy" /><span><span>{image.label}</span><Maximize2 size={16} /></span>
      </button>)}
    </div>
    {selected !== undefined && images[selected] && <Modal title={images[selected].label} close={() => setSelected(undefined)}><img className="zoom-image" src={images[selected].url} alt={images[selected].label} /></Modal>}
  </>
}
type Verdict = 'correct' | 'incorrect' | undefined
function mark(expected: Value | undefined, value: Value | undefined, live: boolean, selected = answered(value)): Verdict {
  if (live && selected) return matchesResponse(expected, value) ? 'correct' : 'incorrect'
}
function indicator(verdict: Verdict) {
  return { 'data-verdict': verdict, 'aria-invalid': verdict === 'incorrect' || undefined,
    title: verdict === 'incorrect' ? 'Niepoprawna odpowiedź' : verdict === 'correct' ? 'Poprawna odpowiedź' : undefined }
}
const AnswerLegendContext = createContext<Legend>(new Map())
function select(label: string, value: Value | undefined, options: Value[], change: (v: Value) => void, verdict?: Verdict, inline = false, q?: Question, field?: string) {
  return <ChoiceSelect {...{label,value,options,change,verdict,inline,q,field}}/>
}
function ChoiceSelect({label,value,options,change,verdict,inline,q,field}: {
  label:string; value?:Value; options:Value[]; change:(value:Value)=>void; verdict?:Verdict; inline?:boolean; q?:Question; field?:string
}) {
  const legend = useContext(AnswerLegendContext)
  const [open,setOpen] = useState(false)
  const items = options.map(v=>[v,optionLabel(v,legend,q,field)] as const)
  const current = items.find(([v])=>v===value)?.[1]
  return <span className="choice-select">
    <select className={inline ? 'inline-choice' : undefined} aria-label={label} {...indicator(verdict)} value={value == null ? '' : String(value)} onChange={event => change(options.find(o => String(o) === event.target.value) ?? '')}>
      <option value="">Wybierz odpowiedź</option>
      {items.map(([v,text]) => <option value={String(v)} key={String(v)}>{text}</option>)}
    </select>
    {items.some(([,text])=>text.length > 32) && <button type="button" className="choice-read" aria-label={'Pokaż pełne warianty · '+label} onClick={()=>setOpen(true)}>…</button>}
    {current && (current !== String(value) || current.length > 32) && <span className="choice-current">{current}</span>}
    {open && <Modal title="Warianty odpowiedzi" close={()=>setOpen(false)}><ul>{items.map(([v,text])=><li key={String(v)}>{text}</li>)}</ul></Modal>}
  </span>
}
function AnswerInput({ label, expected, value, change, live }: {
  label: string; expected?: Value; value?: Value; change: (value: string) => void; live: boolean
}) {
  return <input aria-label={label} type={typeof expected === 'number' ? 'number' : 'text'} {...indicator(mark(expected, value, live))}
    value={String(value ?? '')} onChange={event => change(event.target.value)} />
}
const range = Array.from({ length: 9 }, (_, i) => i + 1)
const labels: Record<string, string> = { rock: 'Nazwa skały', age: 'Wiek', genesis: 'Geneza', height_m: 'Wysokość n.p.m. [m]', value: 'Różnica wysokości [m]', city: 'Miasto' }

function fieldOptions(q: Question, field: string) {
  const values = record(record(q.data).field_options)[field]
  return Array.isArray(values) ? values : undefined
}

function QuestionField({ q, fields, value, set, live, reviewScore }: { q: Question; fields?: Record<string, string>; value: Value | undefined; set: (v: Value) => void; live: boolean; reviewScore?: number }) {
  const legend = useContext(AnswerLegendContext)
  const data = record(q.data)
  const answer = record(q.answer)
  const current = record(value)
  const setField = (key: string, v: Value) => set({ ...current, [key]: v })
  if (q.type === 'tabela wielokrotnego wyboru' && fields) {
    const absence = Object.values(answer).some(v => v === null)
    return <div className="table-scroll"><table className="answer-table check-table responsive-table"><thead><tr><th scope="col">{absence ? 'Forma rzeźby terenu' : 'Geneza'}</th>{range.map(n => <th scope="col" key={n}>{n}</th>)}{absence && <th scope="col">Nie ma na profilu</th>}</tr></thead>
      <tbody>{Object.entries(fields).map(([field, label]) => {
        const picked = Array.isArray(current[field]) ? current[field] as Value[] : []
        return <tr key={field}><th scope="row">{label}</th>{range.map(n => <td key={n} data-label={n}><input type="checkbox" aria-label={label + ' — warstwa ' + n} {...indicator(mark(true, (answer[field] as Value[] | null)?.includes(n) ?? false, live, picked.includes(n)))} checked={picked.includes(n)} onChange={e => setField(field, e.target.checked ? [...picked, n] : picked.filter(v => v !== n))} /></td>)}
          {absence && <td data-label="Nie ma na profilu"><input type="checkbox" aria-label={label + ' — nie ma na profilu'} {...indicator(mark(null, answer[field], live, current[field] === null))} checked={Object.hasOwn(current, field) && current[field] === null} onChange={e => setField(field, e.target.checked ? null : [])} /></td>}</tr>
      })}</tbody></table></div>
  }
  if (data.pair && Array.isArray(q.answer)) {
    const pair = Array.isArray(value) ? value : ['', '']
    const score = live && answered(value) ? scoreResponse(q,value) : undefined
    return <div className="paired-inputs">{[0,1].map(i =>
      <input key={i} aria-label={q.prompt + ' · państwo ' + (i+1)} placeholder={'Państwo ' + (i+1)}
        value={String(pair[i] ?? '')} {...indicator(mark(1, score, live))}
        onChange={event => {
          const next = [...pair]
          next[i] = event.target.value
          set(next)
        }} />)}</div>
  }
  if (Array.isArray(data.options)) {
    if (q.type === 'ustalanie kolejności') {
      return <div className="field-grid">{data.options.map((_, index) => <label key={index}>Pozycja {index + 1}{select('Pozycja ' + (index + 1), Array.isArray(value) ? value[index] : undefined, data.options as Value[], v => {
        const result = Array.isArray(value) ? [...value] : []; result[index] = v; set(result)
      }, mark(Array.isArray(q.answer) ? q.answer[index] : undefined,Array.isArray(value) ? value[index] : undefined,live),false,q)}</label>)}</div>
    }
    if (Array.isArray(q.answer)) return <div className="options">{data.options.map(option => {
      const current = Array.isArray(value) ? value : []
      const checked = current.includes(option)
      const valid = Array.isArray(q.answer) && q.answer.some(answer => matchesResponse(answer,option))
      const verdict = mark(true,valid,live,checked)
      return <label key={String(option)} data-verdict={verdict}><input type="checkbox" aria-label={optionLabel(option,legend,q)} checked={checked} {...indicator(verdict)}
        disabled={!checked && typeof data.selection_count === 'number' && current.length >= data.selection_count}
        onChange={e => set(e.target.checked ? [...current, option] : current.filter(v => v !== option))} />{optionLabel(option,legend,q)}</label>
    })}</div>
    return select(q.prompt, value, data.options, set, mark(q.answer,value,live),false,q)
  }
  if (q.type === 'kartograficzne' && fields === undefined && q.parent_id === 'OG_052_II_P1_Q04') return select(q.prompt, value, ['A','B','C','D'], set, mark(q.answer,value,live),false,q)
  if (q.id === 'OG_052_II_P1_Q04_C') return <div className="field-grid">{[0, 1].map(i => <label key={i}>Warstwa {i + 1}{select('Warstwa ' + (i + 1), Array.isArray(value) ? value[i] : undefined, range, v => {
    const next = Array.isArray(value) ? [...value] : ['', '']; next[i] = v; set(next)
  })}</label>)}</div>
  if (Object.keys(answer).length) return <div className="field-grid">{Object.keys(answer).filter(key => key !== 'unit').map(key => {
    const label = fields?.[key] ?? labels[key] ?? key
    const alternatives = fieldOptions(q,key) ?? (key === 'city' ? Object.keys(record(data.options)) : q.id === 'OG_052_II_P1_Q07_A' ? [...'abcdefgh'] : undefined)
    return <label key={key}>{label}{alternatives?.length ? select(label, current[key], alternatives, v => setField(key,v), mark(answer[key],current[key],live),false,q,key) : <AnswerInput label={label} expected={answer[key]} value={current[key]} change={v => setField(key,v)} live={live} />}</label>
  })}</div>
  if (data.answer_format === 'exact_text') {
    const score = live && answered(value) ? scoreResponse(q, value) : undefined
    return <>
      {typeof data.pattern === 'string' && <div className="word-pattern">{data.pattern}</div>}
      {typeof data.prefill === 'string' && data.prefill && <div>{data.prefill}</div>}
      <input aria-label={q.prompt} inputMode={typeof q.answer === 'number' ? 'decimal' : 'text'}
      {...indicator(score === undefined ? undefined : mark(1, score, true))}
      value={String(value ?? '')} onChange={event => set(event.target.value)} />
    </>
  }
  const verdict = reviewScore === undefined || !answered(value) ? undefined : mark(1, reviewScore, true)
  return <textarea {...indicator(verdict)} value={typeof value === 'string' ? value : ''} onChange={e => set(e.target.value)} rows={3} aria-label={q.prompt} placeholder="Wpisz odpowiedź…" />
}

function RockTable({ questions, answers, change, live }: { questions: Question[]; answers: Answers; change: (id: string, value: Value) => void; live: boolean }) {
  return <div className="table-scroll"><table className="answer-table rock-table responsive-table"><thead>
    <tr>{[1,2,3,4,5].map(n => <th key={n}>{n}</th>)}</tr>
    <tr><th rowSpan={2}>Nazwa wzniesienia</th><th rowSpan={2}>Jednostka geograficzna</th>
      <th colSpan={2}>Główne skały budujące wzniesienie</th><th rowSpan={2}>Geneza lub pozycja geologiczna skał</th></tr>
    <tr><th>nazwa</th><th>wiek</th></tr>
  </thead><tbody>
    {questions.map(q => {
      const data = record(q.data)
      const row = record(answers[q.id])
      return <tr key={q.id} id={q.id}><th scope="row">{String(data.name)}</th><td className="rock-region">{String(data.region)}</td>{['rock','age','genesis'].map(field => <td key={field} data-label={field === 'genesis' ? '5. Geneza lub pozycja geologiczna skał' : (field === 'age' ? '4. Wiek' : '3. Nazwa skały')}>{field === 'rock' && data.prefilled_rock ? <span className="muted">{String(data.prefilled_rock)}</span> : select(String(data.name) + ' — ' + labels[field], row[field], field === 'rock' ? ['bazalty','gipsy','granity','hornfelsy','piaski i gliny','piaskowce i łupki','piaskowce kwarcytowe'] : field === 'age' ? ['P','M','K'] : [...'ABCDEFG'], value => change(q.id, {...row,[field]:value}), mark(record(q.answer)[field],row[field],live),false,q,field)}</td>)}</tr>
    })}
  </tbody></table></div>
}
function formatOriginal(text: string, questions: Question[]) {
  const options = questions.filter(q => q.type === 'wybór z czterech' && Array.isArray(record(q.data).options))
  const parts = text.split(/(\([^()]*\/[^()]*\))/g)
  const matches = new Map<number, Question>()
  const used = new Set<string>()
  parts.forEach((part, i) => {
    if (i % 2 !== 1) return
    const source = part.slice(1,-1).split('/').map(x => x.trim().replace(/\s+/g,' '))
    const q = options.find(q => !used.has(q.id) && JSON.stringify((record(q.data).options as Value[]).map(x => String(x).trim().replace(/\s+/g,' '))) === JSON.stringify(source))
    if (q) { matches.set(i, q); used.add(q.id) }
  })
  return { parts, matches, used }
}
export function questionGroup(pack: Pack, parent: Parent) {
  const items = new Map(pack.questions.filter(q => q.parent_id === parent.id).map(q => [q.id, q]))
  return parent.part_ids.flatMap(id => items.get(id) ?? [])
}
function InlineField({ question: q, field, value, change, live, focusId }: {
  question: Question; field?: string; value?: Value; change: (value: Value) => void; live: boolean; focusId?: string
}) {
  const options = record(q.data).options
  const expected = field === undefined ? q.answer : record(q.answer)[field]
  const current = field === undefined ? value : record(value)[field]
  const write = (next: Value) => change(field === undefined ? next : { ...record(value), [field]: next })
  const className = 'cloze-control' + (q.id === focusId ? ' focus-part' : '')
  if (field !== undefined && Array.isArray(q.answer)) {
    const index = Number(field)
    const previous = Array.isArray(value) ? value : []
    const selected = previous[index]
    const valid = q.answer.some(answer => matchesResponse(answer, selected)) && (index === 0 || !matchesResponse(previous[0], selected))
    return <span id={index === 0 ? q.id : undefined} className={className}>
      {select('Warstwa ' + (index + 1), selected, range, next => {
        const updated = [...previous]; updated[index] = next; change(updated)
      }, mark(true,valid,live,answered(selected)), true)}
    </span>
  }
  const variants = field === undefined ? options : fieldOptions(q,field)
  if (Array.isArray(variants)) return <span id={q.id} className={className}>
    <span className="cloze-number" aria-hidden="true">{q.subpart_id}</span>
    {select(field ? labels[field] ?? field : q.prompt, current, variants, write, mark(expected,current,live), true,q,field)}
  </span>
  if (!field && record(q.data).answer_format === 'exact_text') {
    return <span id={q.id} className={className + ' inline-input'}>
      <QuestionField q={q} value={value} set={change} live={live} />
    </span>
  }
  return <span id={field === 'height_m' ? undefined : q.id} className={className + ' inline-input'}>
    <AnswerInput label={field ? labels[field] ?? field : q.prompt} expected={expected} value={current} change={write}
      live={live && (field !== undefined || record(q.data).answer_format === 'exact_text')} />
  </span>
}

function OptionGroup({ q, value, change, live }: { q: Question; value?: Value; change: (value: Value) => void; live: boolean }) {
  const options = record(q.data).options
  const city = Object.hasOwn(record(q.answer), 'city')
  const current = city ? record(value).city : value
  const expected = city ? record(q.answer).city : q.answer
  const legend = useContext(AnswerLegendContext)
  const alternatives = Array.isArray(options) ? options : city ? Object.keys(record(options)) : [...'ABCD']
  return <div className="choice-group" role="radiogroup" aria-label={q.prompt}>{alternatives.map(option => {
    const label = optionLabel(option,legend,q)
    const checked = matchesResponse(option,current)
    const verdict = mark(expected,option,live,checked)
    return <label key={String(option)} data-verdict={verdict}>
      <input type="radio" name={q.id} value={String(option)} aria-label={label + (city ? ' około ' + String(record(options)[String(option)]) + ' m n.p.m.' : '')} checked={checked} {...indicator(verdict)}
        onChange={() => change(city ? { ...record(value), city: option, height_m: record(options)[String(option)] } : option)} />
      {label}{city && <small> (~{String(record(options)[String(option)])} m n.p.m.)</small>}
    </label>
  })}</div>
}

function Stages({ q, fields, value, change, live }: {
  q: Question; fields: Record<string, string>; value?: Value; change: (value: Value) => void; live: boolean
}) {
  const legend = useContext(AnswerLegendContext)
  return <div className="stage-options">{Object.entries(fields).map(([field,label]) => <div key={field} className="stage-row">
    <strong>{label}</strong>
    <div role="radiogroup" aria-label={label}>{[...'abcdefgh'].map(letter => {
      const checked = record(value)[field] === letter
      const verdict = mark(record(q.answer)[field],letter,live,checked)
      return <label key={letter} data-verdict={verdict}><input type="radio" name={q.id + '-' + field} value={letter} aria-label={label + ' — ' + letter}
        checked={checked} {...indicator(verdict)} onChange={() => change({ ...record(value), [field]:letter })} /><span>{optionLabel(letter,legend,q,field)}</span></label>
    })}</div>
  </div>)}</div>
}

type SheetProps = {
  pack: Pack
  answers: Answers
  change: (id: string, value: Value) => void
  live: boolean
  locked?: boolean
  focusId?: string
  parts: Map<string,Question>
}

function UnionVenn() {
  return <svg viewBox="0 0 360 310" role="img" aria-label="Diagram Venna państw UE">
    <g fill="none" stroke="currentColor" strokeWidth="2.2">
      <circle cx="180" cy="119" r="92" />
      <circle cx="123" cy="205" r="92" strokeDasharray="9 6" />
      <circle cx="237" cy="205" r="92" strokeDasharray="1 5" strokeLinecap="round" />
    </g>
    <g fill="currentColor" textAnchor="middle" dominantBaseline="central" fontSize="18" fontWeight="700">
      <text x="180" y="85">2</text>
      <text x="129" y="155">1</text>
      <text x="231" y="155">2</text>
      <text x="180" y="175">2</text>
      <text x="96" y="228">1</text>
      <text x="180" y="235">1</text>
      <text x="264" y="228">15</text>
    </g>
  </svg>
}

function Diagram({ block, label, pack, parts, answers, change, live, locked, focusId }: SheetProps & {
  block: Extract<LayoutBlock, { diagram: string }>
  label: string
}) {
  const legend = useContext(AnswerLegendContext)
  const [zoom, setZoom] = useState(false)
  const [url, setUrl] = useState('')
  useEffect(() => {
    const src = assetUrl(pack, pack.review!.assets[block.diagram])
    setUrl(src)
    return () => { if (!pack.base) URL.revokeObjectURL(src) }
  }, [pack,block.diagram])
  const venn = pack.base && block.slots[0][0] === 'OG_051_II_P1_Q05_A1'
  function draw(expanded: boolean) {
    return <div className="diagram-scroll"><div className={venn ? 'diagram-board union-venn' : 'diagram-board'}>
      {venn ? <UnionVenn /> : url && <img src={url} alt={label}/>}
      {block.slots.map(([id,x,y,width,option],index) => {
        const q = parts.get(id)!
        const value = answers[id]
        const selected = value === option
        const options = record(q.data).options as Value[]
        const first = block.slots.findIndex(slot => slot[0] === id) === index
        return <span key={index} id={!expanded && first ? id : undefined}
          className={'diagram-slot' + (id === focusId ? ' focus-part' : '')}
          style={{left:x+'%', top:y+'%', width:width+'%'}}>
          {option === undefined
            ? <select aria-label={q.prompt} disabled={locked} value={String(value ?? '')}
                {...indicator(mark(q.answer,value,live))}
                onChange={event => change(id, options.find(v => String(v) === event.target.value) ?? '')}>
                <option value="">{venn ? '?' : '–'}</option>
                {options.map(o => <option key={String(o)} value={String(o)}>{optionLabel(o,legend,q)}</option>)}
              </select>
            : <input type="radio" name={id + (expanded ? '-zoom' : '')} value={option}
                aria-label={q.prompt + ' ' + optionLabel(option,legend,q)} disabled={locked} checked={selected}
                {...indicator(mark(q.answer,option,live,selected))} onChange={()=>change(id,option)}/>}
        </span>
      })}
    </div></div>
  }
  const current = [...new Set(block.slots.map(slot=>slot[0]))].flatMap(id=>{
    const value = answers[id]
    if (value === undefined || !answered(value)) return []
    const q = parts.get(id)!
    const description = optionLabel(value,legend,q)
    return description === String(value) ? [] : [{id,prompt:q.prompt,description}]
  })
  const chosen = current.length > 0 && <ul className="diagram-choices">{current.map(item=><li key={item.id}>
    <strong>{item.prompt}</strong> · {item.description}
  </li>)}</ul>
  return <section className="exercise-fields interactive-diagram">
    {draw(false)}{chosen}
    <button className="button secondary" type="button" onClick={()=>setZoom(true)}><Maximize2 size={16}/>Powiększ · {label}</button>
    {zoom && <Modal title={label} close={()=>setZoom(false)}>{draw(true)}{chosen}</Modal>}
  </section>
}

function ResponseTable({ block, parts, answers, change, live, locked, focusId }: Omit<SheetProps,'pack'> & {
  block: Extract<LayoutBlock, { columns: string[] }>
}) {
  return <fieldset className="exercise-fields sheet-table" disabled={locked}>
    <table className="answer-table">
      <thead><tr>{block.columns.map((title,i) => <th scope="col" key={i}>{title}</th>)}</tr></thead>
      <tbody>{block.body.map((row,i) => <tr key={i}>{row.map((cell,j) => {
        if (!cell.startsWith('@')) return <td key={j} data-label={block.columns[j]}>{cell}</td>
        const id = cell.slice(1)
        return <td key={j} id={id} data-label={block.columns[j]} className={id === focusId ? 'focus-part' : undefined}>
          <QuestionField q={parts.get(id)!} value={answers[id]} set={v=>change(id,v)} live={live} />
        </td>
      })}</tr>)}</tbody>
    </table>
  </fieldset>
}

function ChoiceMatrix({block,parts,answers,change,live,locked,focusId}: Omit<SheetProps,'pack'> & {
  block: Extract<LayoutBlock,{matrix:string[]}>
}) {
  const legend = useContext(AnswerLegendContext)
  const columnName = (code:string) => optionLabel(code,legend,parts.get(block.matrix[0]))
  const count = block.matrix.reduce((sum,id)=>sum+(Array.isArray(answers[id]) ? answers[id].length : 0),0)
  return <fieldset className="exercise-fields" disabled={locked}>
    <table className="answer-table responsive-table check-table"><thead><tr>
      <th scope="col">{block.heading}</th>
      {block.options.map(option=><th key={option} scope="col">{columnName(option)}</th>)}
    </tr></thead><tbody>
      {block.matrix.map(id=>{
        const q = parts.get(id)!
        const current = Array.isArray(answers[id]) ? answers[id] : []
        return <tr id={id} key={id} className={id===focusId?'focus-part':undefined}><th scope="row">{q.prompt}</th>
          {block.options.map(option=>{
            const checked = current.includes(option)
            const verdict = mark(true,Array.isArray(q.answer) && q.answer.includes(option),live,checked)
            return <td key={option} data-label={columnName(option)}><input type="checkbox" checked={checked} value={option} aria-label={columnName(option)}
              disabled={!checked && (count >= block.maxTotal || current.length >= block.maxPerRow)}
              {...indicator(verdict)} onChange={()=>change(id,checked ? current.filter(v=>v!==option) : [...current,option])}/></td>
          })}
        </tr>
      })}
    </tbody></table>
  </fieldset>
}

function ExerciseLayout({ layout, pack, questions, answers, change, live, locked, focusId, scores }: {
  layout: LayoutBlock[]; pack: Pack; questions: Question[]; answers: Answers; change: (id: string, value: Value) => void; live: boolean; locked?: boolean; focusId?: string; scores?: Record<string, number>
}) {
  const parts = new Map(questions.map(q => [q.id,q]))
  const illustrations = new Map(questions.flatMap(q => q.illustrations.map(art => [art.path,art.description] as const)))
  const image = (path: string, label?: string) => <Gallery items={[{label: label ?? illustrations.get(path) ?? 'Materiał zadania', path:pack.review!.assets[path], pack}]} />
  return <div className="exercise-layout">{layout.map((block, index) => {
    if ('diagram' in block) return <Diagram key={index} label={illustrations.get(block.diagram) ?? 'Diagram'}
      {...{block,pack,parts,answers,change,live,locked,focusId}} />
    if ('columns' in block) return <ResponseTable key={index} {...{block,parts,answers,change,live,locked,focusId}} />
    if ('art' in block) return <Fragment key={index}>{image(block.art)}</Fragment>
    if ('matrix' in block) return <ChoiceMatrix key={index} {...{block,parts,answers,change,live,locked,focusId}}/>
    if ('rows' in block) return <fieldset key={index} disabled={locked} className="exercise-fields">
      <table className="answer-table responsive-table matching-table">
        <thead><tr>{block.headers.map((title,i) => <th scope="col" key={i}>{title}</th>)}</tr></thead>
        <tbody>{block.rows.map(id => {
          const q = parts.get(id)!
          const prompt = <th scope="row">{q.prompt}</th>
          return <tr id={id} key={id} className={'layout-response' + (id === focusId ? ' focus-part' : '')}>
            {!block.answerFirst && prompt}
            <td><QuestionField q={q} value={answers[id]} set={v=>change(id,v)} live={live} reviewScore={scores?.[id]} /></td>
            {block.answerFirst && prompt}
          </tr>
        })}</tbody>
      </table>
    </fieldset>
    if ('table' in block) return <fieldset className="exercise-fields" key={index} disabled={locked}><RockTable questions={questions} answers={answers} change={change} live={live} /></fieldset>
    if ('charts' in block) return <div className="chart-options" key={index}>{Object.entries(block.charts).map(([id,path],i) => {
      const q = parts.get(id)!
      return <section className={'chart-option' + (id === focusId ? ' focus-part' : '')} id={id} key={id}>
        <h3>Wykres {i+1}</h3>{image(path, 'Wykres ' + (i+1) + ' — udział zlewisk')}
        <fieldset className="exercise-fields" disabled={locked}><QuestionField q={q} value={answers[id]} set={v=>change(id,v)} live={live} /></fieldset>
      </section>
    })}</div>
    if ('part' in block) {
      const q = parts.get(block.part)!
      const fields = pack.review?.fields[q.id] ?? {}
      const props = {q, value:answers[q.id], live, change:(value: Value) => change(q.id,value)}
      return <fieldset key={index} className={'exercise-fields layout-response' + (q.id === focusId ? ' focus-part' : '')} id={q.id} disabled={locked}>
        {block.kind === 'options' ? <OptionGroup {...props} /> : block.kind === 'stages' ? <Stages {...props} fields={fields} /> :
          <QuestionField q={q} fields={fields} value={props.value} set={props.change} live={live} reviewScore={scores?.[q.id]} />}
      </fieldset>
    }
    const chunks = block.text.split(layoutField)
    return <fieldset key={index} className="exercise-fields layout-text" disabled={locked}><p>{chunks.map((chunk,i) => {
      if (i % 3 === 0) {
        const previous = parts.get(chunks[i-2])
        const followsChoice = previous && !chunks[i-1] && Array.isArray(record(previous.data).options)
        return <Fragment key={i}>{followsChoice && /^[.,;:]/.test(chunk)
          ? <><span className="cloze-punctuation">{chunk[0]}</span>{chunk.slice(1)}</> : chunk}</Fragment>
      }
      if (i % 3 === 2) return null
      const field = chunks[i+1]
      return <InlineField key={i} question={parts.get(chunk)!} field={field} value={answers[chunk]} change={v=>change(chunk,v)}
        live={live} focusId={focusId} />
    })}</p></fieldset>
  })}</div>
}

export function AnswerLegend() {
  return <div className="answer-legend">
    <span data-verdict="correct"><Check size={15} aria-hidden="true" /> Poprawna</span>
    <span data-verdict="incorrect"><X size={15} aria-hidden="true" /> Błędna lub częściowo poprawna</span>
  </div>
}

// The reviewed sheet is 458 × 349 PDF points. Exclude its printed answer boxes.
const networkOrigins = [[35,4],[262,4],[35,176],[262,176]]
function NetworkMaps({ pack, parent, questions, answers, change, hiddenResults, locked, focusId }: Parameters<typeof Exercise>[0]) {
  const [zoom, setZoom] = useState<number>()
  const options = record(questions[0].data).options as string[]
  const path = questions[0].illustrations[0].path
  const url = assetUrl(pack, pack.review!.assets[path])
  function map(index: number) {
    const [x,y] = networkOrigins[index]
    return <span className="network-crop"><img alt={questions[index].prompt} src={url}
      style={{width: 458/192*100+'%', left: -x/192*100+'%', top: -y/170*100+'%'}} /></span>
  }
  function box(q: Question) {
    return <select aria-label={q.prompt} value={String(answers[q.id] ?? '')} disabled={locked}
      {...indicator(mark(q.answer, answers[q.id], Boolean(locked && !hiddenResults)))}
      onChange={event => change(q.id, event.target.value)}>
      <option value="">–</option>
      {options.map(option => <option key={option} value={option} aria-label={option}>{option}</option>)}
    </select>
  }
  const legend = <ul className="network-key">{options.map(option =>
    <li key={option}><b>{option[0]}</b>{option.slice(4)}</li>)}</ul>
  return <div className="exercise-layout">
    <div className="layout-text"><p>{pack.review!.texts[parent.id]}</p></div>
    {legend}
    <div className="network-grid">{questions.map((q,i) =>
      <div id={q.id} key={q.id} className={'network-tile exercise-fields layout-response' + (focusId === q.id ? ' focus-part' : '')}>
        {box(q)}
        <button type="button" aria-label={'Powiększ: '+q.prompt} onClick={()=>setZoom(i)}>
          {map(i)}<Maximize2 size={16}/>
        </button>
      </div>
    )}</div>
    <small className="muted">Źródła map · Geoportal i Gaz-System</small>
    {zoom !== undefined && <Modal title={questions[zoom].prompt} close={()=>setZoom(undefined)}>
      <div className="network-tile exercise-fields">{box(questions[zoom])}{map(zoom)}{answered(answers[questions[zoom].id]) && <span className="network-chosen">{String(answers[questions[zoom].id])}</span>}</div>
      {legend}
    </Modal>}
  </div>
}

export function Exercise({ pack, parent, questions, answers, change, hiddenResults, focusId, locked, scores }: { pack: Pack; parent: Parent; questions: Question[]; answers: Answers; change: (id: string, value: Value) => void; hiddenResults?: boolean; focusId?: string; locked?: boolean; scores?: Record<string, number> }) {
  const textSource = pack.review?.texts[parent.id] ?? ''
  const labels = pack.review?.option_texts?.[parent.id]
  const legend = useMemo(()=>readLegend(textSource,labels),[textSource,labels])
  const [materials,setMaterials] = useState(false)
  if (!isReady(pack, parent)) return <Empty title="Zadanie wymaga przeglądu">Sprawdź polecenie bez klucza i dostępność wszystkich ilustracji w ustawieniach pakietu.</Empty>
  const layout = pack.review?.layouts?.[parent.id]
  const showResults = Boolean(locked && !hiddenResults)
  const source = !hiddenResults && <p className="source-note">Źródło: {pack.name}, etap {pack.stage}, cz. {pack.session}, str. {parent.pdf_pages.join(', ')}</p>
  const art = new Map(questions.flatMap(q=>q.illustrations.map(a=>[a.path,a.description] as const)))
  for (const block of layout ?? []) {
    const images = 'art' in block ? [block.art] : 'diagram' in block ? [block.diagram] : 'charts' in block ? Object.values(block.charts) : []
    for (const path of images) if (!art.has(path)) art.set(path,'Materiał zadania')
  }
  const shortcuts = art.size > 0 && <div className="material-shortcut"><button type="button" className="button secondary" onClick={()=>setMaterials(true)}>Materiały zadania</button>
    {materials && <Modal title="Materiały zadania" close={()=>setMaterials(false)}><Gallery items={[...art].map(([path,label])=>({pack,path:pack.review!.assets[path],label}))}/></Modal>}
  </div>
  const wrap = (sheet: React.ReactNode) => <AnswerLegendContext.Provider value={legend}>{shortcuts}{sheet}</AnswerLegendContext.Provider>
  if (pack.base && parent.id === 'OG_052_II_P3_Q16') return wrap( <>
    <NetworkMaps {...{pack,parent,questions,answers,change,hiddenResults,locked,focusId}} />{source}
  </>)
  if (layout) return wrap(<><ExerciseLayout layout={layout} pack={pack} questions={questions} answers={answers} change={change}
    live={showResults} locked={locked} focusId={focusId} scores={scores} />{source}</>)
  const text = pack.review!.texts[parent.id].replace(/(?<!\n)\n(?!\n|[ \t]*(?:[•☐]|[A-Z]\.|Kolumna \d|[A-G] –))/g, ' ')
  const { parts, matches, used } = formatOriginal(text, questions)
  const groupArts = [...new Map(questionGroup(pack, parent).flatMap(q => q.illustrations.map(art => [art.path, art] as const))).values()]
  const table = questions.every(q => q.type === 'tabela dopasowań' && Boolean(record(q.data).name))
  const other = questions.filter(q => !used.has(q.id))
  return wrap(<>
    {matches.size > 0 && <p className="muted exercise-instruction">Dotknij numerowanej luki w tekście, aby wybrać odpowiedź.</p>}
    <fieldset className="source-text exercise-fields" disabled={locked}>{parts.map((part, i) => {
      const q = matches.get(i)
      return q ? <span id={q.id} className={'cloze-control' + (q.id === focusId ? ' focus-part' : '')} key={i}>
        <span className="cloze-number" aria-hidden="true">{q.subpart_id}</span>
        {select(q.prompt, answers[q.id], record(q.data).options as Value[], v => change(q.id,v), mark(q.answer,answers[q.id],showResults), true,q)}
      </span> : <Fragment key={i}>{matches.has(i - 1) && /^[.,;:]/.test(part)
        ? <><span className="cloze-punctuation">{part[0]}</span>{part.slice(1)}</> : part}</Fragment>
    })}</fieldset>
    <Gallery items={groupArts.map(art => ({ label: art.description, path: pack.review!.assets[art.path], pack }))} />
    {other.length > 0 && <h3 className="response-heading">Pola odpowiedzi</h3>}
    <fieldset className="exercise-fields" disabled={locked}>{table ? <RockTable questions={questions} answers={answers} change={change} live={showResults} /> : other.map(q => <section id={q.id} className={'question-part' + (q.id === focusId ? ' focus-part' : '')} key={q.id}>
      <div className="question-label"><span>{q.subpart_id}</span><h3>{q.prompt}</h3></div>
      <QuestionField q={q} fields={pack.review?.fields[q.id]} value={answers[q.id]} set={v => change(q.id,v)} live={showResults} reviewScore={scores?.[q.id]} />
    </section>)}</fieldset>
    {source}
  </>)
}
function answerText(value: Value): string {
  if (value === null) return 'brak'
  if (Array.isArray(value)) return value.map(answerText).join(', ')
  if (typeof value === 'object') return Object.entries(value).map(([key,v]) => (labels[key] ?? key) + ': ' + answerText(v)).join(' · ')
  return String(value)
}
function labeledAnswer(value: Value, q: Question, legend: Legend, field?: string): string {
  if (value === null) return 'brak'
  if (Array.isArray(value)) return value.map(item=>labeledAnswer(item,q,legend,field)).join(', ')
  if (typeof value === 'object') return Object.entries(value).map(([key,v])=>
    (labels[key] ?? key) + ' · ' + labeledAnswer(v,q,legend,key)).join(' · ')
  const data = record(q.data)
  const metadata = record(data.option_texts)
  const choices = field ? fieldOptions(q,field) : data.options
  // Expanded captions must not turn a numeric calculation into an unrelated legend code.
  if (!field && !Array.isArray(choices) && !Object.hasOwn(metadata,String(value)) &&
    q.type !== 'kartograficzne') return String(value)
  if (field && !choices && field!=='age' && field!=='genesis' && !legend.has(String(value))) return String(value)
  return optionLabel(value,legend,q,field)
}
export function Feedback({ pack, questions, answers, scores, setScore }: { pack: Pack; questions: Question[]; answers: Answers; scores: Record<string, number>; setScore: (id: string, value: number) => void }) {
  const parentId = questions[0]?.parent_id
  const legend = readLegend(pack.review?.texts[parentId] ?? '',pack.review?.option_texts?.[parentId])
  return <div className="feedback-list">{questions.map(q => {
    const automatic = scoreResponse(q, answers[q.id])
    const score = scores[q.id] ?? automatic
    const coaching = pack.review?.coaching?.[q.id]
    return <section className="feedback" key={q.id}>
      <div className="question-label"><span>{q.subpart_id}</span><h3>{q.prompt}</h3>{score !== undefined && <span className={'score ' + (score === 1 ? 'correct' : '')}>{score === 1 ? <Check size={15} /> : score === 0 ? <X size={15} /> : null}{percent(score)}</span>}</div>
      <p className="muted">Twoja odpowiedź: {answered(answers[q.id]) ? labeledAnswer(answers[q.id],q,legend) : 'pominięta'}</p>
      <p><strong>Klucz:</strong> {labeledAnswer(q.answer,q,legend)}</p>
      {q.official_source && <p className="source-note">
        <a href={q.official_source.worksheet+'#page='+q.official_source.worksheet_pages[0]} target="_blank" rel="noreferrer">Oryginalny arkusz</a>
        {' · '}<a href={q.official_source.key+'#page='+q.official_source.key_pages[0]} target="_blank" rel="noreferrer">Oficjalny klucz, str. {q.official_source.key_pages.join(', ')}</a>
      </p>}
      {coaching ? <><div className="reasoning"><h4>Jak dojść do odpowiedzi</h4><p>{coaching.reasoning}</p></div>
        <p className="common-mistake"><strong>Typowa pułapka.</strong> {coaching.trap}</p></> :
        q.geographic_explanation && <div className="reasoning"><h4>Jak dojść do odpowiedzi</h4><p>{q.geographic_explanation}</p></div>}
      {q.grading_criteria !== null && <p><strong>Kryteria:</strong> {answerText(q.grading_criteria)}</p>}
      {q.verification_status !== 'verified_pdf' && <p className="warning">Klucz wymaga weryfikacji.</p>}
      {automatic === undefined && <label className="self-grade">Samoocena <select aria-label={'Samoocena ' + q.subpart_id} value={scores[q.id] ?? ''} onChange={e => setScore(q.id, Number(e.target.value))}><option value="" disabled>Oceń odpowiedź według klucza</option>{[0,0.25,0.5,0.75,1].map(score => <option value={score} key={score}>{percent(score)}</option>)}</select></label>}
      <div className="tags">{q.topic_ids.map(id => <a key={id} href={'#/learn/' + id}><BookOpen size={13} /> Wróć do lekcji</a>)}</div>
    </section>
  })}</div>
}
export function attemptsFor(questions: Question[], answers: Answers, scores: Record<string, number>, options: { mode: Attempt['mode']; at: number; examId?: string; hints?: number; partHints?: Record<string, number> }) {
  return questions.map(q => {
    const score = scores[q.id] ?? scoreResponse(q, answers[q.id]) ?? 0
    return { id: options.examId ? options.examId + ':' + q.id : crypto.randomUUID(), questionId: q.id, parentId: q.parent_id, response: answers[q.id] ?? null, at: options.at, mode: options.mode, score, hints: Math.max(options.partHints?.[q.id] ?? 0, options.hints ?? 0),
      ...(q.points === null ? {} : { points: q.points * score, maxPoints: q.points }) }
  })
}
export function missingGrades(questions: Question[], answers: Answers, scores: Record<string, number>) {
  return questions.some(q => scoreResponse(q, answers[q.id]) === undefined && scores[q.id] === undefined)
}
function Hint({ q, data, pack, level }: { q: Question; data: Catalog; pack: Pack; level: number }) {
  const topics = data.topics.filter(t => q.topic_ids.includes(t.id))
  const coaching = pack.review?.coaching?.[q.id]
  if (level === 1) return <p>{topics.map(t => t.topic).join(' · ') || 'Sprawdź, jakie pojęcia lub procesy pojawiają się w poleceniu.'}</p>
  if (level === 2) return <p>Przypomnij sobie pojęcia: {topics.flatMap(t => t.concepts).join(' · ') || 'odczytaj dane oraz jednostki z materiału źródłowego.'}</p>
  if (level === 3) return <p>{q.required_skills.join(' · ') || 'Porównaj dostępne dane i uzasadnij, które pasują do polecenia.'}</p>
  return <p>{coaching?.hint || 'Porównaj każdą odpowiedź z informacjami w poleceniu. Pełne omówienie zobaczysz po sprawdzeniu zadania.'}</p>
}
export function Practice({ pack, parent, questionId, data, status, nextHref, autoSave, onSave }: { pack: Pack; parent: Parent; questionId?: string; data: Catalog; status: Parameters<typeof StatusBadge>[0]['status']; nextHref?: string; autoSave?: boolean; onSave: (items: Attempt[], draft: string) => Promise<void> }) {
  const questions = questionGroup(pack, parent)
  const focus = questions.find(q => q.id === questionId)
  const draftId = parent.id
  const [answers, setAnswers] = useState<Answers>({})
  const [legacyHints, setLegacyHints] = useState(0)
  const [partHints, setPartHints] = useState<Record<string, number>>({})
  const [hintPart, setHintPart] = useState(focus?.id ?? questions[0]?.id ?? '')
  const [phase, setPhase] = useState<'solve' | 'grade' | 'saved'>('solve')
  const [loaded, setLoaded] = useState(false)
  const [scores, setScores] = useState<Record<string, number>>({})
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const resultRef = useRef<HTMLElement>(null)
  const exerciseRef = useRef<HTMLElement>(null)
  useEffect(() => {
    let active = true
    practiceDraft(draftId, parent.part_ids).then(value => {
      if (!active) return
      if (value) { setAnswers(value.answers); setLegacyHints(value.hints); setPartHints(value.partHints ?? {}) }
      setLoaded(true)
    }).catch(() => { if (active) setError('Nie można odczytać szkicu.') })
    return () => { active = false }
  }, [draftId, parent.part_ids])
  useEffect(() => { if (phase !== 'solve') resultRef.current?.scrollIntoView({ behavior:'smooth', block:'start' }) }, [phase])
  function update(draft: Draft) {
    setAnswers(draft.answers); setPartHints(draft.partHints ?? {})
    put('drafts', draftId, draft).catch(() => setError('Nie zapisano szkicu odpowiedzi.'))
  }
  const done = questions.filter(q => answered(answers[q.id])).length
  const graded = focus ? questions.filter(q => answered(answers[q.id])) : questions
  const total = phase === 'solve' ? 0 : mean(graded.map(q => scores[q.id] ?? scoreResponse(q, answers[q.id]) ?? 0))
  const hint = questions.find(q => q.id === hintPart)
  const hintLevel = Math.min(4, Math.max(legacyHints, partHints[hintPart] ?? 0))
  const hintsUsed = graded.some(q => legacyHints || partHints[q.id])
  function jumpToResponse() {
    const field = document.getElementById(focus?.id ?? questions[0]?.id)
    field?.scrollIntoView({ block: 'center' })
    field?.querySelector<HTMLElement>('select, input, textarea')?.focus({ preventScroll: true })
  }
  const atlas = questions.flatMap(q => q.topic_ids.map(id => atlasTopics[id])).find(Boolean)
  async function save() {
    setPending(true)
    try { await onSave(attemptsFor(graded, answers, scores, {mode:'practice',at:Date.now(),partHints, hints:legacyHints}), draftId); setPhase('saved') }
    catch { setError('Nie udało się zapisać wyniku. Spróbuj ponownie.') }
    finally { setPending(false) }
  }
  return <>
    <a className="back" href="#/tasks"><ArrowLeft size={17} /> Wszystkie zadania</a>
    <Heading title={'Zadanie ' + parent.question_number}>{pack.name} · etap {pack.stage} · arkusz {pack.session} · <StatusBadge status={status}/></Heading>
    {!questions.length || !isReady(pack, parent) ? <Empty title="Zadanie wymaga przeglądu" /> : <div className="detail-grid practice-grid">
      <section ref={exerciseRef} className={'panel padded task-main' + (phase !== 'solve' ? ' checked-sheet' : '')}>
        <h2>{phase === 'solve' ? 'Polecenie i materiały' : 'Twoje odpowiedzi w arkuszu'}</h2>
        {phase !== 'solve' && <AnswerLegend />}
        {focus && phase === 'solve' && <div className="exercise-focus"><p>Na początek podpunkt {focus.subpart_id}. Możesz też uzupełnić pozostałe pola. Sprawdzenie obejmie wpisane odpowiedzi.</p><button className="button secondary" onClick={jumpToResponse} disabled={!loaded}>Przejdź do podpunktu {focus.subpart_id}</button></div>}
        {loaded ? <Exercise pack={pack} parent={parent} questions={questions} answers={answers} focusId={focus?.id} locked={phase !== 'solve'} scores={scores} change={(id,v) => update({id:draftId,answers:{...answers,[id]:v},hints:legacyHints,partHints})} /> : <p>Wczytywanie szkicu…</p>}
        {phase === 'solve' && <div className="task-actions"><button className="button primary" disabled={!loaded || !done} onClick={() => {
          setPhase('grade')
          if (autoSave && !missingGrades(graded,answers,scores)) void save()
        }}>Sprawdź odpowiedzi <ArrowRight size={17} /></button><span className="muted">{done} z {questions.length} uzupełnionych</span></div>}
      </section>
      {phase !== 'solve' && <section ref={resultRef} className="panel padded results">
        <h2>{phase === 'saved' ? 'Wynik zapisany' : 'Sprawdzenie odpowiedzi'}</h2>
        {phase === 'saved' && nextHref && <a className="button primary" href={nextHref}>Kolejne zadanie <ArrowRight size={17} /></a>}<p className="muted">{percent(total)} skuteczności · {hintsUsed ? 'próba z podpowiedzią' : 'próba samodzielna'}{graded.every(q => q.points !== null) ? ' · ' + attemptsFor(graded, answers, scores, { mode:'practice', at:0 }).reduce((sum, a) => sum + (a.points ?? 0), 0).toLocaleString('pl') + ' pkt' : ' · pakiet nie podaje pełnej punktacji'}</p>
        <button className="button secondary" onClick={() => exerciseRef.current?.scrollIntoView({block:'start'})}>Zobacz zaznaczenia w arkuszu</button>
        {phase === 'saved' && <Transfer topics={[...(focus?.topic_ids ?? []), ...graded.flatMap(q => q.topic_ids)]}/>}
        <Feedback pack={pack} questions={graded} answers={answers} scores={scores} setScore={(id, value) => { if (phase === 'grade') setScores({...scores,[id]:value}) }} />
        <div className="task-actions">
          {phase === 'grade' ? <button className="button primary" disabled={pending || missingGrades(graded,answers,scores)} onClick={save}><Check size={17} /> Zapisz wynik</button> : <>
            <a className="button secondary" href="#/">Wróć do planu</a>
            <button className="button secondary" onClick={() => { setAnswers({}); setLegacyHints(0); setPartHints({}); setScores({}); setPhase('solve'); window.scrollTo(0,0) }}>Rozwiąż ponownie</button>
            {focus && <a className="button primary" href="#/reviews">Wróć do powtórek <ArrowRight size={17} /></a>}
          </>}
        </div>
      </section>}
      <aside className="stack practice-sidebar">
        <section className="panel padded"><h2><CircleHelp size={18} /> Podpowiedzi</h2><p className="muted">Odkrywaj wskazówki po kolei. Próba z pomocą zostanie zapisana osobno.</p>
          {questions.length > 1 && <select aria-label="Podpunkt podpowiedzi" value={hintPart} onChange={e => setHintPart(e.target.value)}>{questions.map(q => <option key={q.id} value={q.id}>Podpunkt {q.subpart_id}</option>)}</select>}
          {hintLevel > 0 && hint && <div className="hint-box"><strong>Poziom {hintLevel} z 4</strong><Hint q={hint} data={data} pack={pack} level={hintLevel} /></div>}
          {phase === 'solve' && hintLevel < 4 && <button className="button secondary" disabled={!loaded} onClick={() => update({id:draftId,answers,hints:legacyHints,partHints:{...partHints,[hintPart]:hintLevel+1}})}><Lightbulb size={17} /> {hintLevel ? 'Następna wskazówka' : 'Pokaż pierwszą wskazówkę'}</button>}
        </section>
        {atlas && <a className="panel padded atlas-link" href={'#/atlas/' + encodeURIComponent(atlas)}><MapPinned size={18} /> Zobacz w atlasie <ArrowRight size={16} /></a>}
        <section className="panel padded"><h2>Arkusz</h2>{pack.parents.map(p => <a className={'study-row compact' + (p.id === parent.id ? ' active-row' : '')} href={'#/tasks/' + p.id} key={p.id}><div className="row-copy"><strong>Zadanie {p.question_number}</strong><small>{p.part_ids.length} jedn. odpowiedzi</small></div><ChevronRight size={16} /></a>)}</section>
      </aside>
    </div>}
    {error && <p className="warning" role="alert">{error}</p>}
  </>
}

export function Reviews({ data, stats, topic }: { data: Catalog; stats: Evidence; topic?: string }) {
  const allDue = stats.due.flatMap(x => {
    const item = data.questions.get(x.last.questionId)
    return item && data.available.has(item.question.parent_id) && item.question.answer !== null && (!topic || item.question.topic_ids.includes(topic)) ? [{ ...item, evidence: x }] : []
  })
  const due: typeof allDue = []
  for (const item of allDue) {
    const pos = due.findIndex((previous,i) => previous.question.topic_ids[0] === item.question.topic_ids[0] && due[i + 1]?.question.topic_ids[0] !== item.question.topic_ids[0])
    if (pos >= 0 && pos + 2 < due.length) due.splice(pos + 2, 0, item)
    else due.push(item)
  }
  const next = [...stats.levels.values()].filter(x => {
    const q = data.questions.get(x.last.questionId)?.question
    return q && x.due > stats.now && data.available.has(q.parent_id) && q.answer !== null && (!topic || q.topic_ids.includes(topic))
  }).sort((a,b) => a.due-b.due)[0]
  return <><Heading title="Powtórki">{topic ? data.topics.find(t => t.id === topic)?.topic : 'Przypominaj sobie materiał w odstępach dostosowanych do wyników.'}</Heading>
    {topic && <a className="back" href="#/reviews"><ArrowLeft size={17} /> Wszystkie powtórki</a>}
    {!due.length ? <section className="panel padded"><Empty title="Nie masz teraz powtórek">{next ? 'Najbliższa powtórka: ' + dateLabel(next.due) : 'Po pierwszym zapisanym wyniku aplikacja zaplanuje powtórkę.'}</Empty><a className="button secondary" href="#/tasks">Otwórz zadania <ArrowRight size={17} /></a></section> :
    <section className="panel padded"><h2>Do przećwiczenia · {due.length}</h2>{due.map(({question:q,pack,evidence:x}) => <a className="study-row" key={q.id} href={'#/tasks/' + q.parent_id + '/' + q.id}><span className="number-chip">{q.question_number}</span><div className="row-copy"><strong>Zadanie {q.question_number} · {q.subpart_id}</strong><small>{pack.name} · {x.last.hints ? 'Poprzednia próba z pomocą' : x.last.score < 1 ? 'Poprzednia próba: ' + percent(x.last.score) : 'Termin utrwalenia'}</small></div><ChevronRight size={17} /></a>)}</section>}
  </>
}
