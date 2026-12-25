import {useEffect,useState} from 'react'

export function useLive(event:number) {
  const [revision,refresh] = useState(0)
  const [online,status] = useState(false)
  useEffect(()=>{
    let closed=false, reconnect:number, pending:number, socket:WebSocket
    function sync() {
      if(!pending) pending=window.setTimeout(()=>{pending=0;refresh(v=>v+1)},150)
    }
    function connect() {
      socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/live')
      socket.onopen=()=>{status(true);sync()}
      socket.onmessage=e=>{if(e.data==='*'||e.data===String(event)) sync()}
      socket.onclose=()=>{
        status(false)
        if(!closed) reconnect=window.setTimeout(connect,3000+Math.random()*1500)
      }
    }
    connect()
    window.addEventListener('focus',sync)
    return ()=>{
      closed=true
      clearTimeout(reconnect)
      clearTimeout(pending)
      socket.close()
      window.removeEventListener('focus',sync)
    }
  },[event])
  return {revision,online}
}
