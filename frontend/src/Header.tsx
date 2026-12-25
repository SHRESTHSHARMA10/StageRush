import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, Search, Ticket, ArrowRight, X, MapPin, ChevronDown } from 'lucide-react'
import { Dialog, DialogTrigger, DialogTitle, DialogContent } from './ui/dialog'
import { useApi } from './shared'
import { upcoming, type EventInfo } from './catalogue'

export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="StageRush home">
      <svg width="37" height="32" viewBox="0 0 37 32" aria-hidden="true" fill="currentColor">
        <path d="M0 20 5 8h5L5 20zm6 6L16 2h5L11 26zm7 4L23 6h5L18 30zm11-7 5-12h5l-5 12z" />
      </svg>
      StageRush
    </Link>
  )
}

function Cities({ done }: { done: () => void }) {
  const data = useApi<EventInfo[]>('events')
  if (!data?.data) return <p>{data?.error ? 'Cities unavailable' : 'Loading cities…'}</p>
  return (
    <div className="cities">
      {[...new Set(upcoming(data.data).map((e) => e.city))].sort().map((city) => (
        <Link onClick={done} key={city} to={'/concerts?city=' + encodeURIComponent(city)}>
          {city}
          <ArrowRight size={17} />
        </Link>
      ))}
      <Link onClick={done} to="/concerts">
        All cities
        <ArrowRight size={17} />
      </Link>
    </div>
  )
}
export function Header() {
  const [open, setOpen] = useState(false)
  const [cities, setCities] = useState(false)
  const [menu, toggle] = useState(false)
  const navigate = useNavigate()
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') toggle(false)
      if (e.key === '/' && !open && !cities && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open, cities])
  return (
    <header>
      <div
        className="wrap top"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('a')) toggle(false)
        }}
      >
        <Brand />
        <nav className={menu ? 'expanded' : ''}>
          <NavLink to="/">Home</NavLink>
          <NavLink to="/concerts">Concerts</NavLink>
          <NavLink to="/bookings">
            <Ticket size={17} />
            My bookings
          </NavLink>
        </nav>
        <div className="actions">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="searchBtn" aria-label="Search concerts">
                <Search size={18} />
                <span>Search events</span>
                <kbd>/</kbd>
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Find a concert</DialogTitle>
              <form
                className="query"
                onSubmit={(e) => {
                  e.preventDefault()
                  const query = new FormData(e.currentTarget).get('q')?.toString().trim() ?? ''
                  setOpen(false)
                  toggle(false)
                  navigate('/concerts?q=' + encodeURIComponent(query))
                }}
              >
                <Search />
                <input autoFocus name="q" aria-label="Search" placeholder="Artist, venue or city" />
                <button className="icon" aria-label="Show results">
                  <ArrowRight />
                </button>
              </form>
            </DialogContent>
          </Dialog>
          <Dialog open={cities} onOpenChange={setCities}>
            <DialogTrigger asChild>
              <button className="location">
                <MapPin size={18} />
                Cities
                <ChevronDown size={16} />
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Concerts by city</DialogTitle>
              <Cities
                done={() => {
                  setCities(false)
                  toggle(false)
                }}
              />
            </DialogContent>
          </Dialog>
          <button
            className="icon mobile"
            aria-label="Menu"
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
