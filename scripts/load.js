import http from 'k6/http'
import { check, sleep } from 'k6'
import { Counter } from 'k6/metrics'

const winners = new Counter('successful_claims')
const root = 'http://load-api:8080/api'
export const options = {
  scenarios: {
    drop: {
      executor: 'shared-iterations',
      vus: 8,
      iterations: 40,
      maxDuration: '30s',
      gracefulStop: '0s',
    },
  },
  thresholds: {
    successful_claims: ['count==1'],
    checks: ['rate==1'],
    iterations: ['count==40'],
    http_req_failed: ['rate==0'],
    http_req_duration: ['p(95)<2000'],
  },
}

// Draw from the expanded demo, not archived concerts or a fixed seat ID.
// setup runs once, so all virtual users contend for the same chair.
export function setup() {
  const event = http
    .get(root + '/events')
    .json()
    .find((e) => e.demo)
  const layout = http.get(root + '/venues/' + event.venue_id + '/layout').json()
  const block = layout.sections.find((s) => s.name === 'Upper Bowl 403')
  const ids = new Set(layout.seats.filter((s) => s.section_id === block.id).map((s) => s.id))
  const inventory = http.get(root + '/events/' + event.id + '/inventory').json()
  const seat = inventory.seats.find((s) => ids.has(s.seat_id) && s.status === 'AVAILABLE')
  if (!seat) throw new Error('Missing isolated upper bowl inventory')
  return { eventId: event.id, seatId: seat.seat_id }
}

export default function ({ eventId, seatId }) {
  const csrf = http.get(root + '/csrf')
  const payload = JSON.stringify({ seatIds: [seatId], quantity: 1 })
  const claim = http.post(root + '/events/' + eventId + '/reservations', payload, {
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': csrf.json('token'),
      'Idempotency-Key': '00000000-0000-4000-8000-' + String(__VU * 100 + __ITER).padStart(12, '0'),
    },
    responseCallback: http.expectedStatuses(200, 409),
  })
  winners.add(claim.status === 200 ? 1 : 0)
  check(claim, { 'hold or conflict': (r) => r.status === 200 || r.status === 409 })
  const inventory = http.get(root + '/events/' + eventId + '/inventory')
  check(inventory, {
    'seat protected': (r) =>
      r.json('seats').some((s) => s.seat_id === seatId && s.status === 'RESERVED'),
  })
  sleep(0.25)
}
