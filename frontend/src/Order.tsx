import { Explorer } from './arena/Explorer'
import { Link, useNavigate } from 'react-router-dom'
import { Timer, ArrowRight, X, LockKeyhole } from 'lucide-react'
import { ArtistPhoto } from './Photography'
import { Back, Meta, useApi, Status } from './shared'
import { money, type EventInfo } from './catalogue'
import { useLive } from './useLive'
import { useReservation } from './useReservation'
import { selection, keysFor, timeLeft, type Hold } from './reservations'
import { useEffect, useState, useMemo } from 'react'

import { mapVenue, type Inventory, type Layout } from './model'

function Countdown({ hold, end }: { hold: Hold; end: () => void }) {
  const deadline = hold.deadline
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 500)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (now >= deadline) end()
  }, [now, deadline, end])
  return (
    <div className="timer">
      <h2>{timeLeft((deadline - now) / 1000)}</h2>
      <progress
        max={300}
        value={Math.max(0, (deadline - now) / 1000)}
        aria-label="Time remaining on ticket hold"
      />
    </div>
  )
}

export function Order({ event, checkout }: { event: EventInfo; checkout: boolean }) {
  const navigate = useNavigate()
  const booking = useReservation(event.id)
  const { hold, busy } = booking
  const layout = useApi<Layout>('venues/' + event.venue_id + '/layout')
  const live = useLive(event.id)
  const inventory = useApi<Inventory>(
    'events/' + event.id + '/inventory',
    booking.revision + live.revision,
  )
  const [draft, choose] = useState<string[]>([])
  const [quantity, setQuantity] = useState(1)
  useEffect(() => {
    choose([])
    setQuantity(1)
  }, [booking.revision])
  const arena = useMemo(
    () => (layout?.data && inventory?.data ? mapVenue(layout.data, inventory.data) : undefined),
    [layout?.data, inventory?.data],
  )
  if (!arena) return <Status error={layout?.error || inventory?.error} />
  const options = [...arena.zones, ...arena.seats]
  if (!options.length)
    return (
      <Status>
        <h2>Seating is unavailable</h2>
        <Link className="btn" to="/concerts">
          Explore concerts
        </Link>
      </Status>
    )
  const selected = hold ? keysFor(hold.selection) : draft
  const items = options.filter((o) => selected.includes(o.key))
  const zone = selected[0]?.startsWith('z') ? items[0] : undefined
  const formatPrice = (minor: number) => money(minor, event.currency)
  const total = hold?.totalMinor ?? items.reduce((sum, o) => sum + o.price, 0) * (zone ? quantity : 1)
  const stale = !hold && items.some((o) => !o.available || (zone && o.available < quantity))
  function pick(key: string) {
    if (busy || hold || (!selected.includes(key) && !options.find((o) => o.key === key)?.available))
      return
    if (selected.includes(key)) choose(selected.filter((k) => k !== key))
    else if (key.startsWith('z') || zone) {
      choose([key])
      setQuantity(1)
    } else if (selected.length < 6) choose([...selected, key])
  }
  const back = '/events/' + event.id + '/seats'
  const payPath = '/events/' + event.id + '/checkout'
  const count = hold?.selection.quantity ?? (zone ? quantity : items.length)
  if (checkout)
    return (
      <div className="wrap page checkout">
        <Back to={back}>Venue</Back>
        <span className="eyebrow">
          <LockKeyhole size={15} /> Demo checkout
        </span>
        <h1>Review your tickets</h1>
        {hold ? (
          <div className="split">
            <section className="panel order">
              <ArtistPhoto className="banner" artist={event.artist} />
              <h2>
                {event.title === event.artist ? event.artist : event.title + ' · ' + event.artist}
              </h2>
              <Meta event={event} showTime />
              <h3>Order summary</h3>
              {items.map((item) => (
                <div className="row line" key={item.key}>
                  {item.label} {zone ? '× ' + count : ''}
                  <b>{formatPrice(item.price * (zone ? count : 1))}</b>
                </div>
              ))}
              <div className="row total">
                Total · {count} {count === 1 ? 'ticket' : 'tickets'}{' '}
                <strong>{formatPrice(total)}</strong>
              </div>
            </section>
            <aside className="panel payment">
              <span className="eyebrow">
                <Timer />
                Time remaining
              </span>
              <Countdown
                key={hold.id}
                hold={hold}
                end={() => booking.finish('Hold expired. Choose again.')}
              />
              <h3>Simulated payment</h3>
              <p>No money changes hands. No payment details are needed.</p>
              <button
                className="btn block"
                disabled={busy}
                onClick={async () => {
                  if (await booking.pay('APPROVE'))
                    navigate('/bookings', { replace: true, state: { confirmed: true } })
                }}
              >
                Simulate payment · {formatPrice(total)}
              </button>
              <button
                className="btn outline block"
                disabled={busy}
                onClick={() => booking.pay('DECLINE')}
              >
                Simulate decline
              </button>
              <button className="textlink" disabled={busy} onClick={booking.cancel}>
                Release tickets
              </button>
              <p role="status">{booking.message}</p>
            </aside>
          </div>
        ) : (
          <Status>
            <h2>{booking.message || (busy ? 'Checking reservation…' : 'No active reservation')}</h2>
            {!busy && (
              <Link className="btn" to={back}>
                Choose tickets
              </Link>
            )}
            <Link className="textlink" to="/bookings">
              My bookings
            </Link>
          </Status>
        )}
      </div>
    )
  return (
    <div className="wrap venuePage">
      <Back to={'/concerts/' + event.concert_id + '?event=' + event.id}>
        {event.title === event.artist ? event.artist : event.title + ' · ' + event.artist}
      </Back>
      <div className="row venueHead">
        <h1>Choose your spot</h1>
        <Meta event={event} showTime />
      </div>
      <p className="sampleLayout">
        Illustrative 3D layout · Actual stadium seating and sightlines differ.
      </p>
      <Explorer
        arena={arena}
        selected={selected}
        pick={pick}
        price={formatPrice}
        disabled={!!hold || busy}
        online={live.online}
      >
        <div className="summary">
          <small>{hold ? 'YOUR RESERVATION' : 'UP TO SIX TICKETS'}</small>
          {hold && (
            <Countdown
              key={hold.id}
              hold={hold}
              end={() => booking.finish('Hold expired. Choose again.')}
            />
          )}
          <div className="chosen">
            {items.map((o) => (
              <button key={o.key} disabled={!!hold || busy} onClick={() => pick(o.key)}>
                {o.label} {!hold && <X size={14} />}
              </button>
            ))}
          </div>
          {!items.length && <p>Select seats or one standing area.</p>}
          {!hold && items.length === 6 && <p>Six-seat limit reached. Remove a seat to switch.</p>}
          {zone && !hold && (
            <label>
              Tickets
              <select value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>
                {Array.from({ length: Math.min(6, zone.available) }, (_, i) => (
                  <option key={i}>{i + 1}</option>
                ))}
              </select>
            </label>
          )}
          {items.length > 0 && (
            <strong>
              {count} {count === 1 ? 'ticket' : 'tickets'} · {formatPrice(total)}
            </strong>
          )}
          {hold ? (
            <>
              <Link className="btn block" to={payPath}>
                Continue to checkout <ArrowRight />
              </Link>
              <button className="textlink" disabled={busy} onClick={booking.cancel}>
                Release tickets
              </button>
            </>
          ) : (
            items.length > 0 && (
              <>
                <button
                  className="btn block"
                  disabled={busy || stale}
                  onClick={async () => {
                    if (await booking.submit(selection(selected, quantity))) navigate(payPath)
                  }}
                >
                  {stale ? 'Unavailable · clear selection' : 'Hold for 5 minutes'}
                  <ArrowRight />
                </button>
                <button className="textlink" disabled={busy} onClick={() => choose([])}>
                  Clear selection
                </button>
              </>
            )
          )}
          <p role="status">{booking.message}</p>
        </div>
      </Explorer>
    </div>
  )
}
