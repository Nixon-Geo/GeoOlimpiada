import type { Catalog, Topic, Question, Value } from './data'
import type { Attempt, Settings } from './storage'

export const day = 86_400_000
export const percent = (n: number) => Math.round(n * 100) + '%'
export const mean = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0
export const normalize = (value: string) => value.normalize('NFC').trim().toLocaleLowerCase('pl').replace(/\s+/g, ' ')
export const dateLabel = (time: number) => new Intl.DateTimeFormat('pl', { dateStyle: 'medium' }).format(time)
export function examDays(settings: Settings, now = Date.now()) {
  const end = new Date((settings.date || '2027-02-01') + 'T00:00:00')
  const today = new Date(now)
  return Math.max(0, Math.round((end.getTime() - today.setHours(0, 0, 0, 0)) / day))
}
export type Evidence = ReturnType<typeof evidence>
export function evidence(attempts: Attempt[], now = Date.now()) {
  const levels = new Map<string, { last: Attempt; delayed?: Attempt; streak: number; due: number; errors: number }>()
  const ordered = [...attempts].sort((a, b) => a.at - b.at)
  for (const attempt of ordered) {
    const previous = levels.get(attempt.questionId)
    const success = attempt.score === 1 && attempt.hints === 0 && answered(attempt.response)
    const afterBreak = previous && attempt.at - previous.last.at >= 20 * day / 24
    const delayed = afterBreak ? attempt : previous?.delayed
    const spacing = previous ? previous.due - previous.last.at : 0
    const spaced = !previous || (afterBreak && attempt.at >= previous.due - Math.min(day / 6, spacing * 0.1))
    const streak = success ? (previous?.streak ?? 0) + (spaced ? 1 : 0) : 0
    const interval = [0, 1, 3, 7, 16, 35, 75][Math.min(6, streak)]
    const preserveDue = success && !spaced && previous && previous.streak > 0
    const due = preserveDue ? previous.due : attempt.at + (success ? Math.max(1, interval) : attempt.score > 0 ? 0.25 : 0) * day
    levels.set(attempt.questionId, { last: attempt, delayed, streak, due, errors: (previous?.errors ?? 0) + Number(attempt.score < 1) })
  }
  return { levels, ordered, due: [...levels.values()].filter(x => x.due <= now).sort((a, b) => a.due - b.due), now }
}
export function mastery(topic: Topic, stats: Evidence) {
  return mean(topic.question_ids.map(id => {
    const item = stats.levels.get(id)
    if (!item) return 0
    return item.last.score * (item.last.hints || !item.streak ? 0.4 : Math.min(1, 0.65 + 0.12 * item.streak)) * (item.due < stats.now && item.last.score === 1 ? 0.8 : 1)
  }))
}
export function topicLevel(topic: Topic, stats: Evidence) {
  const evaluated = topic.question_ids.map(id => stats.levels.get(id)).filter(x => x !== undefined)
  if (!evaluated.length) return 'Do rozpoczęcia'
  const value = mastery(topic, stats)
  if (evaluated.length === topic.question_ids.length && value >= 0.9 && evaluated.every(x => x.streak >= 3 && x.due > stats.now)) return 'Utrwalone'
  if (value >= 0.65) return 'Samodzielne zastosowanie'
  if (evaluated.some(x => x.last.hints && x.last.score > 0)) return 'Wymaga samodzielnego zastosowania'
  return evaluated.some(x => x.last.score > 0) ? 'Częściowe rozumienie' : 'Wymaga nauki'
}
// Dominant operation in the reviewed sheets. Unclassified imports stay separate.
const facts = new Set(['geo.poland.factories','geo.europe.heritage','geo.poland.crops',
  'geo.poland.grains','geo.poland.landmarks','geo.tourism.sights','geo.world.waterfalls',
  'geo.poland.reservoirs','geo.poland.railways','geo.poland.motorways','geo.poland.agriculture'])
