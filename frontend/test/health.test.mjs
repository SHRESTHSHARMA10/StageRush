import test from 'node:test'
import assert from 'node:assert/strict'
import { checkHealth } from '../src/health.ts'

test('checks the API endpoint and recognizes UP', async () => {
  const result = await checkHealth(async url => {
    assert.equal(url, '/api/health')
    return Response.json({ status: 'UP' })
  })
  assert.equal(result, true)
})

test('rejects HTTP failures, unexpected responses and network errors', async () => {
  for (const request of [
    async () => Response.json({ status: 'UP' }, { status: 503 }),
    async () => Response.json({ status: 'DOWN' }),
    async () => new Response('invalid'),
    async () => { throw new Error('offline') },
  ]) {
    assert.equal(await checkHealth(request), false)
  }
})
