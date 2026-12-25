import { record, type Question, type Value } from './data'

export type Legend = Map<string,string>

const codePattern = '[A-Za-z]|[0-9]{1,2}'
const codeOnly = new RegExp('^(?:' + codePattern + ')$')

// Restrict inference to explicit codes in lists. Ignore conflicting definitions
// unless the archive supplies the wording for this particular field.
export function readLegend(text: string, explicit?: Record<string,string>): Legend {
  const marker = new RegExp('(?:^|[\\s;,])(' + codePattern + ')(?:[ \\t]+[–—-][ \\t]+|\\)[ \\t]+)', 'g')
  const result: Legend = new Map()
  const ambiguous = new Set<string>()
  for (const line of text.split('\n')) {
    const matches = [...line.matchAll(marker)]
    matches.forEach((match,i)=>{
      const code = match[1]
      const label = line.slice(match.index+match[0].length,matches[i+1]?.index ?? line.length).trim().replace(/[;,]$/,'').trim()
      if (label.length < 2 || /[.…]{2}|\{\{/.test(label)) return
      if (result.has(code) && result.get(code)!==label) ambiguous.add(code)
      result.set(code,label)
    })
  }
  for(const code of ambiguous) result.delete(code)
  if (result.size < 2) result.clear()
  for (const [code,label] of Object.entries(explicit ?? {})) result.set(code,label)
  return result
}

export function optionLabel(value: Value, legend: Legend, question?: Question, field?: string) {
  const code = String(value).trim().replace(/\s+/g,' ')
  const data = record(question?.data)
  const options = Array.isArray(data.options) ? data.options : []
  const labels = data.option_labels
  const metadata = record(data.option_texts)
  const explicit = (field ? record(metadata[field])[code] : undefined) ?? metadata[code]
  const alias = Array.isArray(labels) ? labels[options.indexOf(value)] : undefined
  if (typeof explicit === 'string' && explicit) return code + ' – ' + explicit
  if (typeof alias === 'string' && alias !== code) return codeOnly.test(code) ? code + ' – ' + alias : alias
  const shared = legend.get(code)
  if (shared) return code + ' – ' + shared
  if (options.length === 2 && options.includes('P') && options.includes('F')) {
    if (code === 'P') return 'P – prawda'
    if (code === 'F') return 'F – fałsz'
  }
  if (options.length === 4 && ['N','S','E','W'].every(direction=>options.includes(direction))) {
    const directions: Record<string,string> = {N:'północ',S:'południe',E:'wschód',W:'zachód'}
    if (directions[code]) return code + ' – ' + directions[code]
  }
  return code
}
