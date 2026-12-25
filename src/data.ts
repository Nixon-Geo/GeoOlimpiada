import worksheetFolders from './content/worksheet-folders'
import Ajv2020 from 'ajv/dist/2020'
import { strFromU8, unzipSync } from 'fflate'
import schema from '../public/materialy/schema.json'

export type Value = string | number | boolean | null | Value[] | { [key: string]: Value }
export interface Illustration { path: string; description: string; pdf_page: number }
export interface Question {
  id: string; edition_id: string; stage: number; session: number; parent_id: string;
  question_number: number; subpart_id: string; pdf_page: number; source: string;
  prompt: string; type: string; difficulty: number; topic_ids: string[]; required_skills: string[];
  data: Value; answer: Value; points: number | null; grading_criteria: Value;
  geographic_explanation: string; solution_steps: string[]; illustrations: Illustration[];
  verification_status: string; explanation_provenance: string;
  official_source?: {worksheet:string;key:string;worksheet_pages:number[];key_pages:number[]};
}
export interface Parent {
  id: string; edition_id: string; question_number: number; part_ids: string[];
  exercise_text: string; pdf_pages: number[];
}
export interface Topic {
  id: string; department: string; theme: string; topic: string; lesson: string;
  related_topic_ids: string[]; question_ids: string[]; concepts: string[]; skills: string[];
}
export interface Lesson {
  id: string; topic_id: string; content: string; concepts: string[]; skills: string[];
  question_ids: string[]; verification_status: string; recommended_extensions: string[];
  worked_example?: { title: string; text: string };
}
export interface Coaching { hint: string; reasoning: string; trap: string }
export type LayoutBlock =
  | { text: string }
  | { columns: string[]; body: string[][] }
  | { diagram: string; slots: [string, number, number, number, number?][] }
  | { art: string }
  | { table: true }
  | { matrix: string[]; heading: string; options: string[]; maxPerRow: number; maxTotal: number }
  | { rows: string[]; headers: [string, string]; answerFirst: boolean }
  | { charts: Record<string, string> }
  | { part: string; kind: 'field' | 'stages' | 'options' }

export const layoutField = /\{\{([\w.-]+)(?::([\w.-]+))?\}\}/g

interface Review {
  version: 1;
  texts: Record<string, string>;
  assets: Record<string, string>;
  fields: Record<string, Record<string, string>>;
  coaching?: Record<string, Coaching>;
  layouts?: Record<string, LayoutBlock[]>;
  duration_minutes?: number;
  option_texts?: Record<string,Record<string,string>>;
}
export interface Pack {
  id: string; edition: string; stage: number; session: number; name: string; schoolYear?: string; selection?: boolean;
  parents: Parent[]; questions: Question[]; topics: Topic[]; lessons: Lesson[];
  review?: Review; assets: Record<string, Blob>; base?: string; warnings: string[];
}

interface Dataset<T> { schema_version: string; items: T[] }
type Questions = Dataset<Question> & { edition_id: string; parents: Parent[] }
const validate = new Ajv2020({ allErrors: true }).compile(schema)
const required = ['questions.json', 'topics.json', 'learning_materials.json']

export function record(value: unknown): Record<string, Value> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, Value> : {}
}

function unique<T extends { id: string }>(items: T[], label: string) {
  const map = new Map(items.map(item => [item.id, item]))
  if (map.size !== items.length || items.some(item => !/^[\w.-]+$/.test(item.id))) throw Error('Powtórzony lub niepoprawny identyfikator w ' + label)
  return map
}
function safePath(path: string) {
  return /^[\w./ -]+$/.test(path) && !path.startsWith('/') && path.split('/').every(part => part && part !== '..' && part !== '.')
}

