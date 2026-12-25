import type { Arena } from '../model.ts'
export function audiencePosition(arena: Arena, selected: string[]) {
  const key = selected.at(-1)
  const seat = arena.seats.find((s) => s.key === key)
  const zone = arena.zones.find((z) => z.key === key)
  // Without a selection, start in the rear centre of the actual layout.
  const rear = arena.seats.reduce<Arena['seats'][number] | undefined>(
    (best, s) => (!best || s.z - Math.abs(s.x) > best.z - Math.abs(best.x) ? s : best),
    undefined,
  )
  const place = seat ?? zone ?? rear
  if (!place) return { x: 0, y: 1.7, z: 5, label: 'Floor' }
  return { x: place.x, y: 'y' in place ? place.y + 1.02 : 1.69, z: place.z, label: place.label }
}

export type Place = Arena['seats'][number] | Arena['zones'][number]
export type Block = {
  id: number
  name: string
  tier: string
  color: string
  seats: Arena['seats']
  zone?: Arena['zones'][number]
  available: number
  price: number
  anchor: Place
}

const palette: Record<string, string> = {
  'Fan pit': '#ff9976',
  'General admission': '#d1a3ff',
  VIP: '#ffd36d',
  Premium: '#ff83af',
  'Lower Bowl': '#56dace',
  'Upper Bowl': '#829fff',
}
export const seatColors = {
  AVAILABLE: '#50e2d1',
  RESERVED: '#ffb050',
  SOLD: '#635f78',
  UNKNOWN: '#454258',
  SELECTED: '#d7ff55',
}
export function shade(s: Place, selected: string[]) {
  if (selected.includes(s.key)) return seatColors.SELECTED
  const status = 'status' in s ? s.status : s.available ? 'AVAILABLE' : 'SOLD'
  return seatColors[status as keyof typeof seatColors] ?? seatColors.UNKNOWN
}

export function blocksFor(arena: Arena): Block[] {
  const groups = new Map<number, Arena['seats']>()
  for (const seat of arena.seats) {
    if (!groups.has(seat.section_id)) groups.set(seat.section_id, [])
    groups.get(seat.section_id)!.push(seat)
  }
  const seated = [...groups.entries()].map(([id, seats]) => {
    const name = seats[0].section
    const tier =
      ['West', 'East', 'South'].includes(name) && groups.size > 3 ? 'VIP' : name.replace(/ \d+$/, '')
    const row = seats[Math.floor(seats.length / 2)].row_label
    const middle = seats.filter((s) => s.row_label === row)
    const available = seats.filter((s) => s.available)
    return {
      id,
      name,
      tier,
      color: palette[tier] ?? '#5de2df',
      seats,
      anchor: middle[Math.floor(middle.length / 2)],
      available: available.length,
      price: Math.min(...(available.length ? available : seats).map((s) => s.price)),
    }
  })
  return [
    ...seated,
    ...arena.zones.map((zone) => {
      const tier = zone.label === 'Floor' ? 'General admission' : zone.label
      return {
        id: zone.id,
        name: zone.label,
        tier,
        color: palette[tier] ?? '#ff9976',
        seats: [],
        zone,
        anchor: zone,
        available: zone.available,
        price: zone.price,
      }
    }),
  ]
}

export function tiersFor(blocks: Block[]) {
  const names = new Set(blocks.map((b) => b.tier))
  return [...names].map((name) => {
    const blocksInTier = blocks.filter((b) => b.tier === name)
    const available = blocksInTier.filter((b) => b.available)
    const representative =
      blocksInTier.find((b) => b.name === 'South') ??
      blocksInTier[Math.floor((blocksInTier.length - 1) / 2)]
    return {
      name,
      blocks: blocksInTier,
      representative,
      color: representative.color,
      available: blocksInTier.reduce((n, b) => n + b.available, 0),
      price: Math.min(...(available.length ? available : blocksInTier).map((b) => b.price)),
    }
  })
}

// Frame one block from the aisle in front of it, looking up the rows.
// Horizontal fit is important on portrait phones, vertical fit on wide monitors.
export function framing(block: Block | undefined, aspect: number) {
  if (!block)
    return { target: [0, 8, 7], offset: [0, 0.348, 0.16], distance: Math.max(102, 126 / aspect) }
  if (block.zone)
    return {
      target: [block.zone.x, 0, block.zone.z],
      offset: [0, 0.89, 0.46],
      distance: Math.max(22, (1.67 * block.zone.width) / aspect),
    }
  const avg = (key: 'x' | 'y' | 'z') => block.seats.reduce((n, s) => n + s[key], 0) / block.seats.length
  const x = avg('x'),
    z = avg('z'),
    angle = Math.atan2(x, z)
  const width =
    2 * Math.max(...block.seats.map((s) => Math.abs(s.x * Math.cos(angle) - s.z * Math.sin(angle)))) + 1
  return {
    target: [x, avg('y'), z],
    offset: [-0.53 * Math.sin(angle), 0.85, -0.53 * Math.cos(angle)],
    distance: Math.max(13, (width * 1.56) / aspect),
  }
}
