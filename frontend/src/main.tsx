import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { mapVenue, type Inventory, type Layout, type Performance, type Show } from './model'
import './style.css'

const Venue = lazy(()=>import('./Venue').then(module=>({default:module.Venue})))

function useApi<T>(path:string) {
  const [result,set] = useState<{path:string; data?:T; error?:boolean}>()
  useEffect(()=>{
    if(!path) return
    const controller = new AbortController()
    fetch('/api/'+path,{signal:controller.signal}).then(response=>{
      if(!response.ok) throw Error()
      return response.json()
    }).then(data=>set({path,data})).catch(()=>{
      if(!controller.signal.aborted) set({path,error:true})
    })
    return ()=>controller.abort()
  },[path])
  return result?.path===path ? result : undefined
}

function Status({error}:{error?:boolean}) {
  return <p role="status">{error?'Could not load the catalogue. Check the API and reload.':'Loading…'}</p>
}

function Explorer({event}:{event:Performance}) {
  const layout = useApi<Layout>('venues/'+event.venue_id+'/layout')
  const inventory = useApi<Inventory>('events/'+event.id+'/inventory')
  const [selected,choose] = useState('')
  const [hover,point] = useState('')
  const [view,reset] = useState(0)
  if(!layout?.data || !inventory?.data) return <Status error={layout?.error||inventory?.error}/>
  const arena = mapVenue(layout.data,inventory.data)
  const options = [...arena.zones,...arena.seats]
  const current = options.find(o=>o.key===selected)
  const preview = options.find(o=>o.key===hover)
  const money = (minor:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:event.currency}).format(minor/100)
  function pick(key:string) {
    if(options.find(o=>o.key===key)?.available) choose(key)
  }
  return <article>
    <section className="map">
      <div className="toolbar"><span>STAGE / 01</span><button onClick={()=>reset(view+1)}>Reset view ↺</button></div>
      <div className="scene">
        <Suspense fallback={<Status/>}>
          <Venue key={view} {...arena} selected={selected} pick={pick} hover={point}/>
        </Suspense>
      </div>
      <div className="hint">{preview ? preview.label+' · '+(preview.available?money(preview.price):'Unavailable') : 'Drag to orbit · Scroll to zoom · Tap to select'}</div>
    </section>
    <aside>
      <small>STANDING</small>
      {arena.zones.map(z=><button key={z.key} className="zone" disabled={!z.available}
        aria-pressed={selected===z.key} onClick={()=>pick(z.key)}>
        <span>{z.label}<em>{z.available} available</em></span>{money(z.price)}
      </button>)}
      <label>RESERVED SEATING
        <select value={selected.startsWith('s')?selected:''} onChange={e=>choose(e.target.value)}>
          <option value="">Choose a seat</option>
          {arena.seats.map(s=><option key={s.key} value={s.key} disabled={!s.available}>
            {s.label} · {s.available?money(s.price):'Unavailable'}
          </option>)}
        </select>
      </label>
      <p className="legend">🟣 Available　⚫ Sold　🟢 Selected</p>
      <div className="summary" aria-live="polite">
        <small>YOUR PREVIEW</small>
        <h2>{current ? current.label : 'Pick a spot'}</h2>
        {current && <strong>{money(current.price)} / ticket</strong>}
        <p>Exploring only. No tickets are held.</p>
        {current && <button onClick={()=>choose('')}>Clear selection</button>}
      </div>
    </aside>
  </article>
}

function Tour({show}:{show:Show}) {
  const detail = useApi<{events:Performance[]}>('concerts/'+show.id)
  const [date,setDate] = useState(0)
  if(!detail?.data) return <Status error={detail?.error}/>
  const events = detail.data.events
  const event = events.find(e=>e.id===date) ?? events[0]
  if(!event) return <p>No upcoming dates.</p>
  return <>
    <section className="intro">
      <div><small>{show.artist}</small><h1>{show.title}</h1>{event.name} · {event.city}</div>
      <label>SHOW DATE · VENUE TIME
        <select value={event.id} onChange={e=>setDate(Number(e.target.value))}>
          {events.map(e=><option key={e.id} value={e.id}>
            {new Date(e.starts_at).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:e.timezone})}
          </option>)}
        </select>
      </label>
    </section>
    <Explorer key={event.id} event={event}/>
  </>
}

function App() {
  const shows = useApi<Show[]>('concerts')
  const [id,setId] = useState(0)
  const show = shows?.data?.find(s=>s.id===id) ?? shows?.data?.[0]
  return <main>
    <header><b>Stage<i>Rush</i></b>
      <nav>{shows?.data?.map(s=><button key={s.id} aria-pressed={s===show} onClick={()=>setId(s.id)}>{s.title}</button>)}</nav>
    </header>
    {show ? <Tour key={show.id} show={show}/> : shows?.data ? <p>No concerts. Start the demo profile.</p> : <Status error={shows?.error}/>}
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
