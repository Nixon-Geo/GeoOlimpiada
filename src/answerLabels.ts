import { record, type Question, type Value } from './data'

export type Legend = Map<string,string>

// Read only adjacent, distinct labels from the reviewed wording. A repeated
// label with a different meaning is ambiguous and needs explicit metadata.
export function readLegend(text: string): Legend {
  const pattern = /(?:^|\n|,\s*|:\s*)([A-Za-z])\s+[–—-]\s+([^\n]+?)(?=,\s*[A-Za-z]\s+[–—-]|\n|$)/gm
  const entries = [...text.matchAll(pattern)].filter(([, , label]) =>
    label.trim().length > 1 && !/[.…]{2}|\{\{/.test(label))
  const result: Legend = new Map()
  const ambiguous = new Set<string>()
  if (new Set(entries.map(match=>match[1])).size < 2) return result
  for (const [, code, name] of entries) {
    const label = name.trim()
    if (result.has(code) && result.get(code) !== label) ambiguous.add(code)
    result.set(code,label)
  }
  for (const code of ambiguous) result.delete(code)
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
  if (typeof alias === 'string' && alias !== code) return /^[A-Za-z]$/.test(code) ? code + ' – ' + alias : alias
  return legend.has(code) ? code + ' – ' + legend.get(code) : code
}
