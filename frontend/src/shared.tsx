import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CalendarDays, MapPin, Clock3 } from 'lucide-react'
import type { EventInfo } from './catalogue'
import { date, time } from './catalogue'
export function useApi<T>(path: string, revision = 0) {
  const [result, set] = useState<{ path: string; data?: T; error?: boolean }>()
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    fetch('/api/' + path, { signal: controller.signal, cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw Error()
        return response.json()
      })
      .then((data) => set({ path, data }))
      .catch(() => {
        if (!controller.signal.aborted) set({ path, error: true })
      })
    return () => controller.abort()
  }, [path, revision])
  return result?.path === path ? result : undefined
}

export function Status({ error, children }: { error?: boolean; children?: ReactNode }) {
  return (
    <section className="status" role="status">
      {error ? (
        <>
          <h2>Couldn’t load this page</h2>
          <button className="btn" onClick={() => location.reload()}>
            Try again
          </button>
        </>
      ) : (
        (children ?? (
          <span className="loading">
            <i />
            <i />
            <i /> Loading…
          </span>
        ))
      )}
    </section>
  )
}
export function Missing() {
  return (
    <Status>
      <h2>We couldn’t find that show</h2>
      <Link className="btn" to="/concerts">
        Explore concerts
      </Link>
    </Status>
  )
}
export function Back({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className="back" to={to}>
      <ArrowLeft size={17} />
      {children}
    </Link>
  )
}
export function Meta({ event: e, showTime = false }: { event: EventInfo; showTime?: boolean }) {
  return (
    <div className="meta">
      <span>
        <CalendarDays />
        {date(e, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
      </span>
      {showTime && (
        <span>
          <Clock3 />
          {time(e)}
        </span>
      )}
      <span>
        <MapPin />
        {e.name}, {e.city}
      </span>
    </div>
  )
}
