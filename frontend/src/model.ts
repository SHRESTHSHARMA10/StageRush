export type Show = { id: number; title: string; artist: string }
export type Performance = {
  id: number
  venue_id: number
  name: string
  city: string
  starts_at: string
  timezone: string
  currency: string
}
export type Section = {
  id: number
  name: string
  kind: string
  x: number
  z: number
  width: number
  depth: number
}
export type Seat = {
  id: number
  section_id: number
  row_label: string
  seat_number: number
  x: number
  y: number
  z: number
  yaw: number
}
export type Layout = { sections: Section[]; seats: Seat[] }
export type Inventory = {
  seats: { seat_id: number; status: string; price_minor: number }[]
  zones: { section_id: number; available: number; price_minor: number }[]
}

export function mapVenue(layout: Layout, stock: Inventory) {
  const prices = new Map(stock.seats.map((s) => [s.seat_id, s]))
  const names = new Map(layout.sections.map((s) => [s.id, s.name]))
  const seats = layout.seats.map((s) => {
    const offer = prices.get(s.id)
    return {
      ...s,
      key: 's' + s.id,
      section: names.get(s.section_id) ?? 'Seats',
      label: names.get(s.section_id) + ' · ' + s.row_label + s.seat_number,
      status: offer?.status ?? 'UNKNOWN',
      price: offer?.price_minor ?? 0,
      available: offer?.status === 'AVAILABLE' ? 1 : 0,
    }
  })
  const zones = layout.sections
    .filter((s) => s.kind === 'STANDING')
    .map((s) => {
      const offer = stock.zones.find((z) => z.section_id === s.id)
      return {
        ...s,
        key: 'z' + s.id,
        label: s.name,
        price: offer?.price_minor ?? 0,
        available: offer?.available ?? 0,
      }
    })
  return { seats, zones }
}
export type Arena = ReturnType<typeof mapVenue>
