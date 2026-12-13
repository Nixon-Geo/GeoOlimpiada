import { openDB } from 'idb'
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

type Store = 'packs' | 'attempts' | 'exams' | 'drafts' | 'settings'
type Mutation = [Store, string, unknown]
const localStores = ['packs', 'attempts', 'exams', 'drafts', 'settings']
const guest = () => openDB('geo-olimpiada', 1, {
  upgrade(db) { for (const store of localStores) db.createObjectStore(store) }
})
// A page uses one identity for its entire lifetime, including outstanding saves.
let local: ReturnType<typeof guest> | undefined
let account: ReturnType<typeof guest> | undefined
export function openProfile(project: string, uid: string) {
  if (account) throw Error('Profil jest już otwarty.')
  account = openDB('geo-account:' + project + ':' + uid, 1, {
    upgrade(db) {
      for (const store of [...localStores.slice(1),'versions','pending','conflicts']) db.createObjectStore(store)
    }
  })
}
function db(store?: Store) {
  if (account && store !== 'packs') return account
  return local ??= guest()
}
export async function all<T>(store: Store): Promise<T[]> {
  return (await db(store)).getAll(store)
}
export async function get<T>(store: Store, id: string): Promise<T | undefined> {
  return (await db(store)).get(store,id)
}
export type Change = { body: string; rev: string; prev: string }
export type Pending = Change & { flight?: string }
export type Cursor = [number, number]
export const syncEvents = new EventTarget()
async function write(entries: Mutation[], missingOnly = false) {
  if (!entries.length) return
  const database = await db()
  const names = entries.map(e => e[0])
  const tx = database.transaction([...new Set(account ? [...names,'pending','versions'] : names)], 'readwrite')
  let changed = false
  for (const [store, key, value] of entries) {
    const target = tx.objectStore(store)
    const old = await target.get(key)
    // null is a tombstone: importing an old backup must not resurrect a completed draft.
    if ((missingOnly && old !== undefined) || JSON.stringify(old) === JSON.stringify(value)) continue
    await target.put(value,key)
    if (account) {
      const id = store + ':' + encodeURIComponent(key)
      const pending = tx.objectStore('pending')
      const previous: Pending | undefined = await pending.get(id)
      const prev = await tx.objectStore('versions').get(id) ?? ''
      await pending.put({body:JSON.stringify(value), rev:crypto.randomUUID(), prev, flight:previous?.flight},id)
      changed = true
    }
  }
  await tx.done
  if (changed) syncEvents.dispatchEvent(new Event('queued'))
}
export const persistPack = async (pack: Pack) => { await (await db('packs')).add('packs',pack,pack.id) }
export async function pendingKeys() {
  return (await db()).getAllKeys('pending',undefined,100) as Promise<string[]>
}
export async function sending(id: string): Promise<Pending | undefined> {
  const tx = (await db()).transaction('pending','readwrite')
  const item: Pending | undefined = await tx.store.get(id)
  if (item) await tx.store.put({...item,flight:item.rev},id)
  await tx.done
  return item
}
export async function cursor(): Promise<Cursor | undefined> { return (await db()).get('versions','cursor') }
export async function conflicts(): Promise<Mutation[]> { return (await db()).getAll('conflicts') }
export async function applyRemote(id: string, item: Change, at?: Cursor) {
  const [name,encoded] = id.split(':')
  if (!localStores.slice(1).includes(name) || !encoded) throw Error('Nieznany wpis')
  const key = decodeURIComponent(encoded)
  const value = JSON.parse(item.body)
  const tx = (await db()).transaction([name,'pending','versions','conflicts'],'readwrite')
  const versions = tx.objectStore('versions')
  const queue = tx.objectStore('pending')
  const prev = await versions.get(id)
  const priorTime: Cursor | undefined = await versions.get('time:'+id)
  // Another tab may already have applied a later server snapshot.
  if (at && priorTime && (priorTime[0] > at[0] || (priorTime[0] === at[0] && priorTime[1] > at[1]))) return false
  const pending: Pending | undefined = await queue.get(id)
  let changed = false
  if (at) {
    const last: Cursor | undefined = await versions.get('cursor')
    if (!last || at[0]>last[0] || (at[0]===last[0] && at[1]>last[1])) await versions.put(at,'cursor')
  }
  if (prev !== item.rev) {
    if (pending && pending.flight === item.rev && pending.rev !== item.rev) {
      // The user typed again while the previous write was travelling.
      await queue.put({...pending,prev:item.rev,flight:undefined},id)
    } else {
      if (pending) {
        if (pending.body !== item.body && key !== 'resume') {
          await tx.objectStore('conflicts').put([name,key,JSON.parse(pending.body)],pending.rev)
        }
        await queue.delete(id)
      }
      const target = tx.objectStore(name)
      if (JSON.stringify(await target.get(key)) !== item.body) {
        await target.put(value,key)
        changed = true
      }
    }
    if (at) await versions.put(at,'time:'+id)
    await versions.put(item.rev,id)
  }
  await tx.done
  return changed
}
export const put = (store: Store, id: string, value: unknown) => write([[store, id, value]])
export const persistAttempts = (attempts: Attempt[], draft?: string, exam?: Exam) => write([
  ...attempts.map((a): Mutation => ['attempts', a.id, a]),
  ...(draft ? [['drafts', draft, null] as Mutation] : []),
  ...(exam ? [['exams', exam.id, exam] as Mutation] : []),
])
export interface Backup { resume?: string; version: 1; attempts: Attempt[]; exams: Exam[]; settings: Settings; drafts: Draft[] }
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

export function validRoute(route: unknown): route is string {
  return typeof route === 'string' && /^#\/(learn|tasks|simulation|atlas|reviews)(\/[^?#]*)?$/.test(route) && route.length < 1024
}
async function snapshot(database: Awaited<ReturnType<typeof db>>): Promise<Backup> {
  const tx = database.transaction(localStores.slice(1))
  const [attempts, exams, drafts, settings, resume] = await Promise.all([
    tx.objectStore('attempts').getAll(), tx.objectStore('exams').getAll(), tx.objectStore('drafts').getAll(),
    tx.objectStore('settings').get('settings'), tx.objectStore('settings').get('resume')
  ])
  return {version:1, attempts, exams, settings:settings ?? defaults, drafts:drafts.filter(Boolean), resume}
}
export async function backup() { return snapshot(await db()) }
export async function migrateGuest() {
  if (!account) throw Error('Zaloguj się do konta.')
  await merge(await snapshot(await db('packs')))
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
  await merge(b)
}
async function merge(b: Backup) {
  await write([
    ...b.attempts.map((a): Mutation => ['attempts', a.id, a]),
    ...b.exams.map((e): Mutation => ['exams', e.id, e]),
    ...b.drafts.map((d): Mutation => ['drafts', d.id, d]),
    ['settings', 'settings', b.settings],
    ...(validRoute(b.resume) ? [['settings','resume',b.resume] as Mutation] : []),
  ], true)
}