const problems = new Set(['geo.poland.networks','geo.europe.venn','geo.europe.timber',
  'geo.poland.sowing','geo.poland.choropleth','geo.tourism.arrivals','geo.europe.danube',
  'geo.europe.ratios','geo.tourism.distances','geo.europe.constance','geo.europe.coordinates',
  'geo.world.zones','geo.europe.capitals','geo.ocean.tides','geo.cartography.orientation',
  'geo.atmosphere.pressure'])
const processes = new Set(['geo.atmosphere.foehn','geo.tectonics.hotspots','geo.geomorph.ocean',
  'geo.petrology.rocks','geo.geomorph.glacial','geo.cities.processes','geo.soils.poland',
  'geo.ocean.power','geo.poland.debris'])
export function skill(q: Question) {
  if (/obliczeniowe|kartograficzne|analiza wykresu|kolejności/.test(q.type)) return 'Rozwiązywanie problemów'
  if (q.topic_ids.some(id => processes.has(id))) return 'Rozumienie procesów'
  if (q.topic_ids.some(id => facts.has(id))) return 'Znajomość faktów'
  if (q.topic_ids.includes('geo.regional.poland_mountains')) return Number(q.subpart_id) <= 3 ? 'Znajomość faktów' : 'Rozumienie procesów'
  if (q.topic_ids.includes('geo.hydro.europe')) return 'Znajomość faktów'
  if (q.topic_ids.some(id => problems.has(id))) return 'Rozwiązywanie problemów'
  return 'Do klasyfikacji'
}

export function confirmed(stats: Evidence, id: string) {
  const item = stats.levels.get(id)
  return Boolean(item?.delayed && item.delayed.score === 1 && !item.delayed.hints && item.streak && item.due > stats.now)
}

export function priorities(data: Catalog, stats: Evidence, settings: Settings) {
  const soon = examDays(settings, stats.now) <= 21
  const departments = new Map<string, Set<string>>()
  for (const topic of data.topics) {
    const sheets = departments.get(topic.department) ?? new Set<string>()
    for (const id of topic.question_ids) {
      const item = data.questions.get(id)
      if (item) sheets.add(item.pack.id)
    }
    departments.set(topic.department,sheets)
  }
  const formats = new Map<string, Set<string>>()
  for (const {question,pack} of data.questions.values()) {
    const sheets = formats.get(question.type) ?? new Set<string>()
    sheets.add(pack.id)
    formats.set(question.type,sheets)
  }
  return data.topics.flatMap(topic => {
    const items = topic.question_ids.flatMap(id => data.questions.get(id) ?? [])
    const sheets = new Set(items.map(item => item.pack.id)).size
    const departmentCount = departments.get(topic.department)!.size
    const gap = 1 - mastery(topic,stats)
    return items.flatMap(({question,pack}) => {
      if (!data.available.has(question.parent_id) || question.answer === null) return []
      const level = stats.levels.get(question.id)
      if (level && level.due > stats.now) return []
      const urgency = level ? (soon ? 6 : 4) + Math.min(3,(stats.now - level.due)/day) : 0
      const weakness = level ? (1-level.last.score)*2 + Number(level.last.hints > 0) : 0
      const breadth = Math.log1p(sheets) + 0.6 * Math.log1p(departmentCount) + 0.3 * Math.log1p(formats.get(question.type)!.size)
      const score = urgency + weakness + 3*gap + breadth + (soon ? 0.15 : -0.1)*question.difficulty
      const reason = !level ? 'Nowy podpunkt' : !answered(level.last.response) ? 'Pominięty podpunkt'
        : level.last.hints ? 'Spróbuj bez wskazówek' : level.last.score < 1 ? 'Popraw błąd' : 'Powtórka po przerwie'
      return [{topic,question,pack,score,reason,departmentCount,due:!!level,skill:skill(question),
        path:'/tasks/' + question.parent_id + '/' + question.id}]
    })
  }).sort((a,b) => b.score-a.score)
}

