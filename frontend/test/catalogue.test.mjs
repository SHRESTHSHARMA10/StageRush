import test from 'node:test'
import assert from 'node:assert/strict'
import { matches, localDay, upcoming, money } from '../src/catalogue.ts'

const show = {
  artist: 'Diljit Dosanjh',
  title: 'Diljit Dosanjh',
  name: 'Wankhede Stadium',
  genre: 'Punjabi pop',
  city: 'Mumbai',
  timezone: 'Asia/Kolkata',
  starts_at: '2027-01-08T21:00:00Z',
}

test('search and filters combine and ignore query casing', () => {
  const filter = (values) => matches(show, new URLSearchParams(values))
  assert.ok(filter({ q: '  DILjit ', city: 'Mumbai', genre: 'Punjabi pop' }))
  assert.ok(filter({ q: 'wankhede' }))
  assert.ok(!filter({ q: 'dosanjh', genre: 'Rock' }))
  assert.ok(!filter({ city: 'Delhi' }))
})
test('date filters use venue local calendar days even across midnight', () => {
  assert.equal(localDay(show), '2027-01-09')
  assert.ok(matches(show, new URLSearchParams('date=2027-01-09')))
  assert.ok(!matches(show, new URLSearchParams('date=2027-01-08')))
})
test('upcoming performances keep distinct dates and exclude completed shows', () => {
  const earlier = { ...show, starts_at: '2027-01-05T00:00:00Z' }
  const shows = [show, earlier]
  assert.deepEqual(upcoming(shows, 0), [earlier, show])
  assert.deepEqual(upcoming(shows, Date.parse(earlier.starts_at)), [show])
  assert.deepEqual(shows, [show, earlier])
})
test('ticket prices are rendered from minor units without rounding away paise', () => {
  assert.equal(money(150050, 'INR'), '₹1,500.50')
})
