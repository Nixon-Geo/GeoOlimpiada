import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import type { Question } from '../src/data'
import { scoreResponse } from '../src/learning'

const items: Question[] = JSON.parse(readFileSync(new URL('../public/materialy-p3/questions.json',import.meta.url),'utf8')).items

test('LII 21B accepts the official interval and 18 accepts RFN', () => {
  const share = items.find(q => q.id.endsWith('Q21_B3'))!
  for (const input of ['21,5','22.1','22,7 %']) expect(scoreResponse(share,input)).toBe(1)
  for (const input of ['21,4','22.8','', '22abc']) expect(scoreResponse(share,input)).toBe(0)
  expect(scoreResponse(items.find(q => q.id.endsWith('Q18_5'))!, 'RFN')).toBe(1)
})

test('LII part 3 on mobile shows reviewed illustrations and grades all 46 fields', async ({page}) => {
  await page.setViewportSize({width:375,height:812})
  expect(items).toHaveLength(46)
  for (let i=16; i<=22; i++) {
    await page.goto('#/tasks/OG_052_II_P3_Q'+i)
    const sheet = page.locator('.task-main')
    const questions = items.filter(q => q.question_number === i)
    await expect(sheet.locator('.layout-response')).toHaveCount(questions.length)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
    for (const img of await sheet.locator('img').all()) {
      await img.scrollIntoViewIfNeeded()
      await expect.poll(()=>img.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    }
    for (const q of questions) {
      const field = sheet.locator('#'+q.id)
      if (await field.locator('select').count()) await field.locator('select').selectOption(String(q.answer))
      else await field.locator('input').fill(q.id.endsWith('Q21_B3') ? '21,5' : String(q.answer))
    }
    await expect(sheet.locator('[data-verdict]')).toHaveCount(0)
    await page.getByRole('button',{name:'Sprawdź odpowiedzi'}).click()
    await expect(page.getByText(/100% skuteczności/)).toBeVisible()
    await expect(sheet.locator('.layout-response [data-verdict="correct"]')).toHaveCount(questions.length)
  }
})

test('part 3 simulation is available offline and keeps answers after reload', async ({page,context}) => {
  await page.goto('#/simulation')
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await page.locator('section').filter({hasText:'część 3'}).getByRole('button',{name:'Rozpocznij symulację'}).click()
  const first = page.getByRole('combobox',{name:'Lewa górna mapa'})
  await first.selectOption('C – linie kolejowe')
  await page.reload()
  await expect(first).toHaveValue('C – linie kolejowe')
  await expect(first).not.toHaveAttribute('data-verdict','correct')
  await page.getByRole('button',{name:'Zakończ symulację'}).click()
  await page.getByRole('button',{name:'Zakończ i sprawdź'}).click()
  await page.getByRole('button',{name:'Zapisz wynik'}).click()
  await expect(page.getByText(/1\/46 uzupełnionych · 2% skuteczności/)).toBeVisible()
})

test('task 16 lets the learner change a map letter while zoomed', async ({page}) => {
  await page.goto('#/tasks/OG_052_II_P3_Q16')
  const tiles = page.locator('.network-grid .network-tile')
  await expect(tiles).toHaveCount(4)
  const field = tiles.first().getByRole('combobox')
  await field.selectOption('C – linie kolejowe')
  await tiles.first().getByRole('button').click()
  const modal = page.getByRole('dialog')
  await expect(modal.getByRole('combobox')).toHaveValue('C – linie kolejowe')
  await modal.getByRole('combobox').selectOption({label:'B'})
  await modal.getByRole('button',{name:'Zamknij'}).click()
  await expect(field).toHaveValue('B – gazociągi przesyłowe i tranzytowe')
  await page.getByRole('button',{name:'Sprawdź odpowiedzi'}).click()
  await expect(field).toBeDisabled()
  await expect(field).toHaveAttribute('data-verdict','incorrect')
})
