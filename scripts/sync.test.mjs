// Run against the local Auth and Firestore emulators only.
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { chromium, expect } from '@playwright/test'
const env = await initializeTestEnvironment({projectId:'demo-geoolimpiada',firestore:{
  host:'127.0.0.1',port:8181,rules:readFileSync('firestore.rules','utf8')
}})
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
const base = 'http://localhost:5187/'
const db = 'http://127.0.0.1:8181/v1/projects/demo-geoolimpiada/databases/(default)/documents/'
async function open() {
  const page = await browser.newPage({ignoreHTTPSErrors:process.env.EMULATOR_PROXY==='1'})
  page.setDefaultTimeout(9000)
  page.on('pageerror', console.error)
  await page.goto(base+'#/settings')
  await page.getByText('Zaloguj przez Google').waitFor()
  await page.evaluate(async()=>{
    const source = performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/storage.ts')
    window.snapshot = (await import(source.name)).backup
  })
  return page
}
async function login(page,email) {
  const popup = page.waitForEvent('popup')
  await page.getByText('Zaloguj przez Google').click()
  const provider = await popup
  await provider.waitForLoadState()
  await provider.getByText(/add new account/i).waitFor()
  if (await provider.getByText(email,{exact:true}).count()) await provider.getByText(email,{exact:true}).first().click()
  else {
    await provider.getByText(/add new account/i).click()
    await provider.locator('#email-input').fill(email)
    await provider.getByText(/sign in with Google.com/i).click()
  }
  await expect(page.getByText(email+' ·',{exact:false})).toBeVisible({timeout:15000})
  await page.evaluate(async()=>{
    const source = performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname==='/src/storage.ts')
    window.snapshot = (await import(source.name)).backup
  })
}
async function allow(email) {
  const res = await fetch(db+'approved/'+email,{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:'{"fields":{"active":{"booleanValue":true}}}'})
  if (!res.ok) throw Error(await res.text())
}
const synced = page=>expect(page.locator('.status-pill')).toHaveText('Zsynchronizowano',{timeout:15000})
const minutes = page=>page.getByLabel('Minuty nauki dziennie')
async function plan(page,time) {
  await minutes(page).fill(time)
  await page.getByText('Zapisz plan').click()
  await expect.poll(()=>page.evaluate(async()=> (await window.snapshot()).settings.minutes)).toBe(Number(time))
  await expect(minutes(page)).toHaveValue(time)
}
try {
  const email = 'a'+Date.now()+'@example.org'
  await allow(email)
  const a = await open()
  await plan(a,'75')
  await login(a,email)
  await synced(a)
  await expect(minutes(a)).toHaveValue('45')
  await a.getByText('Przenieś postępy z tej przeglądarki').click()
  await a.getByText('Kopiuj brakujące postępy').click()
  await expect(minutes(a)).toHaveValue('75')
  await synced(a)
  console.log('Migration OK')
  const b = await open()
  await login(b,email)
  await expect(minutes(b)).toHaveValue('75',{timeout:10000})
  await synced(b)
  console.log('Second profile OK')
  await b.context().setOffline(true)
  await plan(b,'80')
  await b.context().setOffline(false)
  await expect(minutes(a)).toHaveValue('80',{timeout:15000})
  await synced(b)
  console.log('Offline recovery OK')
  await b.context().setOffline(true)
  await plan(b,'85')
  await plan(a,'90')
  await expect(a.locator('.status-pill')).toHaveText('Do wysłania')
  await synced(a)
  await b.context().setOffline(false)
  await expect(minutes(b)).toHaveValue('90',{timeout:15000})
  await expect(b.getByText('Pobierz lokalne wersje')).toBeVisible()
  console.log('Conflict OK')
  const task = base+'#/tasks/OG_052_II_P1_Q02'
  await a.goto(task)
  const field = page=>page.getByRole('combobox',{name:'Góra Świętej Anny — Wiek'})
  await field(a).selectOption('K')
  await expect(b.getByText('Wróć do ostatniego miejsca nauki')).toBeVisible({timeout:10000})
  await b.getByText('Wróć do ostatniego miejsca nauki').click()
  await expect(field(b)).toHaveValue('K',{timeout:10000})
  await a.getByRole('button',{name:'Sprawdź odpowiedzi'}).click()
  await a.getByRole('button',{name:'Zapisz wynik'}).click()
  await expect.poll(()=>b.evaluate(async()=> (await window.snapshot()).attempts.length),{timeout:10000}).toBeGreaterThan(0)
  await expect(field(b)).toHaveValue('')
  console.log('Resume, draft, grade and tombstone OK')
  await a.goto(base+'#/settings')
  await a.getByText('Wyloguj',{exact:true}).click()
  await expect(minutes(a)).toHaveValue('75')
  console.log('Guest intact')
  const second = 'b'+email
  await allow(second)
  await login(a,second)
  await synced(a)
  await expect(minutes(a)).toHaveValue('45')
  await expect.poll(()=>a.evaluate(async()=> (await window.snapshot()).attempts.length)).toBe(0)
  console.log('Independent Google profile OK')
  await a.getByText('Wyloguj',{exact:true}).click()
  await login(a,'blocked'+email)
  await expect(a.locator('.status-pill')).toHaveText('Brak dostępu',{timeout:15000})
  await plan(a,'100')
  console.log('Unapproved profile stays local')
} finally { await browser.close(); await env.cleanup() }
