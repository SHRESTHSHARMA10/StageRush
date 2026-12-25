import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, ArrowLeft, MapPin, Search, Ticket, Box } from 'lucide-react'
import { matches, localDay, date, time, type EventInfo } from './catalogue'
import { ArtistPhoto, DemoNotice, screenPhoto } from './Photography'
import { Meta, Status } from './shared'

type Props = { events: EventInfo[] }

function Cards({ events }: Props) {
  return (
    <div className="cards">
      {events.map((e) => (
        <Link key={e.id} to={'/concerts/' + e.concert_id + '?event=' + e.id} className="card">
          <div className="cover">
            <ArtistPhoto artist={e.artist} card />
            <div className="date">
              {date(e, { day: '2-digit' })}
              <small>{date(e, { month: 'short' })}</small>
            </div>
            <span className="tag">{e.genre}</span>
          </div>
          <div className="info">
            <div>
              <h3>{e.title}</h3>
              <b>
                {e.city} · {date(e, { weekday: 'short' })} · {time(e)}
              </b>
            </div>
            <span className="go">
              <ArrowUpRight size={20} />
            </span>
          </div>
          <p>
            <MapPin size={15} />
            {e.name}
          </p>
          <DemoNotice />
        </Link>
      ))}
    </div>
  )
}

export function Home({ events }: Props) {
  const [slide, select] = useState(0)
  const features = events.filter(
    (e, i) => events.findIndex((other) => other.concert_id === e.concert_id) === i,
  )
  const e = features[slide] ?? features[0]
  if (!e) return <Status>No upcoming shows. Check back soon.</Status>
  return (
    <>
      <section className="hero" aria-label="Featured demo events">
        <ArtistPhoto key={e.id} className="heroArt" artist={e.artist} />
        <div className="wrap heroInner">
          <div className="headline" key={e.id} aria-live="polite">
            <div className="feature">
              <span className="eyebrow slash">In the spotlight</span>
              <span>{e.genre}</span>
            </div>
            <h1>{e.title}</h1>
            <Meta event={e} />
            <div className="cta">
              <Link className="btn" to={'/concerts/' + e.concert_id + '?event=' + e.id}>
                <Ticket size={19} />
                View event
              </Link>
              <Link className="btn outline" to="/concerts">
                Explore concerts <ArrowRight size={18} />
              </Link>
            </div>
            <DemoNotice />
          </div>
          {features.length > 1 && (
            <div className="controls">
              <div className="steps">
                0{slide + 1}
                {features.map((f, i) => (
                  <button
                    key={f.id}
                    aria-label={'Show ' + f.title}
                    aria-pressed={e.id === f.id}
                    onClick={() => select(i)}
                  />
                ))}
                <span>0{features.length}</span>
              </div>
              <button
                className="round"
                aria-label="Previous show"
                onClick={() => select((slide + features.length - 1) % features.length)}
              >
                <ArrowLeft />
              </button>
              <button
                className="round"
                aria-label="Next show"
                onClick={() => select((slide + 1) % features.length)}
              >
                <ArrowRight />
              </button>
            </div>
          )}
        </div>
      </section>
      <section className="wrap upcoming">
        <div className="row">
          <h2>Upcoming concerts</h2>
          <Link className="textlink" to="/concerts">
            View all <ArrowRight size={18} />
          </Link>
        </div>
        <Cards events={events.slice(0, 3)} />
      </section>
      <section className="wrap spotlight">
        <img src={screenPhoto} loading="lazy" alt="" />
        <div>
          <span className="eyebrow">
            <Box size={18} />
            3D arena
          </span>
          <h2>See the view from your seat.</h2>
          <p>Compare sections and look around before you reserve.</p>
          <Link className="btn" to={'/events/' + e.id + '/seats'}>
            Explore {e.city} arena <ArrowUpRight size={18} />
          </Link>
          <DemoNotice />
        </div>
      </section>
    </>
  )
}

export function Discovery({ events }: Props) {
  const [params, set] = useSearchParams()
  const filtered = events.filter((e) => matches(e, params))
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    set(next, { replace: true })
  }
  return (
    <div className="wrap page discovery">
      <span className="eyebrow slash">Demo events</span>
      <h1>Explore concerts</h1>
      <div className="filters">
        <label className="query">
          <Search />
          <input
            type="search"
            placeholder="Search artists, venues or cities"
            aria-label="Search concerts"
            value={params.get('q') ?? ''}
            onChange={(e) => filter('q', e.target.value)}
          />
        </label>
        {(['city', 'genre', 'date'] as const).map((key) => (
          <select
            key={key}
            aria-label={key}
            value={params.get(key) ?? ''}
            onChange={(e) => filter(key, e.target.value)}
          >
            <option value="">All {key === 'city' ? 'cities' : key + 's'}</option>
            {[...new Set(events.map((e) => (key === 'date' ? localDay(e) : e[key])))].map((v) => (
              <option key={v} value={v}>
                {key === 'date' ? date(events.find((e) => localDay(e) === v)!) : v}
              </option>
            ))}
          </select>
        ))}
      </div>
      <div className="row results">
        {filtered.length} performance{filtered.length !== 1 ? 's' : ''}
        {!!params.size && (
          <button className="textlink" onClick={() => set({})}>
            Clear filters
          </button>
        )}
      </div>
      {filtered.length ? (
        <Cards events={filtered} />
      ) : (
        <Status>
          <Search />
          <h2>No concerts found</h2>
          <p>Try a different city, date or artist.</p>
          <button className="btn" onClick={() => set({})}>
            Show all concerts
          </button>
        </Status>
      )}
    </div>
  )
}