function readReview(raw: unknown, parents: Map<string, Parent>, questions: Map<string, Question>): Review | undefined {
  if (raw === undefined) return
  const root = record(raw)
  if (root.version !== 1) throw Error('Nieobsługiwana wersja exercise_review.json.')
  for (const [id, value] of Object.entries(record(root.texts))) {
    if (!parents.has(id) || typeof value !== 'string' || !value.trim()) throw Error('Błędny tekst ćwiczeniowy ' + id)
  }
  for (const [original, value] of Object.entries(record(root.assets))) {
    if (!safePath(original) || typeof value !== 'string' || !safePath(value)) throw Error('Błędna ścieżka w exercise_review.json.')
  }
  for (const [id, fields] of Object.entries(record(root.fields))) {
    if (!questions.has(id) || Object.values(record(fields)).some(value => typeof value !== 'string')) throw Error('Błędne etykiety pól ' + id)
  }
  const coaching = Object.create(null) as Record<string, Coaching>
  for (const [id, raw] of Object.entries(record(root.coaching))) {
    const { hint, reasoning, trap } = record(raw)
    if (!questions.has(id) || typeof hint !== 'string' || typeof reasoning !== 'string' || typeof trap !== 'string' ||
      !hint.trim() || !reasoning.trim() || !trap.trim()) throw Error('Błędne omówienie odpowiedzi ' + id)
    coaching[id] = { hint, reasoning, trap }
  }
  const layouts = Object.create(null) as Record<string, LayoutBlock[]>
  const knownAssets = record(root.assets)
  for (const [id, blocks] of Object.entries(record(root.layouts))) {
    const parent = parents.get(id)
    if (!parent || !Array.isArray(blocks) || !blocks.length) throw Error('Błędny układ zadania ' + id)
    const covered = new Set<string>()
    const add = (partId: string) => {
      if (!parent.part_ids.includes(partId)) throw Error('Pole spoza zadania ' + partId)
      covered.add(partId)
    }
    const checkArt = (path: Value) => {
      if (typeof path !== 'string' || !Object.hasOwn(knownAssets, path)) throw Error('Brak ilustracji w układzie ' + id)
    }
    for (const source of blocks) {
      const block = record(source)
      if (typeof block.text === 'string') {
        for (const [, part, field] of block.text.matchAll(layoutField)) {
          add(part)
          const answer = questions.get(part)!.answer
          if (field && !(Array.isArray(answer) ? /^\d+$/.test(field) && Number(field) < answer.length : Object.hasOwn(record(answer), field))) throw Error('Nieznane pole odpowiedzi ' + part)
        }
      } else if (Array.isArray(block.columns)) {
        const columns = block.columns
        if (!columns.length || columns.some(c => typeof c !== 'string') || !Array.isArray(block.body) || !block.body.length)
          throw Error('Błędne nagłówki tabeli ' + id)
        for (const row of block.body) {
          if (!Array.isArray(row) || row.length !== columns.length) throw Error('Niespójne kolumny ' + id)
          for (const cell of row) {
            if (typeof cell !== 'string') throw Error('Błędna komórka ' + id)
            if (cell.startsWith('@')) add(cell.slice(1))
          }
        }
      } else if (typeof block.diagram === 'string') {
        checkArt(block.diagram)
        if (!Array.isArray(block.slots) || !block.slots.length) throw Error('Brak pól diagramu ' + id)
        for (const slot of block.slots) {
          if (!Array.isArray(slot) || typeof slot[0] !== 'string' || slot.length < 4 || slot.length > 5 ||
              slot.slice(1,4).some(v => typeof v !== 'number' || v < 0 || v > 100)) throw Error('Błędne położenie pola ' + id)
          add(slot[0])
          const options = record(questions.get(slot[0])!.data).options
          if (!Array.isArray(options) || (slot.length === 5 && (typeof slot[4] !== 'number' || !options.includes(slot[4]))))
            throw Error('Błędne opcje diagramu ' + id)
        }
      } else if (typeof block.art === 'string') checkArt(block.art)
      else if (Array.isArray(block.matrix)) {
        const {matrix,options,heading,maxPerRow,maxTotal} = block
        if (!matrix.length || typeof heading !== 'string' || !Array.isArray(options) || !options.length ||
          options.some(option=>typeof option !== 'string') || typeof maxPerRow !== 'number' ||
          !Number.isInteger(maxPerRow) || maxPerRow < 1 || typeof maxTotal !== 'number' ||
          !Number.isInteger(maxTotal) || maxTotal < maxPerRow) throw Error('Błędna macierz ' + id)
        for (const part of matrix) {
          if (typeof part !== 'string') throw Error('Błędny wiersz macierzy ' + id)
          add(part)
          const answer = questions.get(part)?.answer
          if (!Array.isArray(answer) || answer.length > maxPerRow || answer.some(value=>!options.includes(value))) throw Error('Błędny klucz macierzy ' + id)
        }
      }
      else if (Array.isArray(block.rows)) {
        if (!block.rows.length || !Array.isArray(block.headers) || block.headers.length !== 2 ||
          block.headers.some(h => typeof h !== 'string') || typeof block.answerFirst !== 'boolean') throw Error('Błędna tabela ' + id)
        for (const part of block.rows) {
          if (typeof part !== 'string') throw Error('Błędny wiersz ' + id)
          add(part)
        }
      } else if (block.table === true) {
        if (!parent.part_ids.every(part => questions.get(part)?.type === 'tabela dopasowań')) throw Error('Błędna tabela w zadaniu ' + id)
        parent.part_ids.forEach(add)
      } else if (typeof block.part === 'string' && ['field','stages','options'].includes(String(block.kind))) add(block.part)
      else if (Object.keys(record(block.charts)).length) {
        for (const [part, path] of Object.entries(record(block.charts))) { add(part); checkArt(path) }
      } else throw Error('Błędny blok zadania ' + id)
    }
    if (covered.size !== parent.part_ids.length) throw Error('Brak pól odpowiedzi w zadaniu ' + id)
    layouts[id] = blocks as LayoutBlock[]
  }
  const duration = root.duration_minutes
  if (duration !== undefined && (typeof duration !== 'number' || !Number.isInteger(duration) || duration < 1 || duration > 600)) throw Error('Błędny limit czasu.')
  const optionTexts: Record<string,Record<string,string>> = Object.create(null)
  for (const [id, mapping] of Object.entries(record(root.option_texts))) {
    const entries = Object.entries(record(mapping))
    if (!parents.has(id) || !entries.length || entries.some(([code,label])=>!code || typeof label!=='string' || !label.trim()))
      throw Error('Błędny słownik wariantów ' + id)
    optionTexts[id] = Object.fromEntries(entries) as Record<string,string>
  }
  return { version: 1, texts: record(root.texts) as Review['texts'], assets: record(root.assets) as Review['assets'], fields: record(root.fields) as Review['fields'], coaching, layouts, option_texts: optionTexts, duration_minutes: duration as number | undefined }
}

