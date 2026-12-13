import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, connectAuthEmulator } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getFirestore, onSnapshot, orderBy, query, serverTimestamp, Timestamp, where, writeBatch, type Unsubscribe } from 'firebase/firestore'
import { applyRemote, cursor, openProfile, pendingKeys, sending, syncEvents, type Change } from './storage'

export const cloud = { email:'', status:'Zapis lokalny', allowed:false, configured:false }
function update(status: string) {
  cloud.status = status
  syncEvents.dispatchEvent(new Event('status'))
}
let auth: ReturnType<typeof getAuth>
export async function initializeCloud() {
  if (import.meta.env.MODE === 'private-preview') return
  const raw = import.meta.env.VITE_FIREBASE_CONFIG
  if (!raw && !import.meta.env.PROD) return
  // Firebase Web SDK identifiers are public. Firestore rules authorize each request.
  const config = raw ? JSON.parse(raw) : {
    apiKey: 'AIzaSyCSV1mf4QkXQwe4WnvC_KlY6h_9VQdpNyw',
    authDomain: 'geoolimpiada-418d4.firebaseapp.com',
    projectId: 'geoolimpiada-418d4',
    appId: '1:471845453461:web:c08be396893fb1f5e3259c',
  }
  if (!config.projectId || !config.authDomain || !config.apiKey || !config.appId) throw Error()
  const app = initializeApp(config)
  auth = getAuth(app)
  const db = getFirestore(app)
  if (import.meta.env.DEV && config.projectId === 'demo-geoolimpiada' && location.hostname === 'localhost') {
    connectAuthEmulator(auth,'http://localhost:9099',{disableWarnings:true})
    connectFirestoreEmulator(db,'127.0.0.1',8181)
  }
  cloud.configured = true
  let initialized = false
  await new Promise<void>(resolve => {
    onAuthStateChanged(auth, user => {
      if (initialized) { location.reload(); return }
      initialized = true
      if (user) {
        cloud.email = user.email ?? user.uid
        openProfile(config.projectId,user.uid)
        synchronize(collection(db,'users',user.uid,'progress'))
      }
      resolve()
    })
  })
}
export async function login() {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({prompt:'select_account'})
  await signInWithPopup(auth,provider)
}
export async function logout() { await signOut(auth) }

function synchronize(records: ReturnType<typeof collection>) {
  let stop: Unsubscribe | undefined
  let generation = 0
  let ready = false
  let flushing = false
  let delay = 5000
  let retryTimer: number, saveTimer: number
  let lastEdit = 0
  let writeRejected = false
  function fail(error: unknown) {
    ready = false
    stop?.()
    generation++
    const code = (error as {code?:string})?.code
    if (code === 'permission-denied') cloud.allowed = false
    update(code === 'permission-denied' ? 'Brak dostępu' : code === 'resource-exhausted' ? 'Limit Firebase' : 'Zapis lokalny')
    clearTimeout(retryTimer)
    retryTimer = window.setTimeout(start,code === 'permission-denied' ? 300000 : delay)
    delay = Math.min(delay*2,300000)
  }
  function schedule() {
    clearTimeout(saveTimer)
    if (ready && !flushing) saveTimer = window.setTimeout(flush,Math.max(0,lastEdit+1800-Date.now()))
  }
  async function flush() {
    if (!ready || flushing || !navigator.onLine) return
    flushing = true
    const session = generation
    try {
      const keys = await pendingKeys()
      if (!keys.length) {
        if (session === generation && ready) update('Zsynchronizowano')
        return
      }
      update('Synchronizacja…')
      const batch = writeBatch(records.firestore)
      let size = 0
      for (const id of keys) {
        const change = await sending(id)
        if (!change) continue
        const {body,rev,prev} = change
        batch.set(doc(records,id),{body,rev,prev,updated:serverTimestamp()})
        size += body.length
        if (size > 1500000) break
      }
      // The rules compare prev with the server revision atomically. Only a
      // confirmed listener snapshot may remove the durable local queue entry.
      if (session === generation && size) {
        await batch.commit()
        writeRejected = false
      }
    } catch (error) {
      if (session !== generation) return
      // A stale revision can be rejected just before the listener receives
      // the other device's change. Read it once before reporting access loss.
      if ((error as {code?:string}).code === 'permission-denied' && !writeRejected) {
        writeRejected = true
        void start()
      } else fail(error)
    } finally {
      flushing = false
      if (ready && (await pendingKeys()).length) {
        clearTimeout(saveTimer)
        saveTimer = window.setTimeout(flush,Math.max(1000,lastEdit+1800-Date.now()))
      }
    }
  }
  async function start() {
    clearTimeout(retryTimer)
    stop?.()
    ready = false
    const session = ++generation
    if (!navigator.onLine) { update('Tryb offline'); return }
    update('Łączenie…')
    try {
      const at = await cursor()
      if (generation !== session) return
      const changes = at ? query(records,where('updated','>=',new Timestamp(...at))) : query(records,orderBy('updated'))
      let chain = Promise.resolve()
      let initial = true
      stop = onSnapshot(changes,{includeMetadataChanges:true}, snapshot => {
        chain = chain.then(async () => {
          if (generation !== session) return
          if (snapshot.metadata.fromCache) { initial = true; ready = false; update('Zapis lokalny'); return }
          const changed = new Set<string>()
          // A cached snapshot may already have delivered "added" events.
          // Reconcile all matching records on the first server response.
          const rows = initial ? snapshot.docs.map(doc=>({doc,type:'added'})) : snapshot.docChanges({includeMetadataChanges:true})
          initial = false
          for (const {doc:row,type} of rows) {
            if (generation !== session) return
            if (type === 'removed' || row.metadata.hasPendingWrites) continue
            const item = row.data() as Change & {updated: Timestamp}
            const time = item.updated
            if (await applyRemote(row.id,item,[time.seconds,time.nanoseconds])) changed.add(row.id)
          }
          if (generation !== session) return
          if (changed.size) syncEvents.dispatchEvent(new CustomEvent('remote',{detail:changed}))
          ready = cloud.allowed = true
          delay = 5000
          if (!snapshot.metadata.hasPendingWrites) schedule()
        }).catch(e => { if (session === generation) fail(e) })
      }, e => { if (session === generation) fail(e) })
    } catch (e) { if (session === generation) fail(e) }
  }
  syncEvents.addEventListener('queued',() => {
    lastEdit = Date.now()
    if (ready) update('Do wysłania')
    schedule()
  })
  syncEvents.addEventListener('retry', start)
  window.addEventListener('online',start)
  window.addEventListener('offline',start)
  void start()
}
