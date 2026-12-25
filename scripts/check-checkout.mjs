// Run against a local demo only. Each client owns a separate guest cookie.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'

assert.equal(process.env.COMPOSE_PROJECT_NAME,'stagerush-check')
const port = '14173'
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

import {execFileSync} from 'node:child_process'
import {once} from 'node:events'
const a=guest(), b=guest()
assert.equal((await a(current)).status,204)
assert.equal((await b(current)).status,204)
const socket=new WebSocket('ws://localhost:14173/api/live')
const notice=()=>once(socket,'message',{signal:AbortSignal.timeout(7000)})
await once(socket,'open',{signal:AbortSignal.timeout(7000)})
const inventory=await (await a(event+'/inventory')).json()
const zone=inventory.zones.find(z=>z.available>=2)
assert.ok(zone)
const first=notice()
const response=await a(current+'s','POST',{sectionId:zone.section_id,quantity:2})
assert.equal(response.status,200)
assert.equal((await first)[0].data,String(show.id))
const hold=await response.json()
const checkout='/reservations/'+hold.id+'/checkout'
assert.equal((await b(checkout,'POST',{outcome:'APPROVE'})).status,404)
assert.equal((await (await a(checkout,'POST',{outcome:'DECLINE'})).json()).approved,false)
const second=notice()
const key=randomUUID()
for(let i=0;i<2;i++) {
  const paid=await a(checkout,'POST',{outcome:'APPROVE'},key)
  assert.equal(paid.status,200)
  assert.equal((await paid.json()).approved,true)
}
assert.equal((await second)[0].data,String(show.id))
socket.close()
const tickets=await (await a('/bookings')).json()
assert.equal(tickets[0].artist,show.artist)
assert.equal(tickets[0].venue,show.name)
assert.equal(new Set(tickets.map(t=>t.id)).size,2)
assert.deepEqual(await (await b('/bookings')).json(),[])
execFileSync('docker',['compose','restart','backend'])
for(let i=0;i<40;i++){
  await new Promise(resolve=>setTimeout(resolve,500))
  try { if((await fetch(base+'/health')).ok) break } catch {}
}
assert.deepEqual(await (await a('/bookings')).json(),tickets)
console.log('WebSocket, ownership, decline, replay, tickets and restart recovery passed')