export function parsePack(files: Record<string, unknown>, paths: Set<string>, assets: Record<string, Blob> = {}, base?: string): Pack {
  for (const file of required) {
    const input = files[file]
    if (record(input).schema_version !== '1.0.0') throw Error('Brak pliku lub nieobsługiwana wersja 1.0.0 w ' + file)
    if (record(input).dataset_type !== file.replace('.json', '') || !validate(input)) throw Error(file + ' — ' + (validate.errors || []).map(e => e.instancePath + ' ' + e.message).slice(0, 6).join(', '))
  }
  const q = files['questions.json'] as Questions
  const t = (files['topics.json'] as Dataset<Topic>).items
  const l = (files['learning_materials.json'] as Dataset<Lesson>).items
  const questions = unique(q.items, 'questions.items')
  const parents = unique(q.parents, 'questions.parents')
  const topics = unique(t, 'topics')
  unique(l, 'learning_materials')
  const first = q.items[0]
  if (!first || !q.parents.length || !/^[\w.-]+$/.test(q.edition_id)) throw Error('Arkusz musi mieć stabilny identyfikator oraz co najmniej jedno zadanie.')
  const warnings = new Set<string>()
  const review = readReview(files['exercise_review.json'], parents, questions)
  for (const p of q.parents) {
    if (p.edition_id !== q.edition_id || !p.part_ids.length || new Set(p.part_ids).size !== p.part_ids.length || p.part_ids.some(id => questions.get(id)?.parent_id !== p.id)) throw Error('Niespójne podpunkty zadania ' + p.id)
    for (const original of layoutAssets(review?.layouts?.[p.id] ?? [])) {
      if (!paths.has(review!.assets[original])) warnings.add('Brak ilustracji ' + original)
    }
    if (!review?.texts[p.id]) warnings.add('Arkusz zawiera polecenia bez potwierdzonej wersji ćwiczeniowej. Wymaga przeglądu przed udostępnieniem zadań.')
  }
  for (const item of q.items) {
    const parent = parents.get(item.parent_id)
    if (!parent?.part_ids.includes(item.id) || item.question_number !== parent.question_number || item.edition_id !== q.edition_id || item.stage !== first.stage || item.session !== first.session) throw Error('Niespójne powiązanie zadania ' + item.id)
    for (const id of item.topic_ids) if (!topics.has(id)) throw Error('Nieznany temat ' + id + ' w ' + item.id)
    for (const art of item.illustrations) {
      if (!safePath(art.path) || !/^illustrations\/.*\.(png|jpe?g|webp|gif)$/i.test(art.path)) throw Error('Niedozwolony plik ilustracji ' + art.path)
      if (!paths.has(art.path)) warnings.add('Brak ilustracji ' + art.path)
      if (!review?.assets[art.path]) warnings.add('Ilustracja czeka na przegląd ' + art.path)
      else if (!paths.has(review.assets[art.path])) warnings.add('Brak wersji ćwiczeniowej ilustracji ' + art.path)
    }
    if (item.answer === null) warnings.add('Brak klucza odpowiedzi dla ' + item.id)
    if (!safePath(item.source)) throw Error('Nieprawidłowa ścieżka materiału źródłowego.')
    if (!paths.has(item.source)) warnings.add('Brak pliku źródłowego ' + item.source)
  }
  for (const topic of t) {
    for (const id of topic.question_ids) if (!questions.get(id)?.topic_ids.includes(topic.id)) throw Error('Niespójne powiązanie tematu z zadaniem ' + id)
    for (const id of topic.related_topic_ids) if (!topics.has(id)) warnings.add('Temat powiązany spoza pakietu ' + id)
  }
  for (const lesson of l) {
    if (lesson.worked_example !== undefined) {
      const { title, text } = record(lesson.worked_example)
      if (typeof title !== 'string' || typeof text !== 'string' || !title.trim() || !text.trim()) throw Error('Błędny przykład w lekcji ' + lesson.id)
    }
    if (!topics.has(lesson.topic_id) || lesson.question_ids.some(id => !questions.get(id)?.topic_ids.includes(lesson.topic_id))) throw Error('Niespójne powiązanie lekcji ' + lesson.id)
  }
  if (q.items.some(x => x.points === null)) warnings.add('Pakiet nie podaje pełnej oficjalnej punktacji. Dostępna jest skuteczność odpowiedzi.')
  if (!review?.duration_minutes) warnings.add('Pakiet nie podaje oficjalnego limitu czasu.')
  return {
    id: [q.edition_id, first.stage, first.session].join(':'), edition: q.edition_id, stage: first.stage, session: first.session,
    name: q.edition_id === 'OG_051' || q.edition_id === 'OG_052' || record(q).school_year ? editionName(q.edition_id) : q.edition_id,
    schoolYear: /^\d{4}\/\d{4}$/.test(String(record(q).school_year)) ? String(record(q).school_year) : undefined,
    selection: record(q).archive_selection === true,
    parents: q.parents, questions: q.items, topics: t, lessons: l, review, assets, base, warnings: [...warnings],
  }
}

