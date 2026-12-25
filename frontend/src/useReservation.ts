import { mutate } from './mutate'
import { useState, useEffect, useRef } from 'react'
import type { Hold, Selection } from './reservations'

function withDeadline(hold: Omit<Hold, 'deadline'>): Hold {
  return { ...hold, deadline: Date.now() + Date.parse(hold.expiresAt) - Date.parse(hold.serverTime) }
}

export function useReservation(event: number) {
  const path = '/api/events/' + event + '/reservation'
  const [hold, setHold] = useState<Hold>()
  const [busy, setBusy] = useState(true)
  const [message, setMessage] = useState('')
  const [revision, refresh] = useState(0)
  const retry = useRef({ body: '', key: '' })

  useEffect(() => {
    const controller = new AbortController()
    fetch(path, { signal: controller.signal, cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw Error()
        if (r.status !== 204) setHold(withDeadline(await r.json()))
        setBusy(false)
      })
      .catch(() => {
        if (!controller.signal.aborted) setMessage('Could not check your hold. Reload to retry.')
      })
    return () => controller.abort()
  }, [path])

  function finish(note: string) {
    setHold(undefined)
    setMessage(note)
    refresh((n) => n + 1)
    retry.current = { body: '', key: '' }
  }

  async function submit(selection: Selection) {
    if (busy || hold) return
    setBusy(true)
    setMessage('')
    const body = JSON.stringify(selection)
    if (retry.current.body !== body) retry.current = { body, key: crypto.randomUUID() }
    try {
      const r = await mutate(path + 's', {
        method: 'POST',
        body,
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': retry.current.key,
        },
      })
      if (r.status === 409)
        return finish('Selection unavailable or another hold is active. Choose again or reload.')
      if (r.status === 429)
        return finish('Wait 30 seconds after expiry for the same spot. Limit of 3 holds in 15 minutes.')
      if (!r.ok) throw Error()
      const result = withDeadline(await r.json())
      if (result.state === 'ACTIVE') {
        setHold(result)
        refresh((n) => n + 1)
        return true
      } else finish('This hold has ended.')
    } catch {
      setMessage('Could not confirm. Retry the same selection or reload to check.')
    } finally {
      setBusy(false)
    }
  }

  const payment = useRef({ intent: '', key: '' })
  async function pay(outcome: 'APPROVE' | 'DECLINE') {
    if (!hold || busy) return
    setBusy(true)
    const intent = hold.id + outcome
    if (payment.current.intent !== intent) payment.current = { intent, key: crypto.randomUUID() }
    try {
      const r = await mutate('/api/reservations/' + hold.id + '/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': payment.current.key },
        body: JSON.stringify({ outcome }),
      })
      if (r.status === 410) return finish('Hold expired. Choose again.')
      if ([404, 409].includes(r.status))
        return finish('Hold unavailable. Check My bookings before trying again.')
      if (!r.ok) throw Error()
      if (!(await r.json()).approved) {
        payment.current = { intent: '', key: '' }
        return setMessage('Simulated decline. Retry before the timer ends.')
      }
      finish('Payment simulated. Your tickets are in My bookings.')
      return true
    } catch {
      setMessage('Result uncertain. Retry the same action or check My bookings.')
    } finally {
      setBusy(false)
    }
  }

  async function cancel() {
    if (!hold || busy) return
    setBusy(true)
    try {
      const r = await mutate('/api/reservations/' + hold.id, { method: 'DELETE' })
      if (!r.ok) throw Error()
      finish('Hold released.')
    } catch {
      setMessage('Could not confirm release. Reload to check.')
    } finally {
      setBusy(false)
    }
  }
  return { hold, busy, message, revision, submit, cancel, finish, pay }
}
