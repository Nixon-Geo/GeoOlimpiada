import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import type { FeatureCollection, Geometry } from 'geojson'
import 'leaflet/dist/leaflet.css'
import { Compass, LocateFixed, MapPin, Search } from 'lucide-react'
import { Heading } from './ui'
import { normalize } from './learning'

type World = FeatureCollection<Geometry, { id: string; name: string }>
interface Place { name: string; lat: number; lon: number; source: string }
const folded = (s: string) => normalize(s).normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('ł','l')
const quizCountries = ['AUT', 'CZE', 'BLR', 'SVK', 'POL', 'LTU', 'SVN', 'HUN']
const defaultStyle: L.PathOptions = { color:'#64877f', weight:0.65, fillColor:'#cadfc8', fillOpacity:0.8 }
export default function Atlas({ initial }: { initial?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map>(null)
  const polygons = useRef(new Map<string, L.Path>())
  const markers = useRef(new Map<string, L.CircleMarker>())
  const [world,setWorld] = useState<World>()
  const [places,setPlaces] = useState<Place[]>([])
  const [query,setQuery] = useState(initial ?? '')
  const [picked,setPicked] = useState<{id:string;name:string;source?:string}>()
  const [quiz,setQuiz] = useState<number>()
  const [result,setResult] = useState<{correct:boolean;text:string}>()
  const [error,setError] = useState('')
  const [showPoints,setShowPoints] = useState(true)
  const clicked = useRef<(id:string,name:string) => void>(() => undefined)
  const markersLayer = useRef<L.LayerGroup>(null)
  const list = (world?.features ?? []).map(f => f.properties)
  const choices = [...places.map(p => ({id:'point:' + p.name,name:p.name,source:p.source})),...list]
  const suggestions = query ? choices.filter(c => folded(c.name).includes(folded(query))).slice(0,8) : []
  const target = quiz === undefined ? undefined : list.find(x => x.id === quizCountries[quiz % quizCountries.length])
  clicked.current = (id,name) => {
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
    if (showPoints && quiz === undefined) markersLayer.current.addTo(map.current)
    else markersLayer.current.remove()
  },[showPoints,quiz,world])
  useEffect(() => {
    for (const [id, polygon] of polygons.current) polygon.setStyle(id === picked?.id && quiz === undefined ? {fillColor:'#38a88a',fillOpacity:0.85,weight:1.6} : defaultStyle)
  },[picked,quiz,world])
  return <>
    <Heading title="Atlas geograficzny">Odkrywaj położenie obiektów i ćwicz orientację przestrzenną.</Heading>
    <div className="detail-grid atlas-grid">
      <section className="panel map-panel"><div className="map-toolbar"><span><MapPin size={17}/> {picked && quiz === undefined ? picked.name : 'Mapa świata'}</span><button className="icon-button" aria-label="Wróć do widoku Europy" onClick={() => map.current?.setView([48,17],4)}><LocateFixed size={19}/></button></div>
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
          {target ? <><p>Wskaż na mapie: <strong>{target.name}</strong></p>{result && <p role="status" className={result.correct?'positive':'warning'}>{result.text}</p>}
            {result?.correct && <button className="button primary" onClick={() => {setQuiz((quiz ?? 0)+1);setResult(undefined)}}>Kolejny obiekt</button>}
            <button className="button secondary" onClick={() => {setQuiz(undefined);setResult(undefined)}}>Zakończ ćwiczenie</button></> :
            <><p className="muted">Dodatkowe ćwiczenie · państwa Europy z zadania o zlewiskach.</p><button className="button primary" disabled={!world} onClick={() => {setQuiz(0);setResult(undefined);map.current?.setView([48,17],4)}}>Rozpocznij ćwiczenie</button></>}
        </section>
        {error && <p className="warning" role="alert">{error}</p>}
      </aside>
    </div>
  </>
}
