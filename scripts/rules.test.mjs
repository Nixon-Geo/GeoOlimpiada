import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, collection, getDocs, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore'

const env = await initializeTestEnvironment({projectId:'demo-geo-rules',firestore:{
  host:'127.0.0.1', port:8181, rules:readFileSync('firestore.rules','utf8')
}})
try {
  await env.clearFirestore()
  const allow = 'approved/a@example.org'
  await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),allow),{active:true}))
  const auth = (uid,email='a@example.org',verified=true,provider='google.com') =>
    env.authenticatedContext(uid,{email,email_verified:verified,firebase:{sign_in_provider:provider}}).firestore()
  const db = auth('a')
  const path = 'users/a/progress/'
  const d = doc(db,path+'drafts:1')
  const record = (prev='') => ({prev,rev:randomUUID(),body:'{}',updated:serverTimestamp()})
  const first = record()
  await assertSucceeds(setDoc(d,first))
  await assertSucceeds(getDocs(collection(db,path)))
  await assertSucceeds(setDoc(d,record(first.rev)))
  await assertFails(setDoc(d,record(first.rev)))
  await assertFails(deleteDoc(d))
  await assertFails(getDoc(doc(db,allow)))
  await assertFails(setDoc(doc(db,'approved/b@example.org'),{active:true}))
  await assertFails(setDoc(doc(db,path+'packs:test'),record()))
  const attempt = doc(db,path+'attempts:1')
  await assertSucceeds(setDoc(attempt,first))
  await assertFails(setDoc(attempt,record(first.rev)))
  for(const other of [auth('b'),auth('a','b@example.org'),auth('a',undefined,false),auth('a',undefined,true,'password'),env.unauthenticatedContext().firestore()]) {
    await assertFails(getDocs(collection(other,path)))
    await assertFails(getDoc(doc(other,path+'drafts:1')))
    await assertFails(setDoc(doc(other,path+'drafts:2'),record()))
  }
  await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),allow),{active:false}))
  await assertFails(getDoc(d))
  await assertFails(setDoc(doc(db,path+'drafts:3'),record()))
  console.log('Rules OK')
} finally { await env.cleanup() }
