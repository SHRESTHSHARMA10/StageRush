import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, ArrowLeft, MapPin, Search, Ticket, AudioLines } from 'lucide-react'
import { matches, localDay, date, time, type EventInfo } from './catalogue'
import { ArtistPhoto, DemoNotice } from './Photography'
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
                {e.city} · {time(e)}
              </b>
            </div>
            <ArrowUpRight />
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
      <section className="hero" aria-label="Featured demos">
        <ArtistPhoto key={e.id} className="heroArt" artist={e.artist} />
        <div className="wrap heroInner">
          <div className="headline" key={e.id} aria-live="polite">
            <span className="eyebrow">
              <AudioLines size={19} />
              Featured demo
            </span>
            <h1>{e.title}</h1>
            <div className="performer">
              Sample performance
              <span>{e.genre}</span>
            </div>
            <Meta event={e} />
            <div className="cta">
              <Link className="btn" to={'/concerts/' + e.concert_id + '?event=' + e.id}>
                <Ticket />
                Preview show
              </Link>
              <Link className="btn glass" to="/concerts">
                Explore concerts <ArrowRight />
              </Link>
            </div>
          </div>
          {features.length > 1 && (
            <div className="controls">
              <div className="steps">
                {features.map((f, i) => (
                  <button
                    key={f.id}
                    aria-label={'Show ' + f.title}
                    aria-pressed={e.id === f.id}
                    onClick={() => select(i)}
                  />
                ))}
              </div>
              <div className="arrows">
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
    <div className="wrap page">
      <span className="eyebrow">
        <AudioLines />
        Demo calendar
      </span>
      <h1>Explore concerts</h1>
      <div className="filters">
        <label className="query">
          <Search />
          <input
            type="search"
            placeholder="Artist, concert or venue"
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
        <Status>No matching performances. Try another artist or date.</Status>
      )}
    </div>
  )
}
