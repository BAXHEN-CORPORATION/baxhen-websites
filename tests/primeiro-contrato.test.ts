import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handleInterest, PREFIX, type PrivateStore } from '../src/features/primeiro-contrato/service.ts'

class MemoryStore implements PrivateStore {
  values = new Map<string, NonNullable<unknown>>()
  async get<T extends NonNullable<unknown>>(key: string): Promise<T | null> { const value = this.values.get(key); return value === undefined ? null : value as T }
  async set(key: string, value: NonNullable<unknown>) { this.values.set(key, structuredClone(value)) }
  async delete(key: string) { this.values.delete(key) }
}
const secret = 'local-test-only-primeiro-contrato-secret'
const input = (email: string, interest = 'cv-review') => ({ email, interest, stage: 'Estou a fazer um estágio', course: 'Gestão', focus: '', website: '', consent: true, source: '/primeiro-contrato/revisao-curriculo' })
const request = (body: unknown, origin = 'https://www.baxhen.com') => new Request('https://websites.baxhen.com/primeiro-contrato/api/waitlist', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) })
const context = (store: MemoryStore) => ({ secret, getStore: async () => store })

test('separates lists, preserves existing consent, and returns management keys only on new registrations', async () => {
  const store = new MemoryStore(), data = input('lists@example.test')
  const first = await handleInterest(request(data), 'waitlist', context(store)), one = await first.json()
  assert.equal(first.status, 201)
  assert.match(one.manageToken, /^[a-f0-9]{48}$/)
  const duplicate = await (await handleInterest(request({ ...data, course: 'Other' }), 'waitlist', context(store))).json()
  assert.deepEqual(duplicate, { ok: true })
  const two = await (await handleInterest(request(input(data.email, 'voice-app')), 'waitlist', context(store))).json()
  assert.notEqual(one.manageToken, two.manageToken)
  assert.equal([...store.values.values()].filter((v: any) => v.recordType === 'career-interest').length, 2)
  const existing = [...store.values.values()].find((v: any) => v.recordType === 'career-interest' && v.interest === 'cv-review') as { course: string }
  assert.equal(existing.course, 'Gestão')
  assert.ok([...store.values.keys()].every(k => k.startsWith(PREFIX) && !k.includes(data.email)))
  assert.ok(!JSON.stringify(one).includes(data.email))
  assert.equal((await handleInterest(request({ token: one.manageToken }), 'remove', context(store))).status, 200)
  assert.equal((await handleInterest(request({ token: one.manageToken }), 'remove', context(store))).status, 200)
  assert.equal([...store.values.values()].filter((v: any) => v.recordType === 'career-interest').length, 1)
  await handleInterest(request({ token: two.manageToken }), 'remove', context(store))
  assert.equal(store.values.size, 0)
})

test('rejects invalid input, malicious origins, missing consent, malformed and oversized bodies', async () => {
  const store = new MemoryStore(), data = input('invalid@example.test')
  for (const body of [null, [], { ...data, consent: false }, { ...data, consent: 'true' }, { ...data, interest: '__proto__' }, { ...data, stage: 'invented' }, { ...data, focus: 'invented' }, { ...data, course: 'x'.repeat(101) }, { ...data, email: 'invalid' }, { ...data, cv: 'private' }]) assert.equal((await handleInterest(request(body), 'waitlist', context(store))).status, 400)
  assert.equal((await handleInterest(request(data, 'https://attacker.example'), 'waitlist', context(store))).status, 403)
  for (const body of ['{', 'x'.repeat(4097), new Uint8Array([0xff])]) {
    const req = new Request('https://www.baxhen.com/primeiro-contrato/api/waitlist', { method: 'POST', headers: { origin: 'https://www.baxhen.com', 'content-type': 'application/json' }, body })
    assert.equal((await handleInterest(req, 'waitlist', context(store))).status, 400)
  }
  assert.equal(store.values.size, 0)
  assert.equal((await handleInterest(request({ token: 'bad' }), 'remove', context(store))).status, 400)
})

test('serializes duplicate requests in one worker and never replaces an existing management receipt', async () => {
  const store = new MemoryStore(), data = input('concurrent@example.test')
  const results = await Promise.all(Array.from({ length: 4 }, async () => (await handleInterest(request(data), 'waitlist', context(store))).json()))
  assert.equal(results.filter(result => result.manageToken).length, 1)
  assert.equal(store.values.size, 2)
})

test('limits repeated attempts by email without globally throttling visitors when no IP is supplied', async () => {
  const store = new MemoryStore()
  for (let i = 0; i < 5; i++) assert.equal((await handleInterest(request(input('limited@example.test')), 'waitlist', context(store))).status, 201)
  assert.equal((await handleInterest(request(input('limited@example.test')), 'waitlist', context(store))).status, 429)
  assert.equal((await handleInterest(request(input('another@example.test')), 'waitlist', context(store))).status, 201)
})

test('fails closed without storage or secret and does not return private data in errors', async () => {
  const store = new MemoryStore()
  assert.equal((await handleInterest(request(input('no-secret@example.test')), 'waitlist', { ...context(store), secret: undefined })).status, 503)
  const response = await handleInterest(request(input('no-store@example.test')), 'waitlist', { secret, getStore: async () => { throw new Error('private database details') } })
  assert.equal(response.status, 503)
  assert.ok(!(await response.text()).includes('private database details'))
})
