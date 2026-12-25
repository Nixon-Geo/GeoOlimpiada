import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import folders from '../src/content/worksheet-folders'
import type { Parent, Question } from '../src/data'

for (const folder of folders.filter(f=>f.startsWith('materialy-') && !['materialy-li-p1','materialy-p2','materialy-p3'].includes(f))) {
  const {parents,items}: {parents:Parent[];items:Question[]} = JSON.parse(readFileSync(
    new URL('../public/'+folder+'/questions.json',import.meta.url),'utf8'
  ))
  test(folder+' accepts all official keys and preserves progress',async ({page})=>{
    test.setTimeout(60_000)
    await page.setViewportSize({width:375,height:812})
    for (const parent of parents) {
      await page.goto('#/tasks/'+parent.id)
      await expect(page.getByRole('heading',{name:'Polecenie i materiały'})).toBeVisible()
      for (const q of items.filter(q=>q.parent_id===parent.id)) {
        const field = page.locator('[id="'+q.id+'"]')
        await expect(field).toBeVisible()
        if (Array.isArray(q.answer)) {
          for (const label of q.answer) await field.getByRole('checkbox',{name:String(label),exact:true}).check()
        } else if (await field.getByRole('combobox').count()) {
          await field.getByRole('combobox').selectOption(String(q.answer))
        } else if (await field.getByRole('radio').count()) {
          await field.locator('input[type=radio]').filter({visible:true}).evaluateAll((radios,value)=>{
            const item = radios.find(r => (r as HTMLInputElement).value === value) as HTMLInputElement | undefined
            if (!item) throw new Error('Brak wariantu '+value)
          },String(q.answer))
          await field.locator('input[type=radio][value='+JSON.stringify(String(q.answer))+']').check()
        } else {
          await field.getByRole('textbox').fill(String(q.answer))
        }
      }
      await page.getByRole('button',{name:'Sprawdź odpowiedzi'}).click()
      await expect(page.getByText(/100% skuteczności/)).toBeVisible()
      await expect(page.getByRole('link',{name:/Oficjalny klucz/}).first()).toHaveAttribute('href',/olimpiadageograficzna\.edu\.pl.+#page=/)
      await page.getByRole('button',{name:'Zapisz wynik'}).click()
      await expect(page.getByRole('heading',{name:'Wynik zapisany'})).toBeVisible()
    }
    await page.goto('#/tasks/opanowane')
    await expect(page.locator('.queue-item')).toHaveCount(parents.length)
  })
}
