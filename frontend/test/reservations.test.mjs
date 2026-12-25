import test from 'node:test'
import assert from 'node:assert/strict'
import {selection, keysFor, timeLeft} from '../src/reservations.ts'

test('stable seat order and separate standing quantities',()=>{
  assert.deepEqual(selection(['s10','s2'],5),{sectionId:null,seatIds:[2,10],quantity:2})
  assert.deepEqual(keysFor(selection(['z2'],4)),['z2'])
  assert.equal(selection(['z2'],4).quantity,4)
})
test('timer rounds up and cannot go negative',()=>{
  assert.equal(timeLeft(299.6),'5:00')
  assert.equal(timeLeft(-1),'0:00')
})
