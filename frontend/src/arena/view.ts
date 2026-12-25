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
