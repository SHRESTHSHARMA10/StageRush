import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { checkHealth } from './health'
import './style.css'

function App() {
  const [status, setStatus] = useState('Checking')
  async function refresh() {
    setStatus('Checking')
    setStatus(await checkHealth() ? 'Online' : 'Unavailable')
  }

  useEffect(() => { void refresh() }, [])

  return (
    <main>
      <header>SR / 01 <span>LOCAL DEVELOPMENT</span></header>
      <section>
        <div className="wave" aria-hidden="true">
          {Array.from({ length: 61 }, (_, i) => (
            <i key={i} style={{ height: (12 + 86 * Math.abs(Math.sin(i * .32) * Math.cos(i * .13))) + '%' }} />
          ))}
        </div>
        <h1>Stage<em>Rush</em></h1>
        <p>3D concert ticket booking</p>
      </section>
      <footer>
        <span role="status">Spring API · {status}</span>
        <button disabled={status === 'Checking'} onClick={refresh}>Check again ↗</button>
      </footer>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
