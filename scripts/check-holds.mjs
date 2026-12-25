// Run against a local demo only. Each client owns a separate guest cookie.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'

const port = process.argv[2] || '4173'
assert.match(port,/^\d+$/)
const base = 'http://localhost:'+port+'/api'
const schedule = await (await fetch(base+'/events')).json()
const show = schedule.find(e=>e.demo && Date.parse(e.starts_at)>Date.now())
assert.ok(show, 'A future demo event is required')
const event = '/events/'+show.id
const current = event+'/reservation'

function guest() {
  let cookie = ''
  return async (path,method='GET',body,key=randomUUID()) => {
    const headers = {'Idempotency-Key':key,'Content-Type':'application/json'}
    if(method!=='GET') {
      const csrf=await fetch(base+'/csrf',{headers:{Cookie:cookie}})
      headers['X-CSRF-TOKEN']=(await csrf.json()).token
    }
    if(cookie) headers.Cookie = cookie
    const response = await fetch(base+path,{method,headers,body:JSON.stringify(body)})
    cookie = response.headers.get('set-cookie')?.split(';')[0] || cookie
    return response
  }
}

const a = guest(), b = guest()
assert.equal((await a(current)).status,204)
assert.equal((await b(current)).status,204)
const stock = async()=> (await (await b(event+'/inventory')).json()).seats
const ids = (await stock()).filter(s=>s.status==='AVAILABLE').slice(0,2).map(s=>s.seat_id)
assert.equal(ids.length,2)
const payload = {seatIds:ids,quantity:2}
const key = randomUUID()
const claim = await a(current+'s','POST',payload,key)
assert.equal(claim.status,200)
const hold = await claim.json()
try {
  assert.equal(hold.state,'ACTIVE')
  assert.equal((await (await a(current)).json()).id,hold.id)
  assert.equal((await (await a(current+'s','POST',payload,key)).json()).id,hold.id)
  assert.equal((await b(current+'s','POST',payload)).status,409)
  assert.equal((await b('/reservations/'+hold.id,'DELETE')).status,404)
  assert.equal((await stock()).filter(s=>ids.includes(s.seat_id)&&s.status==='RESERVED').length,2)
} finally {
  assert.equal((await a('/reservations/'+hold.id,'DELETE')).status,200)
}
assert.equal((await a(current)).status,204)
assert.equal((await stock()).filter(s=>ids.includes(s.seat_id)&&s.status==='AVAILABLE').length,2)
console.log('Hold, retry, conflict, ownership and release passed on port '+port)
