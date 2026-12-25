import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import type { Parent, Question } from '../src/data'

for (const part of [2,3]) {
  const {parents,items}: {parents:Parent[];items:Question[]} = JSON.parse(readFileSync(
    new URL('../public/materialy-li-p'+part+'/questions.json',import.meta.url),'utf8'
  ))
  test('official LI part '+part+' accepts all qualified answers and preserves progress',async ({page})=>{
    await page.setViewportSize({width:375,height:812})
    for (const parent of parents) {
      await page.goto('#/tasks/'+parent.id)
      await expect(page.getByRole('heading',{name:'Polecenie i materiały'})).toBeVisible()
      for (const q of items.filter(q=>q.parent_id===parent.id)) {
        const field = page.locator('[id="'+q.id+'"]')
        if (Array.isArray(q.answer)) {
          for (const label of q.answer) await field.getByRole('checkbox',{name:String(label),exact:true}).check()
        } else if (await field.getByRole('combobox').count()) {
          await field.getByRole('combobox').selectOption(String(q.answer))
        } else if (await field.getByRole('radio').count()) {
          await field.getByRole('radio',{name:String(q.answer),exact:true}).check()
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
    await page.goto('#/tasks')
    await expect(page.locator('.library-overview').getByText('Rozwiązane 3/36 · Opanowane 3/36')).toBeVisible()
  })
}
