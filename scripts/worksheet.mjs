// Extract a source/answer key for review, or package a reviewed worksheet.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'
import { zipSync } from 'fflate'

const [command, first, second, third] = process.argv.slice(2)
if (command === 'extract' && first && second) {
  const target = resolve(second)
  mkdirSync(target,{recursive:true})
  const sources = [[first,'source'],...(third ? [[third,'key']] : [])]
  for (const [,name] of sources) {
    if (existsSync(join(target,name+'.pdf'))) throw Error('Katalog ma już plik '+name+'.pdf')
  }
  for (const [file,name] of sources) {
    copyFileSync(file,join(target,name+'.pdf'))
    execFileSync('pdftotext',['-layout','-enc','UTF-8',file,join(target,name+'_transcription.txt')])
  }
  console.log('Wyodrębniono tekst do sprawdzenia z PDF-em. Dane do ćwiczeń przygotuj według DATA_CONTRACT.md.')
} else if (command === 'pack' && first && second) {
  const dir = resolve(first)
  const files = {}
  const schema = JSON.parse(readFileSync(new URL('../public/materialy/schema.json',import.meta.url),'utf8'))
  const validate = new Ajv2020({allErrors:true}).compile(schema)
  for (const type of ['questions','topics','learning_materials']) {
    const path = type+'.json'
    const bytes = existsSync(join(dir,path)) ? readFileSync(join(dir,path)) :
      type === 'learning_materials' ? Buffer.from(JSON.stringify({schema_version:'1.0.0',dataset_type:type,items:[]})) : null
    if (!bytes) throw Error('Brak '+path)
    const data = JSON.parse(bytes.toString())
    if (data.dataset_type !== type || !validate(data)) throw Error(path+' '+JSON.stringify(validate.errors))
    files[path] = bytes
  }
  const questions = JSON.parse(files['questions.json'])
  const review = JSON.parse(readFileSync(join(dir,'exercise_review.json'),'utf8'))
  if (review.version !== 1 || questions.parents.some(parent=>!review.texts?.[parent.id]?.trim()))
    throw Error('Każde zadanie wymaga polecenia ćwiczeniowego sprawdzonego z PDF-em.')
  for (const file of readdirSync(dir,{recursive:true,withFileTypes:true})) {
    if (!file.isFile()) continue
    const absolute = join(file.parentPath,file.name)
    const path = relative(dir,absolute).split(sep).join('/')
    if (/^(exercise_review\.json|source\.pdf|key\.pdf|illustrations\/.+\.(png|jpe?g|webp|gif))$/i.test(path))
      files[path] = readFileSync(absolute)
  }
  for (const image of Object.values(review.assets ?? {})) {
    if (!Object.hasOwn(files,image)) throw Error('Brak przejrzanej ilustracji '+image)
  }
  const missing = questions.items.filter(q=>q.answer === null)
  writeFileSync(second,zipSync(files),{flag:'wx'})
  console.log(second+' · '+questions.parents.length+' zadań, '+missing.length+' podpunktów bez klucza. Sprawdź ZIP w aplikacji.')
} else {
  console.error('Użycie: worksheet.mjs extract ARKUSZ.pdf KATALOG [KLUCZ.pdf] albo worksheet.mjs pack KATALOG PAKIET.zip')
  process.exitCode = 1
}
