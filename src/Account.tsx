import { useEffect, useState } from 'react'
import { UserRound } from 'lucide-react'
import { cloud, login, logout } from './cloud'
import { conflicts, get, migrateGuest, syncEvents, validRoute } from './storage'

export function Account({reload}: {reload:()=>Promise<void>}) {
  const [message,setMessage] = useState('')
  const [resume,setResume] = useState('')
  const [copies,setCopies] = useState('')
  const [busy,setBusy] = useState(false)
  const {email,status,allowed,configured} = cloud
  useEffect(()=>{
    async function read() {
      const route = await get<string>('settings','resume')
      if (validRoute(route)) setResume(route)
      if (email) {
        const saved = await conflicts()
        if (saved.length) setCopies(JSON.stringify(saved,null,2))
      }
    }
    void read()
    syncEvents.addEventListener('remote',read)
    return ()=>syncEvents.removeEventListener('remote',read)
  },[email,status])
  async function run(action:()=>Promise<void>) {
    setBusy(true)
    setMessage('')
    try { await action() }
    catch (error) {
      const code = (error as {code?:string})?.code
      if (code === 'auth/configuration-not-found' || code === 'auth/operation-not-allowed') {
        setMessage('Logowanie Google wymaga włączenia w Firebase Authentication. Nadal możesz uczyć się lokalnie.')
      } else if (code === 'auth/unauthorized-domain') {
        setMessage('Właściciel musi dodać domenę ' + location.hostname + ' do autoryzowanych domen Firebase Authentication.')
      } else if (code === 'auth/popup-blocked') {
        setMessage('Zezwól na otwieranie okna Google dla tej strony i spróbuj ponownie.')
      } else if (code !== 'auth/popup-closed-by-user') {
        setMessage('Nie udało się dokończyć operacji. Sprawdź połączenie i spróbuj ponownie.')
      }
    }
    finally { setBusy(false) }
  }
  return <section className="panel padded stack" style={{marginBottom:16,overflowWrap:'anywhere'}}>
    <h2><UserRound size={18}/> Konto i synchronizacja</h2>
    <strong>{email || 'Profil lokalny'} · {status}</strong>
    {!configured ? <p>Logowanie Google czeka na konfigurację Firebase. Postępy pozostają w tej przeglądarce.</p>
    : !email ? <><p>Logowanie otworzy oddzielny profil. Po zalogowaniu możesz skopiować do niego swoje dotychczasowe postępy.</p>
      <div><button className="button primary" disabled={busy} onClick={()=>run(login)}>Zaloguj przez Google</button></div></>
    : <>
      <p>{status==='Brak dostępu' ? 'Brak dostępu do synchronizacji. Sprawdź konto Google i połącz się ponownie. Zmiany pozostają na tym urządzeniu.' :
      'Wylogowanie przywróci profil lokalny. Niewysłane zmiany zostaną na urządzeniu do ponownego zalogowania na to samo konto.'}</p>
      <div className="task-actions">
        <button className="button secondary" disabled={busy} onClick={()=>run(logout)}>Wyloguj</button>
        <button className="button secondary" disabled={busy} onClick={()=>syncEvents.dispatchEvent(new Event('retry'))}>Połącz ponownie</button>
      </div>
      {allowed && <details><summary>Przenieś postępy z tej przeglądarki</summary>
        <p>Skopiuj tylko własne dane do konta {email}. Istniejące wpisy konta i oryginał na urządzeniu pozostaną bez zmian.</p>
        <button className="button primary" disabled={busy} onClick={()=>run(async()=>{
          await migrateGuest()
          await reload()
          setMessage('Skopiowano brakujące wpisy. Poczekaj na potwierdzenie synchronizacji.')
        })}>Kopiuj brakujące postępy</button></details>}
      {copies && <p className="notice warning">Wykryto równoczesne zmiany. Zachowano wersję z chmury. <a download="lokalne-wersje.json" href={'data:application/json;charset=utf-8,'+encodeURIComponent(copies)}>Pobierz lokalne wersje</a></p>}
    </>}
    {resume && <div><a className="button secondary" href={resume}>Wróć do ostatniego miejsca nauki</a></div>}
    {message && <p role="status">{message}</p>}
  </section>
}
