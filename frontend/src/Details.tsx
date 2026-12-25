import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, MapPin, Ticket, ArrowRight } from 'lucide-react'
import { date, time, money, type EventInfo } from './catalogue'
import { type Inventory, type Layout } from './model'
import { ArtistPhoto } from './Photography'
import { useApi, Status, Back } from './shared'
import { useLive } from './useLive'

function Prices({ event: e }: { event: EventInfo }) {
  const live = useLive(e.id)
  const stock = useApi<Inventory>('events/' + e.id + '/inventory', live.revision)
  const layout = useApi<Layout>('venues/' + e.venue_id + '/layout')
  if (!stock?.data || !layout?.data) return <Status error={stock?.error || layout?.error} />
  const prices = stock.data.seats.filter((s) => s.status === 'AVAILABLE').map((s) => s.price_minor)
  const zones = stock.data.zones
  return (
    <>
      <h3>Ticket categories</h3>
      <div className="row line">
        Numbered seats{' '}
        <b>{prices.length ? 'From ' + money(Math.min(...prices), e.currency) : 'Unavailable'}</b>
      </div>
      {zones.map((z) => (
        <div className="row line" key={z.section_id}>
          {layout.data!.sections.find((s) => s.id === z.section_id)?.name} · Standing
          <b>{z.available ? money(z.price_minor, e.currency) : 'Unavailable'}</b>
        </div>
      ))}
      <Link className="btn block" to={'/events/' + e.id + '/seats'}>
        <Ticket />
        Try demo booking
        <ArrowRight />
      </Link>
    </>
  )
}

export function Details({ events }: { events: EventInfo[] }) {
  const [params, set] = useSearchParams()
  const event = events.find((e) => e.id === Number(params.get('event'))) ?? events[0]
  return (
    <div className="wrap page details">
      <Back to="/concerts">All concerts</Back>
      <div className="split">
        <section>
          <ArtistPhoto className="poster" artist={event.artist} />
          <span className="eyebrow">{event.genre}</span>
          <h1>{event.title}</h1>

          <p className="bio">{event.description}</p>
        </section>
        <aside className="panel">
          <h2>Choose your show</h2>
          <p>
            <MapPin />
            {event.name}, {event.city}
          </p>
          {events.map((e) => (
            <button
              key={e.id}
              className="choice"
              aria-pressed={e === event}
              onClick={() => set({ event: String(e.id) }, { replace: true })}
            >
              <CalendarDays />
              <b>
                {e.city}
                <span className="showDate">
                  {date(e, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </b>
              <span>{time(e)}</span>
            </button>
          ))}
          <Prices event={event} key={event.id} />
        </aside>
      </div>
    </div>
  )
}
