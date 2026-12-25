export type Selection = { seatIds: number[]; sectionId: number | null; quantity: number }
export type Hold = {
  deadline: number
  id: string
  selection: Selection
  totalMinor: number
  expiresAt: string
  serverTime: string
  state: string
}

export function selection(keys: string[], quantity: number): Selection {
  if (keys[0]?.startsWith('z')) return { sectionId: Number(keys[0].slice(1)), seatIds: [], quantity }
  return {
    sectionId: null,
    seatIds: keys.map((k) => Number(k.slice(1))).sort((a, b) => a - b),
    quantity: keys.length,
  }
}

export function keysFor(s: Selection) {
  return s.sectionId ? ['z' + s.sectionId] : s.seatIds.map((id) => 's' + id)
}

export function timeLeft(seconds: number) {
  const left = Math.max(0, Math.ceil(seconds))
  return Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
}
