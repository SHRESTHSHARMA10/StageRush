import http from 'k6/http'
import {check,sleep} from 'k6'
import {Counter} from 'k6/metrics'

const winners=new Counter('successful_claims')
const root='http://load-api:8080/api'
export const options={
  scenarios:{drop:{executor:'shared-iterations',vus:8,iterations:40,maxDuration:'30s',gracefulStop:'0s'}},
  thresholds:{successful_claims:['count==1'],checks:['rate==1'],iterations:['count==40'],
    http_req_failed:['rate==0'],http_req_duration:['p(95)<2000']}
}

export default function() {
  const csrf=http.get(root+'/csrf')
  const payload=JSON.stringify({seatIds:[1],quantity:1})
  const claim=http.post(root+'/events/1/reservations',payload,{
    headers:{'Content-Type':'application/json','X-CSRF-TOKEN':csrf.json('token'),
      'Idempotency-Key':'00000000-0000-4000-8000-'+String(__VU*100+__ITER).padStart(12,'0')},
    responseCallback:http.expectedStatuses(200,409)
  })
  winners.add(claim.status===200?1:0)
  check(claim,{'hold or conflict':r=>r.status===200||r.status===409})
  const inventory=http.get(root+'/events/1/inventory')
  check(inventory,{'seat protected':r=>r.json('seats.0.status')==='RESERVED'})
  sleep(0.25)
}
