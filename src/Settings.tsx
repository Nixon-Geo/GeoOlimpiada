import { Account } from './Account'
import { useState } from 'react'
import { Archive, CalendarDays, Check, Download, FileUp, Monitor, Moon, Sun } from 'lucide-react'
import type { Pack } from './data'
import { importZip } from './data'
import { backup, restore, type Settings as Preferences } from './storage'
import { Heading } from './ui'
import { SourceLink } from './Learn'

export function Settings({ preferences, change, packs, add, reload }: {
  preferences: Preferences; change: (s: Preferences) => Promise<void>; packs: Pack[]; add: (p: Pack) => Promise<void>; reload: () => Promise<void>
}) {
  const [message,setMessage] = useState('')
  const [failed,setFailed] = useState(false)
  const [busy,setBusy] = useState(false)
  const [minutes,setMinutes] = useState(String(preferences.minutes))
  const [date,setDate] = useState(preferences.date)
  async function run(action: () => Promise<string>) {
    setBusy(true);setFailed(false);setMessage('')
    try { setMessage(await action()) }
    catch (error) { setFailed(true);setMessage(error instanceof Error ? error.message : 'Nie udało się zapisać danych.') }
    finally { setBusy(false) }
  }
  const importBatch = (files: File[]) => run(async () => {
    const imported = new Set(packs.map(pack=>pack.id))
    const parents = new Set(packs.flatMap(pack=>pack.parents.map(parent=>parent.id)))
    const parts = new Set(packs.flatMap(pack=>pack.questions.map(q=>q.id)))
    const results: string[] = []
    let failures = 0
    for (const file of files) {
      try {
        const pack = await importZip(file)
        if (imported.has(pack.id)) throw Error('Ten arkusz jest już w bibliotece.')
        if (pack.parents.some(parent=>parents.has(parent.id)) || pack.questions.some(q=>parts.has(q.id))) throw Error('Identyfikatory zadań kolidują z innym pakietem.')
        await add(pack)
        imported.add(pack.id)
        pack.parents.forEach(parent=>parents.add(parent.id))
        pack.questions.forEach(q=>parts.add(q.id))
        results.push('Zaimportowano ' + pack.name + ' · ' + pack.parents.length + ' zadań · ' + pack.warnings.length + ' uwag do pakietu.')
      } catch (error) {
        failures++
        results.push(file.name + ' — ' + (error instanceof Error ? error.message : 'Błąd importu'))
      }
    }
    setFailed(failures > 0)
    return results.join('\n')
  })
  const restoreBackup = (file: File) => run(async () => {
    await restore(file)
    await reload()
    return 'Przywrócono postępy. Istniejące wpisy o tych samych identyfikatorach zachowano.'
  })
  function download() {
    return run(async () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(await backup(),null,2)],{type:'application/json'}))
      const a = document.createElement('a');a.href=url;a.download='geo-olimpiada-postepy.json';a.click()
      setTimeout(() => URL.revokeObjectURL(url),2000)
      return 'Utworzono kopię postępów.'
    })
  }
  return <><Heading title="Ustawienia">Dopasuj naukę i zarządzaj materiałami oraz postępami.</Heading>
    <Account reload={reload}/>
    {message && <div className={'import-report notice ' + (failed ? 'warning' : 'positive')} role={failed?'alert':'status'}>{message}</div>}
    <div className="dashboard-body">
      <section className="panel padded"><h2><CalendarDays size={18}/> Plan nauki</h2>
        <form className="stack form" onSubmit={e=>{ e.preventDefault();run(async()=>{ await change({...preferences,minutes:Number(minutes),date});return 'Zapisano plan nauki.' })}}>
          <label>Minuty nauki dziennie<input type="number" min={5} max={240} required value={minutes} onChange={e => setMinutes(e.target.value)} /></label>
          <label>Data II etapu<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
          <p className="muted">Do ustawienia daty licznik pokazuje dni do początku lutego 2027.</p>
          <button className="button primary" disabled={busy}><Check size={17}/> Zapisz plan</button>
        </form></section>
      <section className="panel padded"><h2><Sun size={18}/> Wygląd</h2><div className="segmented">
        {([['light','Jasny',Sun],['dark','Ciemny',Moon],['system','Systemowy',Monitor]] as const).map(([theme,label,Icon]) => <button key={theme} aria-pressed={preferences.theme===theme} disabled={busy} onClick={()=>run(async()=>{await change({...preferences,theme});return 'Zapisano motyw.'})}><Icon size={16}/>{label}</button>)}
      </div><h3>Tryb offline</h3><p className="muted">Po pierwszym wczytaniu wersji produkcyjnej aplikacja zapisuje zasoby w przeglądarce. Dodanie do ekranu głównego jest dostępne w menu obsługiwanej przeglądarki.</p></section>
      <section className="panel padded"><h2><Archive size={18}/> Pakiety edukacyjne</h2><p className="muted">Import ZIP umożliwia wybór kilku gotowych arkuszy naraz i sprawdza format 1.0.0, powiązania, duplikaty oraz dostępność ilustracji.</p>
        <label className="button secondary upload"><FileUp size={17}/> Importuj pakiet ZIP<input aria-label="Importuj pakiet ZIP" type="file" accept=".zip,application/zip" multiple disabled={busy} onChange={e=>{if(e.target.files?.length)void importBatch(Array.from(e.target.files));e.target.value=''}} /></label>
        {packs.map(p => <details className="package-details" key={p.id}><summary>{p.name} · część {p.session}</summary><p className="muted">{p.parents.length} zadań · {p.questions.length} jedn. · {p.lessons.length} lekcji</p><ul>{p.warnings.map(w=><li key={w}>{w}</li>)}</ul>{(p.base || p.assets['source.pdf']) && <SourceLink path="source.pdf" pack={p}>Oryginalny arkusz z kluczem (PDF)</SourceLink>}</details>)}
      </section>
      <section className="panel padded"><h2><Download size={18}/> Kopia postępów</h2><p className="muted">Próby, szkice, symulacje i preferencje są zapisane lokalnie. Na innym urządzeniu najpierw dodaj te same pakiety edukacyjne.</p>
        <div className="task-actions"><button className="button primary" onClick={download} disabled={busy}><Download size={17}/> Eksportuj</button>
          <label className="button secondary upload"><FileUp size={17}/> Przywróć kopię<input aria-label="Przywróć kopię" type="file" accept=".json,application/json" disabled={busy} onChange={e=>{if(e.target.files?.[0])restoreBackup(e.target.files[0]);e.target.value=''}}/></label></div>
      </section>
    </div>
  </>
}
