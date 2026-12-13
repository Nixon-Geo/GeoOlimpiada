import type { Pack, Value } from './data'
export interface Attempt {
  id: string; questionId: string; parentId: string; at: number; score: number; hints: number;
  response: Value; mode: 'practice' | 'simulation'; points?: number; maxPoints?: number;
}
export interface Exam {
  id: string; packId: string; started: number; ended?: number; deadline?: number;
  answers: Record<string, Value>; flags: string[]; active: string;
}
export interface Settings { minutes: number; date: string; theme: 'light' | 'dark' | 'system' }
export const defaults: Settings = { minutes: 45, date: '', theme: 'light' }

let database: Promise<IDBDatabase> | undefined
function db() {
  return database ??= new Promise((resolve, reject) => {
    const open = indexedDB.open('geo-olimpiada', 1)
    open.onupgradeneeded = () => {
      for (const store of ['packs', 'attempts', 'exams', 'drafts', 'settings']) open.result.createObjectStore(store)
    }
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
}
type Store = 'packs' | 'attempts' | 'exams' | 'drafts' | 'settings'
export async function all<T>(store: Store): Promise<T[]> {
  const database = await db()
  return new Promise((resolve, reject) => {
    const read = database.transaction(store).objectStore(store).getAll()
    read.onsuccess = () => resolve(read.result)
    read.onerror = () => reject(read.error)
  })
}
export async function get<T>(store: Store, id: string): Promise<T | undefined> {
  const database = await db()
  return new Promise((resolve, reject) => {
    const read = database.transaction(store).objectStore(store).get(id)
    read.onsuccess = () => resolve(read.result)
    read.onerror = () => reject(read.error)
  })
}
type Mutation = [Store, string, unknown]
async function write(entries: Mutation[], add = false) {
  if (!entries.length) return
  const database = await db()
  return new Promise<void>((resolve, reject) => {
    const tx = database.transaction([...new Set(entries.map(e => e[0]))], 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error ?? Error('Nie zapisano danych.'))
    for (const [store, key, value] of entries) {
      if (add) tx.objectStore(store).add(value, key)
      else tx.objectStore(store).put(value, key)
    }
  })
}
export const put = (store: Store, id: string, value: unknown) => write([[store, id, value]])
export const persistPack = (pack: Pack) => write([['packs', pack.id, pack]], true)
export const persistAttempts = (attempts: Attempt[], draft?: string, exam?: Exam) => write([
  ...attempts.map((a): Mutation => ['attempts', a.id, a]),
  ...(draft ? [['drafts', draft, null] as Mutation] : []),
  ...(exam ? [['exams', exam.id, exam] as Mutation] : []),
])
export interface Backup { version: 1; attempts: Attempt[]; exams: Exam[]; settings: Settings; drafts: Draft[] }
export interface Draft { id: string; answers: Record<string, Value>; hints: number; partHints?: Record<string, number> }

export async function practiceDraft(parentId: string, partIds: string[]) {
  const [whole, ...parts] = await Promise.all([parentId, ...partIds].map(id => get<Draft | null>('drafts', id)))
  const legacy = parts.filter((part): part is Draft => Boolean(part))
  if (!legacy.length) return whole
  const merged: Draft = {
    id: parentId,
    answers: { ...Object.assign({}, ...legacy.map(part => part.answers)), ...whole?.answers },
    hints: whole?.hints ?? 0,
    partHints: { ...Object.fromEntries(legacy.map(part => [part.id, part.hints])), ...whole?.partHints },
  }
  await write([['drafts', parentId, merged], ...legacy.map((part): Mutation => ['drafts', part.id, null])])
  return merged
}

export async function backup(): Promise<Backup> {
  const [attempts, exams, drafts, settings] = await Promise.all([all<Attempt>('attempts'), all<Exam>('exams'), all<Draft | null>('drafts'), get<Settings>('settings', 'settings')])
  return { version: 1, attempts, exams, settings: settings ?? defaults, drafts: drafts.filter((x): x is Draft => Boolean(x)) }
}
export async function restore(file: File) {
  if (file.size > 25 * 1024 * 1024) throw Error('Kopia postępów przekracza 25 MB.')
  const b = JSON.parse(await file.text()) as Backup
  const s = b?.settings
  if (b?.version !== 1 || !Array.isArray(b.attempts) || !Array.isArray(b.exams) || !Array.isArray(b.drafts) || !s ||
    !['light', 'dark', 'system'].includes(s.theme) || !Number.isInteger(s.minutes) || s.minutes < 5 || s.minutes > 240 ||
    typeof s.date !== 'string' || (s.date && !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) ||
    b.attempts.some(a => !a || typeof a.id !== 'string' || typeof a.questionId !== 'string' || typeof a.parentId !== 'string' || !Number.isFinite(a.at) || !Number.isFinite(a.score) || a.score < 0 || a.score > 1 || !Number.isInteger(a.hints) || a.hints < 0 || !['practice', 'simulation'].includes(a.mode)) ||
    b.exams.some(e => !e || typeof e.id !== 'string' || typeof e.packId !== 'string' || typeof e.active !== 'string' || !Number.isFinite(e.started) || !e.answers || typeof e.answers !== 'object' || !Array.isArray(e.flags)) ||
    b.drafts.some(d => !d || typeof d.id !== 'string' || !d.answers || typeof d.answers !== 'object' || !Number.isInteger(d.hints))) throw Error('Nieprawidłowa kopia postępów.')
  const current = await backup()
  const existing = <T extends { id: string }>(list: T[]) => new Set(list.map(item => item.id))
  const attempts = existing(current.attempts), exams = existing(current.exams), drafts = existing(current.drafts)
  await write([
    ...b.attempts.filter(a => !attempts.has(a.id)).map((a): Mutation => ['attempts', a.id, a]),
    ...b.exams.filter(e => !exams.has(e.id)).map((e): Mutation => ['exams', e.id, e]),
    ...b.drafts.filter(d => !drafts.has(d.id)).map((d): Mutation => ['drafts', d.id, d]),
    ['settings', 'settings', s],
  ])
}
