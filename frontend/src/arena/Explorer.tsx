import { lazy, Suspense, useMemo, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  Minus,
  Plus,
  RotateCcw,
  Expand,
  Shrink,
  Map,
  ChevronLeft,
  Armchair,
} from 'lucide-react'
import { MapFallback, SceneBoundary } from './MapFallback'
import { blocksFor, tiersFor, seatColors, type Block } from './view'
import type { Arena } from '../model'
import { screenPhoto } from '../Photography'
import { Status } from '../shared'
import type { CameraAction } from '../Venue'
import './explorer.css'

const Venue = lazy(() => import('../Venue').then((module) => ({ default: module.Venue })))

type Props = {
  arena: Arena
  selected: string[]
  pick: (key: string) => void
  online: boolean
  disabled: boolean
  price: (value: number) => string
  children: ReactNode
}

export function Explorer({ arena, selected, pick, online, disabled, price, children }: Props) {
  const blocks = useMemo(() => blocksFor(arena), [arena])
  const tiers = useMemo(() => tiersFor(blocks), [blocks])
  const [id, setId] = useState<number>()
  const [inside, view] = useState(false)
  const [position, move] = useState('')
  const [expanded, expand] = useState(false)
  const [failed, fail] = useState(false)
  const [flat, toggle] = useState(false)
  const [hover, point] = useState('')
  const control = useRef<((action: CameraAction) => void) | null>(null)
  const mapRef = useRef<HTMLElement>(null)
  const active = blocks.find((b) => b.id === id)
  const tier = tiers.find((t) => t.name === active?.tier)
  const places = [...arena.seats, ...arena.zones]
  const hoveredBlock = blocks.find((b) => 'b' + b.id === hover)
  const preview = places.find((s) => s.key === hover)
  const last = selected.at(-1)
  const current =
    active ??
    blocks.find((b) => (b.zone?.key === last && !!last) || b.seats.some((s) => s.key === last)) ??
    tiers[0].representative
  const options = current.zone ? [current.zone] : current.seats
  const eye =
    options.find((s) => s.key === position) ?? options.find((s) => s.key === last) ?? current.anchor
  const index = blocks.indexOf(current)
  const fallback = failed || flat

  function focus(block?: Block) {
    if (!expanded && (mapRef.current?.getBoundingClientRect().top ?? 0) < -40) {
      mapRef.current?.scrollIntoView({
        block: 'start',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    }
    setId(block?.id)
    move('')
    point('')
    if (!block) view(false)
  }
  function audience() {
    setId(current.id)
    view(!inside)
    point('')
    move('')
  }
  useEffect(() => {
    if (!expanded) return
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') expand(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [expanded])
  const back = (
    <button className="backMap" onClick={() => focus()} aria-label="Back to arena overview">
      <ArrowLeft size={16} /> Overview
    </button>
  )
  const blocksMenu = (
    <select
      aria-label="Compare sections"
      value={current.id}
      onChange={(e) => focus(blocks.find((b) => b.id === Number(e.target.value)))}
    >
      {blocks.map((b) => (
        <option key={b.id} value={b.id}>
          {b.tier === 'VIP' ? 'VIP · ' : ''}
          {b.name}
        </option>
      ))}
    </select>
  )
  const hint = failed
    ? '3D unavailable · Using the 2D seat map'
    : inside
      ? eye.label + ' · Drag to look around'
      : hoveredBlock
        ? hoveredBlock.name +
          ' · ' +
          (hoveredBlock.available
            ? 'From ' + price(hoveredBlock.price) + ' · ' + hoveredBlock.available + ' left'
            : 'Sold out')
        : preview
          ? preview.label +
            ' · ' +
            (preview.available
              ? price(preview.price)
              : 'status' in preview
                ? preview.status
                : 'Sold out')
          : active
            ? active.zone
              ? 'Tap the floor to select this area'
              : 'Choose your seats · Up to six'
            : flat
              ? 'Choose a section to see its seats'
              : 'Tap a section · Drag to orbit · Pinch or scroll to zoom'
  return (
    <article className="arena">
      <section
        ref={mapRef}
        className={expanded ? 'map enlarged' : 'map'}
        aria-label="Interactive arena"
      >
        <div className="toolbar">
          {active ? (
            back
          ) : (
            <span className={online ? 'online' : 'offline'}>{online ? 'Live' : 'Reconnecting'}</span>
          )}
          <div className="camera">
            {!failed && (
              <>
                <button
                  className="tool"
                  aria-pressed={flat}
                  onClick={() => {
                    view(false)
                    toggle(!flat)
                    point('')
                  }}
                >
                  <Map size={16} />
                  {flat ? '3D' : '2D'}
                </button>
                {!flat && (
                  <button className="tool viewMode" aria-pressed={inside} onClick={audience}>
                    {inside ? (
                      <>
                        <Armchair size={17} />
                        Seat map
                      </>
                    ) : (
                      <>
                        <Eye size={17} />
                        Audience view
                      </>
                    )}
                  </button>
                )}
              </>
            )}
            <button
              className="tool"
              aria-label={expanded ? 'Exit expanded view' : 'Expand arena'}
              onClick={() => expand(!expanded)}
            >
              {expanded ? <Shrink size={17} /> : <Expand size={17} />}
            </button>
          </div>
        </div>
        <div className="scene">
          {fallback ? (
            <MapFallback {...{ blocks, focus, active, selected, pick, disabled }} />
          ) : (
            <SceneBoundary
              onFailure={() => {
                view(false)
                fail(true)
              }}
            >
              <Suspense fallback={<Status />}>
                <Venue
                  image={screenPhoto}
                  {...{ arena, blocks, focus, active, selected, pick, control }}
                  hover={point}
                  eye={inside ? eye.key : undefined}
                  failure={() => {
                    view(false)
                    fail(true)
                  }}
                />
              </Suspense>
            </SceneBoundary>
          )}
        </div>
        {!fallback && (
          <div className="lens">
            <button aria-label="Zoom in" onClick={() => control.current?.('in')}>
              <Plus />
            </button>
            <button aria-label="Zoom out" onClick={() => control.current?.('out')}>
              <Minus />
            </button>
            <button aria-label="Reset view" onClick={() => control.current?.('reset')}>
              <RotateCcw />
            </button>
          </div>
        )}
        <div className="mapFoot">
          {inside && (
            <div className="compare">
              <button
                aria-label="Previous section"
                onClick={() => focus(blocks[(index + blocks.length - 1) % blocks.length])}
              >
                <ChevronLeft />
              </button>
              {blocksMenu}
              {!current.zone && (
                <select
                  aria-label="Viewing position"
                  value={eye.key}
                  onChange={(e) => move(e.target.value)}
                >
                  {current.seats.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.row_label}
                      {s.seat_number}
                    </option>
                  ))}
                </select>
              )}
              <button
                aria-label="Next section"
                onClick={() => focus(blocks[(index + 1) % blocks.length])}
              >
                <ChevronRight />
              </button>
            </div>
          )}
          <span className="hint">{hint}</span>
        </div>
      </section>
      <aside className="picker panel">
        {!active ? (
          <>
            <div className="row">
              <h2>Choose a section</h2>
              <span className="muted">From</span>
            </div>
            {tiers.map((t) => (
              <button className="tier" key={t.name} onClick={() => focus(t.representative)}>
                <i style={{ background: t.color }} />
                <span>
                  {t.name}
                  <em>
                    {t.representative.zone ? 'Floor · Standing' : t.blocks.length + ' sections'} ·{' '}
                    {t.available} left
                  </em>
                </span>
                <b>{t.available ? price(t.price) : 'Sold out'}</b>
                <ChevronRight size={16} />
              </button>
            ))}
          </>
        ) : (
          <>
            <div className="row">
              <h2>{active.tier}</h2>
              <strong>{active.available} left</strong>
            </div>
            <div className="sectionInfo">
              {active.zone ? 'Floor · Standing' : active.name + ' · Numbered seating'} ·{' '}
              {active.available ? 'From ' + price(active.price) : 'Sold out'}
            </div>
            {tier && tier.blocks.length > 1 && (
              <div className="blockSwitch">
                {tier.blocks.map((b) => (
                  <button key={b.id} aria-pressed={active === b} onClick={() => focus(b)}>
                    {b.name.replace(b.tier, '').trim()}
                  </button>
                ))}
              </div>
            )}
            {active.zone ? (
              <button
                className="btn outline block"
                disabled={disabled || !active.available}
                onClick={() => pick(active.anchor.key)}
              >
                {selected.includes(active.anchor.key) ? 'Remove area' : 'Choose area'}
              </button>
            ) : (
              <>
                <label className="seatList">
                  Seat number
                  <select
                    value=""
                    aria-label="Add or remove seat"
                    disabled={disabled}
                    onChange={(e) => {
                      pick(e.target.value)
                      move('')
                    }}
                  >
                    <option value="">Add or remove a seat</option>
                    {active.seats.map((s) => (
                      <option
                        value={s.key}
                        key={s.key}
                        disabled={!s.available && !selected.includes(s.key)}
                      >
                        {selected.includes(s.key) ? '✓ ' : ''}
                        {s.row_label}
                        {s.seat_number} · {s.available ? price(s.price) : s.status}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="legend">
                  {(['AVAILABLE', 'SELECTED', 'RESERVED', 'SOLD'] as const).map((k) => (
                    <span key={k}>
                      <i style={{ background: seatColors[k] }} />
                      {k.toLowerCase()}
                    </span>
                  ))}
                </div>
              </>
            )}
            {back}
          </>
        )}
        {children}
      </aside>
    </article>
  )
}
