import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, Search, Ticket, ArrowRight, AudioLines } from 'lucide-react'
import { Dialog, DialogTrigger, DialogTitle, DialogContent } from './ui/dialog'

export function Header() {
  const [open, setOpen] = useState(false)
  const [menu, toggle] = useState(false)
  const navigate = useNavigate()
  return (
    <header>
      <div className="wrap top">
        <Link to="/" className="brand" onClick={() => toggle(false)}>
          <AudioLines strokeWidth={3} />
          Stage<i>Rush</i>
        </Link>
        <nav className={menu ? 'expanded' : ''} onClick={() => toggle(false)}>
          <NavLink to="/">Home</NavLink>
          <NavLink to="/concerts">Concerts</NavLink>
        </nav>
        <div className="actions">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="icon" aria-label="Search concerts">
                <Search />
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
                <input autoFocus name="q" aria-label="Search" placeholder="Artist, concert or city" />
                <button className="icon" aria-label="Show results">
                  <ArrowRight />
                </button>
              </form>
            </DialogContent>
          </Dialog>
          <NavLink to="/bookings" className="my" onClick={() => toggle(false)}>
            <Ticket />
            My bookings
          </NavLink>
          <button
            className="icon mobile"
            aria-label="Menu"
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            <Menu />
          </button>
        </div>
      </div>
    </header>
  )
}
