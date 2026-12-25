import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom'
import { DemoNotice, PhotoCredits } from './Photography'
import { Header } from './Header'
import { Home, Discovery } from './Discover'
import { Details } from './Details'
import { Order } from './Order'
import { Tickets } from './Tickets'
import { useApi, Missing, Status } from './shared'
import { upcoming, type EventInfo } from './catalogue'
import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/dm-sans'
import './style.css'

function Schedule({ page }: { page: 'home' | 'list' | 'detail' | 'seats' | 'checkout' }) {
  const { id } = useParams()
  const direct = page === 'seats' || page === 'checkout'
  const schedule = useApi<EventInfo[]>(
    direct && id && /^\d+$/.test(id) ? 'events?eventId=' + id : 'events',
  )
  if (!schedule?.data) return <Status error={schedule?.error} />
  const events = upcoming(schedule.data)
  if (page === 'home') return <Home events={events} />
  if (page === 'list') return <Discovery events={events} />
  if (page === 'detail') {
    const dates = events.filter((e) => e.concert_id === Number(id))
    return dates.length ? <Details events={dates} /> : <Missing />
  }
  const event = events.find((e) => e.id === Number(id))
  return event ? (
    <Order event={event} key={event.id + '-' + page} checkout={page === 'checkout'} />
  ) : (
    <Missing />
  )
}

function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title =
      (pathname === '/'
        ? 'Live concerts'
        : pathname.endsWith('seats')
          ? 'Choose seats'
          : pathname.endsWith('checkout')
            ? 'Checkout'
            : pathname === '/bookings'
              ? 'My bookings'
              : 'Concerts') + ' · StageRush'
  }, [pathname])
  return (
    <>
      <Header />
      {pathname !== '/' && pathname !== '/concerts' && <DemoNotice />}
      <main key={pathname}>
        <Routes>
          <Route path="/" element={<Schedule page="home" />} />
          <Route path="/concerts" element={<Schedule page="list" />} />
          <Route path="/concerts/:id" element={<Schedule page="detail" />} />
          <Route path="/events/:id/seats" element={<Schedule page="seats" />} />
          <Route path="/events/:id/checkout" element={<Schedule page="checkout" />} />
          <Route path="/checkout" element={<Navigate to="/concerts" replace />} />
          <Route path="/bookings" element={<Tickets />} />
          <Route path="/tickets" element={<Navigate to="/bookings" replace />} />
          <Route path="*" element={<Missing />} />
        </Routes>
      </main>
      <PhotoCredits />
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
