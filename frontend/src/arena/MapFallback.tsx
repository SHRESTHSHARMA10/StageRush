import { Component, type ReactNode } from 'react'
import type { Arena } from '../model'

export class SceneBoundary extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFailure()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
export function MapFallback({
  arena,
  selected,
  pick,
}: {
  arena: Arena
  selected: string[]
  pick: (key: string) => void
}) {
  const fill = (o: { key: string; available: number }) =>
    selected.includes(o.key) ? '#d0ff51' : o.available ? '#58ebda' : '#595869'
  return (
    <svg className="plan" viewBox="-13 -14 26 28" aria-label="2D seat map">
      <text y="-9" fill="white" textAnchor="middle" fontSize="1">
        STAGE
      </text>
      {arena.zones.map((z) => (
        <g key={z.key} onClick={() => pick(z.key)}>
          <rect
            x={z.x - z.width / 2}
            y={z.z - z.depth / 2}
            width={z.width}
            height={z.depth - 0.2}
            rx=".4"
            fill={fill(z)}
          />
          <text x={z.x} y={z.z} fontSize="1" textAnchor="middle">
            {z.label}
          </text>
        </g>
      ))}
      {arena.seats.map((s) => (
        <circle key={s.key} cx={s.x} cy={s.z} r=".4" fill={fill(s)} onClick={() => pick(s.key)}>
          <title>{s.label}</title>
        </circle>
      ))}
    </svg>
  )
}
