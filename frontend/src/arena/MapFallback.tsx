import { Component, type ReactNode } from 'react'
import { shade, type Block } from './view'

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
  blocks,
  focus,
  active,
  selected,
  pick,
  disabled,
}: {
  blocks: Block[]
  focus: (block: Block) => void
  active?: Block
  selected: string[]
  disabled: boolean
  pick: (key: string) => void
}) {
  if (active?.zone)
    return (
      <div className="plan zonePlan">
        <span>Standing area</span>
        <h2>{active.tier}</h2>
        <button
          className="btn"
          disabled={disabled || !active.available}
          onClick={() => pick(active.anchor.key)}
        >
          {selected.includes(active.anchor.key) ? 'Remove area' : 'Choose area'}
        </button>
      </div>
    )
  if (active) {
    const rows = [...new Set(active.seats.map((s) => s.row_label))].reverse()
    return (
      <div className="plan gridPlan" aria-label="2D seat map" role="group">
        {rows.map((r) => (
          <div key={r} className="seatRow">
            <b>{r}</b>
            {active.seats
              .filter((s) => s.row_label === r)
              .map((s) => (
                <button
                  key={s.key}
                  aria-label={s.label + ' ' + s.status}
                  title={s.label + ' ' + s.status}
                  aria-pressed={selected.includes(s.key)}
                  disabled={disabled || (!s.available && !selected.includes(s.key))}
                  style={{ background: shade(s, selected) }}
                  onClick={() => pick(s.key)}
                >
                  {s.seat_number}
                </button>
              ))}
          </div>
        ))}
        <small>Facing stage ↓</small>
      </div>
    )
  }
  return (
    <svg className="plan" viewBox="-38 -22 76 60" aria-label="2D arena overview">
      <text y="-13" fill="white" textAnchor="middle" fontSize="2">
        STAGE
      </text>
      {blocks.map((b) => {
        const z = b.zone
        return (
          <g
            key={b.id}
            fill={b.color}
            tabIndex={0}
            role="button"
            aria-label={b.name}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                focus(b)
              }
            }}
            onClick={() => focus(b)}
          >
            <title>{b.name}</title>
            {z ? (
              <>
                <rect
                  x={z.x - z.width / 2}
                  y={z.z - z.depth / 2}
                  width={z.width}
                  height={z.depth - 0.2}
                  rx=".6"
                />
                <text x={z.x} y={z.z} fill="black" fontSize="1.5" textAnchor="middle">
                  {z.label}
                </text>
              </>
            ) : (
              b.seats.map((s) => (
                <circle
                  key={s.key}
                  cx={s.x}
                  cy={s.z}
                  r=".47"
                  fill={selected.includes(s.key) || !s.available ? shade(s, selected) : b.color}
                />
              ))
            )}
          </g>
        )
      })}
    </svg>
  )
}
