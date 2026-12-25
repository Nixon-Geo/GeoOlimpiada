import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import type { Parent, Question } from '../src/data'

for (const [folder, count] of [['materialy-li-p1',59],['materialy-p2',53]] as const) {
  const path = new URL('../public/'+folder+'/questions.json',import.meta.url)
  const data: { parents: Parent[], items: Question[] } = JSON.parse(readFileSync(path,'utf8'))
  test(folder+' accepts all reviewed answers on a phone', async ({page}) => {
    expect(data.items).toHaveLength(count)
    await page.setViewportSize({width:375,height:812})
    for (const parent of data.parents) {
      await page.goto('#/tasks/'+parent.id)
      const sheet = page.locator('.task-main .exercise-layout')
      await expect(sheet).toBeVisible()
      await expect(sheet.locator('[data-verdict]')).toHaveCount(0)
      for (const image of await sheet.locator('img').all()) {
        await image.scrollIntoViewIfNeeded()
        await expect.poll(()=>image.evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
      }
      for (const q of data.items.filter(q=>q.parent_id===parent.id)) {
        const part = sheet.locator('#'+q.id)
        if (await part.locator('select').count()) {
          await part.locator('select').selectOption(String(q.answer))
        } else if (await part.getByRole('radio').count()) {
          await sheet.locator('input[name="'+q.id+'"][value="'+q.answer+'"]').check()
        } else if (Array.isArray(q.answer)) {
          if (await part.getByRole('checkbox').count()) {
            for (const city of q.answer) await part.getByLabel(String(city)).check()
          } else {
            for (const [i,value] of [...q.answer].reverse().entries()) await part.locator('input').nth(i).fill(String(value))
          }
        } else {
          await part.locator('input').fill(q.answer==='0:19' ? '00:19' : String(q.answer))
        }
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
      await expect(sheet.locator('[data-verdict]')).toHaveCount(0)
      await page.getByRole('button',{name:'Sprawdź odpowiedzi'}).click()
      await expect(page.getByText(/100% skuteczności/)).toBeVisible()
      await expect(sheet.locator('[data-verdict="incorrect"]')).toHaveCount(0)
    }
  })
}

test('two exercises numbered 8 have separate drafts offline',async ({page,context})=>{
  await page.goto('#/tasks/OG_051_II_P1_Q08')
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller)), { timeout: 20_000 }).toBe(true)
  await context.setOffline(true)
  const madrid = page.getByLabel('Madryt-Barajas (MAD) · mile morskie')
  await madrid.selectOption('1225')
  await page.goto('#/tasks/OG_052_II_P2_Q08')
  const country = page.getByLabel('Literą A na mapie oznaczono ...')
  await country.fill('Szwajcaria')
  await page.goto('#/tasks/OG_051_II_P1_Q08')
  await page.reload()
  await expect(madrid).toHaveValue('1225')
  await page.goto('#/tasks/OG_052_II_P2_Q08')
  await expect(country).toHaveValue('Szwajcaria')
})

test('both new simulations load the right paper and keep diagram answers',async ({page})=>{
  for (const [title,label,value] of [
    ['LI Olimpiada Geograficzna · część 1','Słupek 1 od lewej','Polska'],
    ['LII Olimpiada Geograficzna · część 2','Wiersz 1, kolumna 2','Bruksela']
  ]) {
    await page.goto('#/simulation')
    await page.locator('.cards-grid section').filter({hasText:title}).getByRole('button',{name:'Rozpocznij symulację'}).click()
    if (value === 'Bruksela') await page.getByRole('button',{name:'Zadanie 9',exact:true}).click()
    const field = page.getByRole('combobox',{name:label})
    await field.selectOption(value)
    await page.getByRole('button',{name:/Powiększ/}).first().click()
    await expect(page.getByRole('dialog').getByRole('combobox',{name:label})).toHaveValue(value)
    await page.keyboard.press('Escape')
    await page.reload()
    await expect(field).toHaveValue(value)
    await expect(field).not.toHaveAttribute('data-verdict','correct')
  }
})
