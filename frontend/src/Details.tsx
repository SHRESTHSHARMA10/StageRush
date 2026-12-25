import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, MapPin, ArrowRight, Box, Check } from 'lucide-react'
import { date, time, money, type EventInfo } from './catalogue'
import { mapVenue, type Inventory, type Layout } from './model'
import { blocksFor, tiersFor } from './arena/view'
import { ArtistPhoto, DemoNotice } from './Photography'
import { useApi, Status, Back } from './shared'
import { useLive } from './useLive'

function Prices({ event: e }: { event: EventInfo }) {
  const live = useLive(e.id)
  const stock = useApi<Inventory>('events/' + e.id + '/inventory', live.revision)
  const layout = useApi<Layout>('venues/' + e.venue_id + '/layout')
  if (!stock?.data || !layout?.data) return <Status error={stock?.error || layout?.error} />
  const tiers = tiersFor(blocksFor(mapVenue(layout.data, stock.data)))
  return (
    <>
      <div className="row priceHead">
        <h3>Ticket categories</h3>
        <span className={live.online ? 'online' : 'offline'}>
          {live.online ? 'Live' : 'Reconnecting'}
        </span>
      </div>
      {tiers.map((t) => (
        <div key={t.name} className="rate">
          <i style={{ background: t.color }} />
          {t.name} {t.representative.zone && <small>Standing</small>}
          <b>{t.available ? 'From ' + money(t.price, e.currency) : 'Sold out'}</b>
        </div>
      ))}
      <Link className="btn block" to={'/events/' + e.id + '/seats'}>
        <Box size={19} />
        Choose seats in 3D <ArrowRight size={18} />
      </Link>
    </>
  )
}

export function Details({ events }: { events: EventInfo[] }) {
  const [params, set] = useSearchParams()
  const event = events.find((e) => e.id === Number(params.get('event'))) ?? events[0]
  return (
    <div className="wrap details">
      <Back to="/concerts">All concerts</Back>
      <div className="split">
        <section>
          <div className="artistCover">
            <ArtistPhoto className="poster" artist={event.artist} />
            <div>
              <span className="eyebrow slash">{event.genre}</span>
              <h1>{event.title}</h1>
            </div>
          </div>
          <h3>About the show</h3>
          <p className="bio">
            {event.description.replace('DEMO EVENT — NOT AN OFFICIAL CONCERT OR TICKET OFFER. ', '')}
          </p>
          <div className="venueLine">
            <MapPin size={19} />
            {event.name}, {event.city}
          </div>
          <DemoNotice />
        </section>
        <aside className="panel">
          <h2>Choose a date</h2>
          {events.map((e) => (
            <button
              key={e.id}
              className="choice"
              aria-pressed={e === event}
              onClick={() => set({ event: String(e.id) }, { replace: true })}
            >
              <CalendarDays size={20} />
              <b>
                {e.city}
                <span className="showDate">
                  {date(e, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} ·{' '}
                  {time(e)}
                </span>
              </b>
              {e === event ? <Check size={19} /> : <span />}
            </button>
          ))}
          <Prices event={event} key={event.id} />
        </aside>
      </div>
    </div>
  )
}
