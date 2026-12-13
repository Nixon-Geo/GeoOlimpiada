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
  const levels = new Map<string, { last: Attempt; streak: number; due: number; errors: number }>()
  const ordered = [...attempts].sort((a, b) => a.at - b.at)
  for (const attempt of ordered) {
    const previous = levels.get(attempt.questionId)
    const success = attempt.score >= 0.99 && attempt.hints === 0
    const spacing = previous ? previous.due - previous.last.at : 0
    const spaced = !previous || attempt.at >= previous.due - Math.min(day / 6, spacing * 0.1)
    const streak = success ? (previous?.streak ?? 0) + (spaced ? 1 : 0) : 0
    const interval = [0, 1, 3, 7, 16, 35, 75][Math.min(6, streak)]
    const preserveDue = success && !spaced && previous
    const due = preserveDue ? previous.due : attempt.at + (success ? interval : attempt.score > 0 ? 0.25 : 0) * day
    levels.set(attempt.questionId, { last: attempt, streak, due, errors: (previous?.errors ?? 0) + Number(attempt.score < 1) })
  }
  return { levels, ordered, due: [...levels.values()].filter(x => x.due <= now).sort((a, b) => a.due - b.due), now }
}
export function mastery(topic: Topic, stats: Evidence) {
  return mean(topic.question_ids.map(id => {
    const item = stats.levels.get(id)
    if (!item) return 0
    return item.last.score * (item.last.hints ? 0.4 : Math.min(1, 0.65 + 0.12 * item.streak)) * (item.due < stats.now && item.last.score === 1 ? 0.8 : 1)
  }))
}
export function topicLevel(topic: Topic, stats: Evidence) {
  const evaluated = topic.question_ids.map(id => stats.levels.get(id)).filter(x => x !== undefined)
  if (!evaluated.length) return 'Do rozpoczęcia'
  const value = mastery(topic, stats)
  if (value >= 0.9 && evaluated.every(x => x.streak >= 3 && x.due > stats.now)) return 'Utrwalone'
  if (value >= 0.65) return 'Samodzielne zastosowanie'
  if (evaluated.some(x => x.last.hints && x.last.score > 0)) return 'Wymaga samodzielnego zastosowania'
  return evaluated.some(x => x.last.score > 0) ? 'Częściowe rozumienie' : 'Wymaga nauki'
}
export function priorities(data: Catalog, stats: Evidence, settings: Settings) {
  const allTopics = new Map(data.topics.map(t => [t.id, t]))
  const soon = examDays(settings, stats.now) <= 21
  return data.topics.map(topic => {
    const items = topic.question_ids.flatMap(id => data.questions.get(id) ?? [])
    const seen = items.filter(({ question }) => stats.levels.has(question.id))
    const late = seen.filter(({ question }) => stats.levels.get(question.id)!.due <= stats.now)
    const errors = seen.reduce((sum, {question}) => sum + Math.min(3, stats.levels.get(question.id)!.errors), 0)
    const packs = new Set(items.map(item => item.pack.id)).size
    const points = items.reduce((sum, { question }) => sum + (question.points ?? 0), 0)
    const difficulty = mean(items.map(({ question }) => question.difficulty))
    const foundation = topic.related_topic_ids.map(id => allTopics.get(id)).filter(t => t && mastery(t, stats) < 0.35)[0]
    const score = 4 * (1 - mastery(topic, stats)) + late.length * (soon ? 3 : 2) + errors * 0.35 + Math.log1p(items.length) + packs * 0.45 + Math.log1p(points) * 0.5 + difficulty * (soon ? 0.35 : 0.12) - (foundation ? 1.4 : 0)
    const reason = late.length ? 'Termin powtórki · ' + late.length + ' jedn. odpowiedzi'
      : foundation ? 'Podstawa do opanowania · ' + foundation.topic
      : errors ? 'Wcześniejsze błędy · ' + errors + ' w profilu priorytetu'
      : 'Przećwiczysz ' + items.length + ' jedn. odpowiedzi z ' + packs + ' ark.'
    return { topic, score, reason, due: late.length > 0 }
  }).sort((a, b) => b.score - a.score)
}
export function plan(ranked: ReturnType<typeof priorities>, minutes: number) {
  let remaining = minutes
  return ranked.slice(0, 6).flatMap((item, index) => {
    if (remaining < 5) return []
    const time = Math.min(remaining, index === 0 && !item.due ? 20 : 15)
    remaining -= time
    return [{ ...item, minutes: time }]
  })
}

function comparable(value: Value | undefined): string {
  if (Array.isArray(value)) return JSON.stringify(value.map(v => comparable(v)).sort())
  return value == null ? '' : normalize(String(value))
}
export function matchesResponse(expected: Value | undefined, response: Value | undefined) {
  if (typeof expected === 'number' && typeof response === 'string') return response.trim() !== '' && Number(response.replace(',', '.')) === expected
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
