import assert from 'node:assert/strict'
import { client, dish } from './src/menu.js'

// Run only against a fresh disposable LR6 container.
const server = 'http://127.0.0.1:8000'
const origin = 'https://registerschuller.github.io'
const api = client(server, async (url, options) => {
  const response = await fetch(url, { ...options, headers: { ...options.headers, origin } })
  assert.equal(response.headers.get('access-control-allow-origin'), origin)
  return response
})
for (const method of ['POST', 'DELETE']) {
  const response = await fetch(server + '/api/menu' + (method === 'DELETE' ? '/1' : ''), {
    method: 'OPTIONS',
    headers: { origin, 'Access-Control-Request-Method': method,
      'Access-Control-Request-Headers': 'content-type' }
  })
  assert.ok(response.ok)
  assert.equal(response.headers.get('access-control-allow-origin'), origin)
}
assert.deepEqual(await api.list(), [])
const data = dish('monday', 'breakfast', 'Каша', 300)
const created = await api.add(data)
assert.deepEqual(await api.list(), [{...data, id: created.id}])
await api.remove(created.id)
assert.deepEqual(await api.list(), [])
