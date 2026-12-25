import test from 'node:test'
import assert from 'node:assert/strict'
import { mapVenue } from '../src/model.ts'

test('matches inventory by stable ID and disables missing or sold seats', () => {
  const layout = {sections:[{id:1, kind:'STANDING', name:'Floor'}], seats:[{id:1},{id:2},{id:3}]}
  const result = mapVenue(layout, {seats:[
    {seat_id:3, price_minor:250000, status:'AVAILABLE'}, {seat_id:1,status:'SOLD'}
  ],zones:[{section_id:1,available:4,price_minor:10000}]})
  assert.deepEqual(result.seats.map(s=>s.available),[0,0,1])
  assert.equal(result.seats[2].price,250000)
  assert.equal(result.zones[0].available,4)
  assert.notEqual(result.seats[0].key,result.zones[0].key)
})