const romanDigits = [[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']] as const
function editionName(id: string) {
  const match = /^OG_(\d+)$/.exec(id)
  if (!match) return id
  let value = Number(match[1])
  if (value < 1 || value > 99) return id
  let name = ''
  for (const [digit,symbol] of romanDigits) {
    const repeats = Math.floor(value/digit)
    name += symbol.repeat(repeats)
    value %= digit
  }
  return name + ' Olimpiada Geograficzna'
}

export function packTitle(packs: Pack[], id: string) {
  const pack = packs.find(item => item.id === id)
  return pack ? pack.name + ' · część ' + pack.session : id
}

export async function builtInPacks() {
  return Promise.all(worksheetFolders.map(folder => loadBuiltIn(folder + '/')))
}

async function loadBuiltIn(folder: string) {
  const base = import.meta.env.BASE_URL + folder
  const files = Object.fromEntries(await Promise.all([...required, 'exercise_review.json'].map(async path => {
    const res = await fetch(base + path)
    if (!res.ok) throw Error('Brak materiału ' + path)
    return [path, await res.json()]
  })))
  const builtInReview = files['exercise_review.json'] as Review
  const paths = new Set(['source.pdf', ...Object.keys(builtInReview.assets), ...Object.values(builtInReview.assets)])
  return parsePack(files, paths, {}, base)
}

export async function importZip(file: File) {
  const limit = 100 * 1024 * 1024
  if (file.size > limit) throw Error('Archiwum przekracza 100 MB.')
  let unpacked = 0
  const contents = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter(entry) {
    if (entry.name.endsWith('/') || entry.name.startsWith('__MACOSX/')) return false
    unpacked += entry.originalSize
    if (unpacked > 2 * limit || entry.originalSize > 50 * 1024 * 1024) throw Error('Rozpakowany pakiet przekracza limit rozmiaru.')
    return true
  } })
  const marker = Object.keys(contents).filter(path => /(^|\/)questions\.json$/.test(path))
  if (marker.length !== 1) throw Error('ZIP musi zawierać dokładnie jeden plik questions.json.')
  const prefix = marker[0].slice(0, -'questions.json'.length)
  const files: Record<string, unknown> = Object.create(null)
  const assets: Record<string, Blob> = Object.create(null)
  const paths = new Set<string>()
  for (const [full, bytes] of Object.entries(contents)) {
    if (!full.startsWith(prefix)) continue
    const path = full.slice(prefix.length)
    if (!safePath(path)) throw Error('Niedozwolona ścieżka w archiwum.')
    paths.add(path)
    if (required.includes(path) || path === 'exercise_review.json') files[path] = JSON.parse(strFromU8(bytes))
    else if (/\.(png|jpe?g|webp|gif|pdf)$/i.test(path)) {
      const ext = path.split('.').pop()!.toLowerCase()
      assets[path] = new Blob([new Uint8Array(bytes)], { type: ext === 'pdf' ? 'application/pdf' : 'image/' + (ext === 'jpg' ? 'jpeg' : ext) })
    }
  }
  return parsePack(files, paths, assets)
}

