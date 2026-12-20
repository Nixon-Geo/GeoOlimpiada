import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import type { FeatureCollection, Geometry } from 'geojson'
import 'leaflet/dist/leaflet.css'
import { Compass, LocateFixed, MapPin, Search } from 'lucide-react'
import { Heading } from './ui'
import { atlasTopics, type Catalog } from './data'
import { normalize } from './learning'

type World = FeatureCollection<Geometry, { id: string; name: string }>
interface Place { name: string; lat: number; lon: number; source: string }
const folded = (s: string) => normalize(s).normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('ł','l')
const quizCountries = ['AUT', 'CZE', 'BLR', 'SVK', 'POL', 'LTU', 'SVN', 'HUN']
const defaultStyle: L.PathOptions = { color:'#64877f', weight:0.65, fillColor:'#cadfc8', fillOpacity:0.8 }
const mountains = ['Babia Góra','Śnieżka','Wieżyca','Góra Świętej Anny']
const rockPart: Record<string,string> = {'Babia Góra':'1','Góra Świętej Anny':'2','Śnieżka':'4','Wieżyca':'5'}
const volcanoes = ['Kīlauea','Mauna Loa','Mauna Kea']
export default function Atlas({ initial, data }: { initial?: string; data: Catalog }) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map>(null)
  const polygons = useRef(new Map<string, L.Path>())
  const markers = useRef(new Map<string, L.CircleMarker>())
  const [world,setWorld] = useState<World>()
  const [places,setPlaces] = useState<Place[]>([])
  const [query,setQuery] = useState(initial ?? '')
  const [picked,setPicked] = useState<{id:string;name:string;source?:string}>()
  const [region,setRegion] = useState('Europa')
  const [quiz,setQuiz] = useState<number>()
  const [result,setResult] = useState<{correct:boolean;text:string}>()
  const [error,setError] = useState('')
  const [showPoints,setShowPoints] = useState(true)
  const clicked = useRef<(id:string,name:string) => void>(() => undefined)
  const markersLayer = useRef<L.LayerGroup>(null)
  const list = (world?.features ?? []).map(f => f.properties)
  const choices = [...places.map(p => ({id:'point:' + p.name,name:p.name,source:p.source})),...list]
  const suggestions = query ? choices.filter(c => folded(c.name).includes(folded(query))).slice(0,8) : []
  const points = region === 'Polska' ? mountains : volcanoes
  const pointQuiz = quiz !== undefined && region !== 'Europa'
  const targets = region === 'Europa' ? quizCountries : points.map(name => 'point:' + name)
  const target = quiz === undefined ? undefined : choices.find(x => x.id === targets[quiz])
  const selected = picked?.name ?? ''
  const related = data.topics.filter(t => atlasTopics[t.id] === selected ||
    (mountains.includes(selected) && ['geo.petrology.rocks','geo.regional.poland_mountains'].includes(t.id)) ||
    (volcanoes.includes(selected) && atlasTopics[t.id] === 'Hawaje') ||
    (picked && quizCountries.includes(picked.id) && t.id === 'geo.hydro.europe'))
  function begin() {
    setPicked(undefined)
    setQuery('')
    setResult(undefined)
    setQuiz(0)
    if (region === 'Europa') map.current?.setView([48,17],4)
    else map.current?.fitBounds(places.filter(p => points.includes(p.name)).map(p => [p.lat,p.lon] as L.LatLngTuple),{padding:[30,30],maxZoom:9})
    box.current?.parentElement?.scrollIntoView({block:'center'})
  }
  clicked.current = (id,name) => {
    if (target && (result?.correct || (pointQuiz && !id.startsWith('point:')))) return
    if (target) { setResult({correct:id===target.id,text:id===target.id ? 'Poprawnie: ' + name : 'Wskazano: ' + name + '. Spróbuj ponownie.'}); return }
    setPicked({id,name,source:places.find(p => 'point:' + p.name === id)?.source})
  }
  useEffect(() => {
    const controller = new AbortController()
    Promise.all(['atlas/countries.geojson','atlas/places.json'].map(url => fetch(import.meta.env.BASE_URL + url,{ signal:controller.signal }).then(r => {
      if (!r.ok) throw Error()
      return r.json()
    }))).then(([world,places]) => {setWorld(world);setPlaces(places)}).catch(() => {
      if (!controller.signal.aborted) setError('Nie udało się wczytać danych atlasu.')
    })
    return () => controller.abort()
  },[])
  useEffect(() => {
    if (!world || !box.current) return
    const instance = L.map(box.current,{minZoom:2,maxZoom:9,maxBounds:[[-85,-190],[85,190]],attributionControl:false}).setView([48,17],4)
    map.current = instance
    L.geoJSON(world,{style:defaultStyle,onEachFeature:(f,layer) => {
      polygons.current.set(f.properties.id,layer as L.Path)
      layer.on('click',() => clicked.current(f.properties.id,f.properties.name))
    }}).addTo(instance)
    const points = L.layerGroup().addTo(instance)
    markersLayer.current = points
    for (const p of places) {
      const pin = L.circleMarker([p.lat,p.lon],{radius:5,weight:2,color:'#fff',fillColor:'#147260',fillOpacity:1}).addTo(points)
      markers.current.set('point:' + p.name,pin)
      pin.on('click',() => clicked.current('point:' + p.name,p.name))
    }
    const observer = new ResizeObserver(() => instance.invalidateSize())
    observer.observe(box.current)
    return () => { observer.disconnect(); instance.remove(); map.current=null; polygons.current.clear(); markers.current.clear() }
  },[world,places])
  function focus(item: typeof picked) {
    if (!item || !map.current) return
    const polygon = polygons.current.get(item.id)
    const marker = markers.current.get(item.id)
    if (polygon && 'getBounds' in polygon) map.current.fitBounds((polygon as L.Polygon).getBounds(),{maxZoom:6,padding:[36,36]})
    if (marker) { setShowPoints(true); map.current.setView(marker.getLatLng(),7) }
    setPicked(item);setQuery(item.name)
  }
  useEffect(() => {
    const exact = choices.find(c => initial && folded(c.name) === folded(initial))
    if (exact) focus(exact)
  },[world,places,initial])
  useEffect(() => {
    if (!map.current || !markersLayer.current) return
    const layer = markersLayer.current
    layer.clearLayers()
    for (const [id,pin] of markers.current) {
      if (pointQuiz && !targets.includes(id)) continue
      pin.setStyle({fillColor: picked?.id === id && quiz === undefined ? '#b65308' : '#147260'})
      pin.setRadius(pointQuiz || picked?.id === id ? 10 : 5)
      layer.addLayer(pin)
    }
    if ((showPoints && quiz === undefined) || pointQuiz) layer.addTo(map.current)
    else markersLayer.current.remove()
  },[showPoints,quiz,world,picked,region])
  useEffect(() => {
    for (const [id, polygon] of polygons.current) polygon.setStyle(id === picked?.id && quiz === undefined ? {fillColor:'#38a88a',fillOpacity:0.85,weight:1.6} : defaultStyle)
  },[picked,quiz,world])
  return <>
    <Heading title="Atlas geograficzny">Odkrywaj położenie obiektów i ćwicz orientację przestrzenną.</Heading>
    <div className="detail-grid atlas-grid">
      <section className="panel map-panel"><div className="map-toolbar"><span><MapPin size={17}/> {picked && quiz === undefined ? picked.name : 'Mapa świata'}</span><button className="icon-button" aria-label="Wróć do widoku Europy" onClick={() => map.current?.setView([48,17],4)}><LocateFixed size={19}/></button></div>
        {target && <div className="map-prompt" aria-live="polite">Wskaż {target.name} · {(quiz ?? 0)+1}/{targets.length}
          {result && <div className={result.correct?'positive':'warning'}>{result.text}</div>}
          {result?.correct && <button className="button secondary" onClick={() => {
            const next = (quiz ?? 0)+1
            if (next === targets.length) { setQuiz(undefined); setPicked(target) }
            else setQuiz(next)
            setResult(undefined)
          }}>{(quiz ?? 0)+1 === targets.length ? 'Zakończ serię' : 'Kolejny obiekt'}</button>}
        </div>}
        <div ref={box} className="atlas-map" aria-label="Interaktywna mapa państw świata" />
        <p className="source-note">Granice orientacyjne w skali 1:110 mln · <a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noreferrer">Natural Earth, domena publiczna</a></p>
      </section>
      <aside className="stack">
        <section className="panel padded"><h2>Znajdź obiekt</h2><label className="search"><Search size={16}/><input aria-label="Szukaj obiektu" value={query} onChange={e => setQuery(e.target.value)} disabled={quiz !== undefined} placeholder="np. Śnieżka" /></label>
          {quiz === undefined && suggestions.map(item => <button className="study-row compact" key={item.id} onClick={() => focus(item)}><MapPin size={16}/><span className="row-copy">{item.name}</span></button>)}
          {quiz === undefined && query && !suggestions.length && world && <p className="muted">Brak zweryfikowanej lokalizacji w atlasie dla tego wyszukiwania.</p>}
          {picked?.source && quiz === undefined && <a className="text-link" href={picked.source} target="_blank" rel="noreferrer">Źródło współrzędnych</a>}
          <label className="toggle"><input type="checkbox" checked={showPoints} onChange={e => setShowPoints(e.target.checked)} disabled={quiz !== undefined}/> Obiekty z arkusza</label>
        </section>
        <section className="panel padded"><h2><Compass size={18}/> Ćwiczenie przestrzenne</h2>
          {target ? <button className="button secondary" onClick={() => {setQuiz(undefined);setResult(undefined)}}>Zakończ ćwiczenie</button> :
            <><p className="muted">Ćwiczenie autorskie · wskaż państwo lub zaznaczony punkt.</p>
              <select aria-label="Zakres ćwiczenia" value={region} onChange={event => setRegion(event.target.value)}>
                <option value="Europa">Państwa Europy</option><option value="Polska">Wzniesienia Polski</option><option value="Hawaje">Wulkany Hawajów</option>
              </select>
              <button className="button primary" disabled={!world} onClick={begin}>Rozpocznij ćwiczenie</button></>}
        </section>
        {quiz === undefined && picked && related.length > 0 && <section className="panel padded">
          <h2>{selected} · powiązania</h2>
          {related.map(topic => {
            const rock = topic.id === 'geo.petrology.rocks' && rockPart[selected]
            const item = data.questions.get(rock ? 'OG_052_II_P1_Q02_' + rock : topic.question_ids[0])
            return <div key={topic.id} className="atlas-links">
              <a className="text-link" href={'#/learn/'+topic.id}>{topic.topic}</a>
              {item && <a href={'#/tasks/'+item.question.parent_id+'/'+item.question.id}>{item.pack.name} · zad. {item.question.question_number}</a>}
            </div>
          })}
        </section>}
        <Climate/>
        {error && <p className="warning" role="alert">{error}</p>}
      </aside>
    </div>
  </>
}

