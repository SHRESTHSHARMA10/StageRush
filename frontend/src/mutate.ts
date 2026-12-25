// Retrieve a session-bound token before each write, including after browser idle time.
export async function mutate(url:string, init:RequestInit) {
  const response=await fetch('/api/csrf',{cache:'no-store'})
  if(!response.ok) throw Error('Session unavailable')
  const {token}=await response.json()
  return fetch(url,{...init,headers:{...init.headers,'X-CSRF-TOKEN':token}})
}
