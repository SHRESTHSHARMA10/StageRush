import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  TicketCheck,
  Ticket,
  CheckCircle2,
  ArrowRight,
  MapPin,
  CalendarDays,
  Copy,
  Check,
} from 'lucide-react'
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

function TicketStub({ ticket: t }: { ticket: Pass }) {
  const [state, set] = useState<'copy' | 'copied' | 'manual'>('copy')
  const seat = t.row_label ? 'Row ' + t.row_label + ' · Seat ' + t.seat_number : 'Standing'
  return (
    <div className="stub">
      <span>
        <Ticket size={18} />
        {t.section} · {seat}
      </span>
      <div className="reference">
        <code>{t.id}</code>
        <button
          aria-label={'Copy ticket ID for ' + t.section + ' ' + seat}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(t.id)
              set('copied')
            } catch {
              set('manual')
            }
          }}
        >
          {state === 'copied' ? <Check size={17} /> : <Copy size={17} />}
        </button>
      </div>
      <span role="status">
        {state === 'manual'
          ? 'Select the ticket ID to copy it.'
          : state === 'copied'
            ? 'Ticket ID copied'
            : ''}
      </span>
    </div>
  )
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
        Guest wallet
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
                Demo pass · {items.length} {items.length === 1 ? 'ticket' : 'tickets'}
              </span>
              <h2>{t.title === t.artist ? t.artist : t.title + ' · ' + t.artist}</h2>
              <div className="passMeta">
                <span>
                  <CalendarDays size={16} />
                  {new Date(t.starts_at).toLocaleString('en-IN', {
                    timeZone: t.timezone,
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                    timeZoneName: 'short',
                  })}
                </span>
                <span>
                  <MapPin size={16} />
                  {t.venue}
                </span>
              </div>
              <div className="paid">
                <strong>{money(t.total_minor, t.currency)} total</strong> · Simulated on{' '}
                {new Date(t.attempted_at).toLocaleDateString('en-IN')}
              </div>
              <DemoNotice />
              <details open={!!state?.confirmed && t === tickets.data?.[0]}>
                <summary>Digital tickets ({items.length})</summary>
                {items.map((item) => (
                  <TicketStub key={item.id} ticket={item} />
                ))}
              </details>
            </div>
          </article>
        )
      })}
    </section>
  )
}