export function plan(ranked: ReturnType<typeof priorities>, minutes: number, stats: Evidence) {
  const start = new Date(stats.now).setHours(0,0,0,0)
  const done = new Set(stats.ordered.filter(a => a.at >= start && answered(a.response)).map(a => a.parentId))
  const goal = Math.ceil(minutes / 15)
  const used = new Set(done)
  const schedule: (typeof ranked[number] & { minutes: number })[] = []
  while (used.size < goal) {
    const candidates = ranked.filter(x => !used.has(x.question.parent_id))
    if (!candidates.length) break
    const last = schedule.at(-1)
    const peers = candidates.filter(x => x.due === candidates[0].due)
    const different = peers.filter(x => x.topic.department !== last?.topic.department)
    const next = different.find(x => x.skill !== last?.skill) ?? different[0] ?? peers[0]
    schedule.push({...next,minutes: Math.min(15, minutes - used.size * 15)})
    used.add(next.question.parent_id)
  }
  return {schedule,done:done.size,goal}
}

function comparable(value: Value | undefined): string {
  if (Array.isArray(value)) return JSON.stringify(value.map(v => comparable(v)).sort())
  return value == null ? '' : normalize(String(value))
}
export function matchesResponse(expected: Value | undefined, response: Value | undefined) {
  if (typeof expected === 'number' && typeof response === 'string') return response.trim() !== '' && Number(response.trim().replace(/(?<=\d)[ \u00a0\u202f](?=\d{3}(?:\D|$))/g, '').replace(',', '.')) === expected
  return comparable(expected) === comparable(response)
}
export function scoreResponse(question: Question, response: Value | undefined): number | undefined {
  if (!answered(response)) return 0
  const answer = question.answer
  if (answer !== null && typeof answer === 'object' && !Array.isArray(answer)) {
    if (!response || typeof response !== 'object' || Array.isArray(response)) return undefined
    const fields = Object.keys(answer).filter(field => field !== 'unit')
    if (!fields.length) return undefined
    return mean(fields.map(field => {
      if (field === 'rock' && typeof question.data === 'object' && question.data && 'prefilled_rock' in question.data && question.data.prefilled_rock) return null
      return Number(answer[field] === null ? Object.hasOwn(response, field) && response[field] === null : matchesResponse(answer[field], response[field]))
    }).filter((value): value is number => value !== null))
  }
  if (question.type === 'otwarte' && typeof answer === 'string' && !(question.data && typeof question.data === 'object' && 'answer_format' in question.data && question.data.answer_format === 'exact_text')) return undefined
  if (question.type === 'ustalanie kolejności' && Array.isArray(answer)) {
    return Number(Array.isArray(response) && JSON.stringify(answer.map(comparable)) === JSON.stringify(response.map(comparable)))
  }
  if (answer === null) return undefined
  if (question.data && typeof question.data === 'object') {
    const data = question.data
    if ('pair' in data && data.pair && Array.isArray(answer)) {
      if (!Array.isArray(response)) return 0
      const equivalents = 'equivalents' in data && typeof data.equivalents === 'object' ? data.equivalents : null
      const names = response.map(v => {
        const key = normalize(String(v))
        return equivalents && Object.hasOwn(equivalents,key) ? (equivalents as Record<string, Value>)[key] : v
      })
      return Number(matchesResponse(answer,names))
    }
    if (typeof answer === 'number' && 'range' in data && Array.isArray(data.range)) {
      const [min, max] = data.range
      if (typeof min === 'number' && typeof max === 'number' && min <= answer && answer <= max) {
        const input = String(response).trim().replace(/\s*%$/, '').replace(',', '.')
        const value = Number(input)
        return Number(/^\d+(\.\d+)?$/.test(input) && value >= min && value <= max)
      }
    }
    if ('aliases' in data && Array.isArray(data.aliases) && data.aliases.some(alias =>
      typeof alias === 'string' && matchesResponse(alias, response))) return 1
  }
  return Number(matchesResponse(answer, response))
}
export function answered(value: Value | undefined): boolean {
  if (value == null) return false
  if (Array.isArray(value)) return value.some(answered)
  if (typeof value === 'object') return Object.values(value).some(v => v === null || answered(v))
  return typeof value !== 'string' || value.trim().length > 0
}
