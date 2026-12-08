import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { recordEvent } from '../src/features/leiloes/events.ts'

const script = fs.readFileSync('public/leiloes-portugal/discovery-r001.js', 'utf8')
function render(href: string, referrer = '', cached?: string, privacy = false) {
  const sent: { action: string; path: string; source: string }[] = []
  let click: (event: unknown) => void = () => {}
  vm.runInNewContext(script, {
    URL, navigator: { doNotTrack: privacy ? '1' : null }, location: new URL(href),
    sessionStorage: { getItem: () => cached, setItem: () => {} },
    document: { referrer, querySelector: () => ({ href: 'https://www.baxhen.com/leiloes-portugal/riscos-leiloes' }), addEventListener: (_: string, fn: typeof click) => { click = fn } },
    fetch: (_: string, options: { body: string }) => { sent.push(JSON.parse(options.body)); return Promise.resolve() },
  })
  return { sent, click }
}

test('classifies ChatGPT and preserves the category across internal navigation', () => {
  assert.equal(render('https://www.baxhen.com/leiloes-portugal?utm_source=chatgpt.com').sent[0].source, 'chatgpt')
  assert.equal(render('https://www.baxhen.com/leiloes-portugal', 'https://chatgpt.com/c/private').sent[0].source, 'chatgpt')
  assert.equal(render('https://www.baxhen.com/leiloes-portugal', 'https://www.baxhen.com/leiloes-portugal', 'chatgpt').sent[0].source, 'chatgpt')
  assert.equal(render('https://www.baxhen.com/leiloes-portugal', 'https://chatgpt.com.attacker.test/').sent[0].source, 'referral')
})
test('does not send URL parameters, complete referrers or identifying fields', () => {
  const result = render('https://www.baxhen.com/leiloes-portugal?email=private@example.com&utm_source=private', 'https://www.google.pt/search?q=private')
  assert.deepEqual(result.sent, [{ action: 'page_view', path: '/leiloes-portugal/riscos-leiloes', source: 'google' }])
  result.click({ target: { closest: () => ({ href: 'https://www.baxhen.com/leiloes-portugal/comprar' }) } })
  assert.equal(result.sent[1].action, 'checkout_click')
  assert.equal(render('https://www.baxhen.com/leiloes-portugal', '', undefined, true).sent.length, 0)
})

function request(body: unknown, origin = 'https://www.baxhen.com') {
  return new Request('https://websites.baxhen.com/leiloes-portugal/events', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) })
}
test('accepts only the bounded event schema and logs no extra request fields', async () => {
  const original = console.info
  const logs: string[] = []
  console.info = (value: string) => { logs.push(value) }
  try {
    const body = { action: 'page_view', path: '/leiloes-portugal', source: 'chatgpt' }
    const response = await recordEvent(request(body))
    assert.equal(response.status, 204)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(logs.length, 1)
    assert.deepEqual(Object.keys(JSON.parse(logs[0])).sort(), ['action', 'at', 'event', 'path', 'source', 'version'])
    for (const invalid of [{ ...body, email: 'private@example.com' }, { ...body, path: '/admin' }, { ...body, source: 'private@example.com' }, { ...body, action: 'purchase' }, null]) {
      assert.equal((await recordEvent(request(invalid))).status, 400)
    }
    assert.equal((await recordEvent(request(body, 'https://attacker.test'))).status, 403)
    assert.equal((await recordEvent(request({ ...body, source: 'x'.repeat(600) }))).status, 413)
    assert.equal(logs.length, 1)
  } finally { console.info = original }
})

test('English edition accepts its canonical routes and rejects invented variants', async () => {
  const original = console.info
  console.info = () => {}
  try {
    for (const path of ['/auctions-portugal', '/auctions-portugal/e-leiloes-guide', '/auctions-portugal/property-auctions']) {
      assert.equal((await recordEvent(request({ action: 'page_view', path, source: 'chatgpt' }))).status, 204)
    }
    assert.equal((await recordEvent(request({ action: 'page_view', path: '/auctions-portugal/guia-e-leiloes', source: 'chatgpt' }))).status, 400)
  } finally { console.info = original }
})
