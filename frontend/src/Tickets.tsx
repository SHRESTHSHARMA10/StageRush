import { useEffect, useState } from 'react'

type Ticket = {
  id:string; reservation_id:string; title:string; artist:string; venue:string; starts_at:string
  timezone:string; section:string; row_label:string|null; seat_number:number|null
  attempted_at:string; total_minor:number; currency:string
}

export function Tickets({version}:{version:number}) {
  const [tickets,set] = useState<Ticket[]>()
  const [error,fail] = useState(false)
  useEffect(()=>{
    const controller = new AbortController()
    fetch('/api/bookings',{signal:controller.signal,cache:'no-store'}).then(r=>{
      if(!r.ok) throw Error()
      return r.json()
    }).then(set).catch(()=>{if(!controller.signal.aborted) fail(true)})
    return ()=>controller.abort()
  },[version])
  if(error) return <p>History unavailable. Close and reopen to retry.</p>
  if(!tickets) return <p>Loading tickets…</p>
  if(!tickets.length) return <p>No bookings on this browser yet.</p>
  const groups = new Map<string,Ticket[]>()
  for(const ticket of tickets) {
    const group = groups.get(ticket.reservation_id) ?? []
    group.push(ticket)
    groups.set(ticket.reservation_id,group)
  }
  return <section className="tickets">
    <h2>My bookings</h2>
    {[...groups].map(([id,items])=>{
      const t=items[0]
      return <section key={id}>
        <small>SIMULATED · {new Date(t.attempted_at).toLocaleString()}</small>
        <h3>{t.artist} · {t.title}</h3>
        <p>{t.venue} · {new Date(t.starts_at).toLocaleString('en-IN',{timeZone:t.timezone})} ({t.timezone})</p>
        <strong>{(t.total_minor/100).toLocaleString('en-IN',{style:'currency',currency:t.currency})} total</strong>
        {items.map(item=><p key={item.id}>{item.section} {item.row_label ? item.row_label+item.seat_number : 'Standing'}
          <br/><code>{item.id}</code></p>)}
      </section>
    })}
  </section>
}
