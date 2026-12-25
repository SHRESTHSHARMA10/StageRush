import type { Performance, Show } from './model.ts'

export type EventInfo = Performance &
  Omit<Show, 'id'> & {
    concert_id: number
    genre: string
    description: string
  }
export function localDay(event: Performance) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: event.timezone }).format(new Date(event.starts_at))
}
export function date(
  event: Performance,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
) {
  return new Date(event.starts_at).toLocaleString('en-GB', { ...options, timeZone: event.timezone })
}
export const time = (e: Performance) =>
  date(e, { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()
export function money(value: number, currency: string) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: value % 100 === 0 ? 0 : 2,
  }).format(value / 100)
}
export function matches(e: EventInfo, params: URLSearchParams) {
  const q = params.get('q')?.trim().toLowerCase() || ''
  return (
    [e.title, e.artist, e.city, e.name, e.genre].some((field) => field.toLowerCase().includes(q)) &&
    (!params.get('city') || e.city === params.get('city')) &&
    (!params.get('genre') || e.genre === params.get('genre')) &&
    (!params.get('date') || localDay(e) === params.get('date'))
  )
}
export function upcoming(events: EventInfo[], now = Date.now()) {
  return events
    .filter((e) => Date.parse(e.starts_at) > now)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
}