export function catalog(packs: Pack[]) {
  const topics = new Map<string, Topic>()
  const questions = new Map<string, { question: Question; pack: Pack }>()
  for (const pack of packs) {
    for (const question of pack.questions) questions.set(question.id, { question, pack })
    for (const topic of pack.topics) {
      const previous = topics.get(topic.id)
      topics.set(topic.id, previous ? {
        ...previous,
        question_ids: [...new Set([...previous.question_ids, ...topic.question_ids])],
        related_topic_ids: [...new Set([...previous.related_topic_ids, ...topic.related_topic_ids])],
      } : topic)
    }
  }
  const available = new Set(packs.flatMap(pack => pack.parents.filter(parent => isReady(pack,parent)).map(parent => parent.id)))
  return { topics: [...topics.values()], questions, available }
}
export type Catalog = ReturnType<typeof catalog>
export function assetUrl(pack: Pack, path: string) {
  if (pack.base) return pack.base + path
  const blob = pack.assets[path]
  return blob ? URL.createObjectURL(blob) : ''
}

function layoutAssets(blocks: LayoutBlock[]) {
  return blocks.flatMap(block => 'diagram' in block ? [block.diagram] : 'art' in block ? [block.art] : 'charts' in block ? Object.values(block.charts) : [])
}

export function isReady(pack: Pack, parent: Parent) {
  if (!pack.review?.texts[parent.id]) return false
  const paths = [
    ...layoutAssets(pack.review?.layouts?.[parent.id] ?? []),
    ...pack.questions.filter(q => q.parent_id === parent.id).flatMap(q => q.illustrations.map(art => art.path)),
  ]
  return paths.every(original => {
    const path = pack.review?.assets[original]
    return Boolean(path && (pack.base || pack.assets[path]))
  })
}

export const atlasTopics: Record<string, string> = {
  'geo.hydro.europe': 'Czechy',
  'geo.petrology.rocks': 'Śnieżka',
  'geo.geomorph.ocean': 'Hawaje',
  'geo.europe.danube': 'Austria',
  'geo.europe.constance': 'Szwajcaria',
  'geo.poland.motorways': 'Grudziądz',
  'geo.poland.reservoirs': 'Polska',
  'geo.poland.choropleth': 'Polska',
  'geo.poland.networks': 'Polska',
  'geo.regional.poland_mountains': 'Polska',
  'geo.soils.poland': 'Polska',
  'geo.geomorph.glacial': 'Polska',
  'geo.tectonics.hotspots': 'Hawaje',
}
