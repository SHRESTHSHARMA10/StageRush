import { Link, useLocation } from 'react-router-dom'
import { TicketCheck, Ticket, CheckCircle2, ArrowRight } from 'lucide-react'
import { ArtistPhoto, DemoNotice } from './Photography'
import { useApi, Status } from './shared'
import { money } from './catalogue'

type Pass = {
  id: string
  reservation_id: string
  title: string
  artist: string
  venue: string
  starts_at: string
  timezone: string
  section: string
  row_label: string | null
  seat_number: number | null
  attempted_at: string
  total_minor: number
  currency: string
}

export function Tickets() {
  const { state } = useLocation()
  const tickets = useApi<Pass[]>('bookings')
  if (!tickets?.data) return <Status error={tickets?.error} />
  const groups = new Map<string, Pass[]>()
  for (const ticket of tickets.data) {
    const group = groups.get(ticket.reservation_id) ?? []
    group.push(ticket)
    groups.set(ticket.reservation_id, group)
  }
  return (
    <section className="wrap page history">
      <span className="eyebrow">
        <TicketCheck />
        Guest pass
      </span>
      <h1>My bookings</h1>
      {state?.confirmed && (
        <p className="success">
          <CheckCircle2 />
          Simulation complete. Your demo tickets are ready.
        </p>
      )}
      {!groups.size ? (
        <Status>
          <Ticket size={40} />
          <h2>No bookings yet</h2>
          <p>Tickets you book in this browser will appear here.</p>
          <Link className="btn" to="/concerts">
            Explore concerts <ArrowRight />
          </Link>
        </Status>
      ) : (
        <p>Saved to this guest session. Clearing your cookies removes access to these tickets.</p>
      )}
      {[...groups].map(([id, items]) => {
        const t = items[0]
        return (
          <article key={id} className="pass panel">
            <ArtistPhoto artist={t.artist} />
            <div>
              <span className="eyebrow">
                Simulated · {new Date(t.attempted_at).toLocaleDateString()}
              </span>
              <h2>{t.title === t.artist ? t.artist : t.title + ' · ' + t.artist}</h2>
              <p>
                {t.venue} · {new Date(t.starts_at).toLocaleString('en-IN', { timeZone: t.timezone })} (
                {t.timezone})
              </p>
              <strong>{money(t.total_minor, t.currency)} total</strong>
              <DemoNotice />
              <details open={!!state?.confirmed && t === tickets.data?.[0]}>
                <summary>Digital tickets ({items.length})</summary>
                {items.map((item) => (
                  <div className="stub" key={item.id}>
                    <Ticket /> {item.section} ·{' '}
                    {item.row_label ? item.row_label + item.seat_number : 'Standing'}
                    <code>{item.id}</code>
                  </div>
                ))}
              </details>
            </div>
          </article>
        )
      })}
    </section>
  )
}