function Climate() {
  const temperature = [9,10,12,15,19,23,26,26,22,18,14,10]
  const rain = [90,75,60,45,25,10,5,10,35,70,95,100]
  return <section className="panel padded">
    <h2>Czytanie klimatogramu</h2>
    <p className="muted">Ćwiczenie autorskie · dane modelowe. Słupki pokazują opady, linia temperaturę.</p>
    <svg viewBox="0 0 320 198" role="img" aria-label="Klimatogram modelowy. Dane miesięczne w tabeli poniżej.">
      <g fill="currentColor" fontSize="12">
        <text x="5" y="13">mm</text><text x="296" y="13">°C</text>
        {[0,1,2,3].map(i => <g key={i}>
          <path d={'M32 '+(170-i*48)+'h252'} stroke="currentColor" opacity=".22"/>
          <text x="27" y={174-i*48} textAnchor="end">{i*40}</text>
          <text x="290" y={174-i*48}>{i*10}</text>
        </g>)}
        {rain.map((mm,i) => <g key={i}>
          <rect x={35+21*i} width="15" y={170-mm*1.2} height={mm*1.2} fill="#478cbd"/>
          <text x={42.5+21*i} y="187" textAnchor="middle">{i+1}</text>
        </g>)}
      </g>
      <polyline points={temperature.map((t,i) => [42.5+21*i,170-t*4.8].join(',')).join(' ')} stroke="#e36b42" strokeWidth="3" fill="none"/>
    </svg>
    <details className="diagnosis"><summary>Dane miesięczne</summary>
      <table><thead><tr><th>Miesiąc</th><th>Opad (mm)</th><th>Średnia (°C)</th></tr></thead>
        <tbody>{rain.map((mm,i) => <tr key={i}><td>{i+1}</td><td>{mm}</td><td>{temperature[i]}</td></tr>)}</tbody>
      </table>
    </details>
    <p>Oblicz roczną amplitudę temperatury. Na której półkuli leży stacja i dlaczego lato jest suche?</p>
    <details className="diagnosis"><summary>Sprawdź wyjaśnienie</summary>
      <p>26 − 9 = 17°C. Najcieplejsze są lipiec i sierpień, co wskazuje na półkulę północną. W lipcu spada tylko 5 mm deszczu. Taki rozkład pasuje do klimatu śródziemnomorskiego. Latem w wyżach zwrotnikowych powietrze opada i ogrzewa się, co ogranicza kondensację. Zimą docierają tu niże z frontami.</p>
      <a className="text-link" href="#/atlas/Włochy">Odszukaj południe Włoch</a>
    </details>
  </section>
}
