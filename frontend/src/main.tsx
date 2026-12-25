import { Tickets } from './Tickets'
import { useLive } from './useLive'
import { useReservation } from './useReservation'
import { selection, keysFor, timeLeft, type Hold } from './reservations'
import { lazy, Suspense, useEffect, useState, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { mapVenue, type Inventory, type Layout, type Performance, type Show } from './model'
import './style.css'

const Venue = lazy(()=>import('./Venue').then(module=>({default:module.Venue})))

function useApi<T>(path:string, revision=0) {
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
  },[path,revision])
  return result?.path===path ? result : undefined
}

function Status({error}:{error?:boolean}) {
  return <p role="status">{error?'Could not load the catalogue. Check the API and reload.':'Loading…'}</p>
}

function Countdown({hold,end}:{hold:Hold;end:()=>void}) {
  const [deadline] = useState(()=>Date.now()+Date.parse(hold.expiresAt)-Date.parse(hold.serverTime))
  const [now,tick] = useState(Date.now)
  useEffect(()=>{
    const timer = setInterval(()=>tick(Date.now()),500)
    return ()=>clearInterval(timer)
  },[])
  useEffect(()=>{if(now>=deadline) end()},[now,deadline,end])
  return <h2>Held · {timeLeft((deadline-now)/1000)}</h2>
}

function Explorer({event}:{event:Performance}) {
  const booking = useReservation(event.id)
  const {hold,busy} = booking
  const layout = useApi<Layout>('venues/'+event.venue_id+'/layout')
  const live = useLive(event.id)
  const inventory = useApi<Inventory>('events/'+event.id+'/inventory',booking.revision+live.revision)
  const [draft,choose] = useState<string[]>([])
  const [quantity,setQuantity] = useState(1)
  const [hover,point] = useState('')
  const [view,reset] = useState(0)
  useEffect(()=>{choose([]);setQuantity(1)},[booking.revision])
  const arena = useMemo(()=>layout?.data && inventory?.data
    ? mapVenue(layout.data,inventory.data) : undefined,[layout?.data,inventory?.data])
  if(!arena) return <Status error={layout?.error||inventory?.error}/>
  const options = [...arena.zones,...arena.seats]
  const selected = hold ? keysFor(hold.selection) : draft
  const items = options.filter(o=>selected.includes(o.key))
  const zone = selected[0]?.startsWith('z') ? items[0] : undefined
  const preview = options.find(o=>o.key===hover)
  const money = (minor:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:event.currency}).format(minor/100)
  const total = hold?.totalMinor ?? items.reduce((sum,o)=>sum+o.price,0)*(zone?quantity:1)
  const stale = !hold && items.some(o=>!o.available || (zone && o.available<quantity))
  function pick(key:string) {
    if(busy || hold || !options.find(o=>o.key===key)?.available) return
    if(selected.includes(key)) choose(selected.filter(k=>k!==key))
    else if(key.startsWith('z') || zone) {choose([key]);setQuantity(1)}
    else if(selected.length<6) choose([...selected,key])
  }
  return <article>
    <section className="map">
      <div className="toolbar"><span>{live.online?'LIVE':'RECONNECTING'}</span><button onClick={()=>reset(view+1)}>Reset view ↺</button></div>
      <div className="scene">
        <Suspense fallback={<Status/>}>
          <Venue key={view} {...arena} selected={selected} pick={pick} hover={point}/>
        </Suspense>
      </div>
      <div className="hint">{preview ? preview.label+' · '+(preview.available?money(preview.price):'Unavailable') : 'Drag to orbit · Scroll to zoom · Tap to select'}</div>
    </section>
    <aside>
      <small>STANDING</small>
      {arena.zones.map(z=><button key={z.key} className="zone" disabled={busy||!!hold||!z.available}
        aria-pressed={selected.includes(z.key)} onClick={()=>pick(z.key)}>
        <span>{z.label}<em>{z.available} available</em></span>{money(z.price)}
      </button>)}
      <label>NUMBERED SEATS
        <select value="" disabled={busy||!!hold} onChange={e=>pick(e.target.value)}>
          <option value="">Add or remove a seat</option>
          {arena.seats.map(s=><option key={s.key} value={s.key} disabled={!s.available}>
            {selected.includes(s.key)?'✓ ':''}{s.label} · {s.available?money(s.price):'Unavailable'}
          </option>)}
        </select>
      </label>
      <p className="legend">🟣 Available　⚫ Taken　🟢 Selected</p>
      <div className="summary">
        <small>{hold?'YOUR RESERVATION':'UP TO SIX TICKETS'}</small>
        {hold && <Countdown key={hold.id} hold={hold} end={()=>booking.finish('Hold expired. Choose again.')}/>}
        <p>{items.map(o=>o.label).join(', ') || 'Choose seats or one standing area.'}</p>
        {zone && !hold && <label>Tickets<select value={quantity} onChange={e=>setQuantity(Number(e.target.value))}>
          {Array.from({length:Math.min(6,zone.available)},(_,i)=><option key={i}>{i+1}</option>)}
        </select></label>}
        {items.length>0 && <strong>{hold?.selection.quantity ?? (zone?quantity:items.length)} × tickets · {money(total)}</strong>}
        {hold && <>
          <p>Demo checkout · No money or payment details required.</p>
          <button className="primary" disabled={busy} onClick={()=>booking.pay('APPROVE')}>Simulate payment</button>
          <button disabled={busy} onClick={()=>booking.pay('DECLINE')}>Simulate decline</button>
        </>}
        {hold ? <button disabled={busy} onClick={booking.cancel}>Release tickets</button> :
          items.length>0 && <>
            <button className="primary" disabled={busy||stale} onClick={()=>booking.submit(selection(selected,quantity))}>{stale?'Unavailable · clear selection':'Hold for 5 minutes'}</button>
            <button disabled={busy} onClick={()=>choose([])}>Clear selection</button>
          </>}
        <p role="status">{booking.message}</p>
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
  const [history,open] = useState(false)
  const [version,update] = useState(0)
  useEffect(()=>{
    function purchased(){open(true);update(v=>v+1);window.scrollTo(0,0)}
    window.addEventListener('purchased',purchased)
    return ()=>window.removeEventListener('purchased',purchased)
  },[])
  const shows = useApi<Show[]>('concerts')
  const [id,setId] = useState(0)
  const show = shows?.data?.find(s=>s.id===id) ?? shows?.data?.[0]
  return <main>
    <header><b>Stage<i>Rush</i></b>
      <nav>{shows?.data?.map(s=><button key={s.id} aria-pressed={s===show} onClick={()=>setId(s.id)}>{s.title}</button>)}<button aria-expanded={history} onClick={()=>open(!history)}>{history?'Close history':'My tickets'}</button></nav>
    </header>
    {history && <Tickets version={version}/>}
    {show ? <Tour key={show.id} show={show}/> : shows?.data ? <p>No concerts. Start the demo profile.</p> : <Status error={shows?.error}/>}
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
