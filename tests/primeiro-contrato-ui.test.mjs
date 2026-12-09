import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { JSDOM } from 'jsdom'

const html = fs.readFileSync('public/primeiro-contrato/curriculo-online-gratis/index.html', 'utf8')
const script = fs.readFileSync('public/primeiro-contrato/app-r001.js', 'utf8')
function editor() {
  const dom = new JSDOM(html, { url: 'https://www.baxhen.com/primeiro-contrato/curriculo-online-gratis', runScripts: 'outside-only' })
  dom.window.eval(script)
  return dom
}
function fill(dom, key, value) {
  const field = dom.window.document.getElementById('cv-' + key)
  field.value = value
  field.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
}
test('CV preview maps every field to its own section inside the surrounding article section', () => {
  const dom = editor(), doc = dom.window.document
  for (const [key, value] of Object.entries({ name: 'Inês Exemplo', contact: 'ines@example.test', profile: 'Perfil próprio', education: 'Gestão 2027', projects: 'Projeto académico', skills: 'Português' })) fill(dom, key, value)
  const sheet = doc.querySelector('.cv-sheet')
  assert.equal(sheet.querySelector('.cv-name').textContent, 'Inês Exemplo')
  assert.equal(sheet.querySelector('.cv-contact').textContent, 'ines@example.test')
  assert.deepEqual(Array.from(sheet.querySelectorAll(':scope > section > p'), p => p.textContent), ['Perfil próprio', 'Gestão 2027', 'Projeto académico', 'Português'])
  assert.equal(sheet.querySelectorAll('[data-empty=true]').length, 0)
  fill(dom, 'education', '')
  assert.equal(sheet.querySelectorAll(':scope > section')[1].dataset.empty, 'true')
  assert.equal(sheet.querySelector('.cv-name').textContent, 'Inês Exemplo')
  dom.window.close()
})
test('text export includes only filled sections and does not send CV fields to a server', async () => {
  const dom = editor(), doc = dom.window.document
  let exported, clicked = false, requests = 0
  dom.window.Blob = Blob
  dom.window.URL.createObjectURL = blob => { exported = blob; return 'blob:local-test' }
  dom.window.URL.revokeObjectURL = () => {}
  dom.window.HTMLAnchorElement.prototype.click = function () { clicked = this.download === 'rascunho-curriculo.txt' && this.isConnected }
  dom.window.fetch = () => { requests++; throw new Error('CV must remain local') }
  fill(dom, 'name', 'Inês Exemplo')
  fill(dom, 'education', 'Gestão 2027')
  doc.querySelector('[data-cv-action=download]').click()
  assert.equal(await exported.text(), 'Inês Exemplo\n\nFORMAÇÃO\nGestão 2027')
  assert.equal(clicked, true)
  assert.equal(requests, 0)
  dom.window.close()
})
