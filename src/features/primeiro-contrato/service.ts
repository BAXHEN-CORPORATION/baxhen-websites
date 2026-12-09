import { createHash, createHmac, randomBytes } from 'node:crypto'

export const PREFIX = 'primeiro-contrato:v1:'
export const CONSENT_VERSION = '2026-12-09-baxhen-v1'
export interface PrivateStore {
  get<T extends NonNullable<unknown>>(key: string): Promise<T | null>
  set(key: string, value: NonNullable<unknown>): Promise<void>
  delete(key: string): Promise<void>
}
type Context = { getStore: () => Promise<PrivateStore>; secret: string | undefined }
type Entry = { recordType: 'career-interest'; email: string; interest: string; stage: string; course: string; focus: string; source: string; consentVersion: string; createdAt: string; tokenHash: string }
const stages = ['Procuro o primeiro estágio', 'Estou a fazer um estágio', 'Terminei o estágio', 'Procuro o primeiro emprego']
const focuses: Record<string, string[]> = {
  'cv-review': ['Estrutura e clareza do CV', 'Explicar a experiência e os projetos', 'Adaptar o CV a uma oportunidade', 'Criar um plano de evidências do estágio'],
  'voice-app': ['Registar o meu dia sem escrever', 'Reconhecer competências e resultados', 'Melhorar o meu currículo', 'Identificar oportunidades alinhadas comigo'],
}
const limits = new Map<string, { count: number; expires: number }>()
const locks = new Map<string, Promise<unknown>>()
const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const keyed = (value: string, secret: string) => createHmac('sha256', secret).update(value).digest('hex')
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' } })

async function serial<T>(key: string, work: () => Promise<T>): Promise<T> {
  const previous = locks.get(key) || Promise.resolve()
  const current = previous.catch(() => {}).then(work)
  locks.set(key, current)
  try { return await current } finally { if (locks.get(key) === current) locks.delete(key) }
}
function limited(key: string, max: number) {
  const now = Date.now()
  for (const [k, item] of limits) if (item.expires <= now) limits.delete(k)
  const item = limits.get(key) || { count: 0, expires: now + 600_000 }
  item.count++
  limits.set(key, item)
  return item.count > max
}
async function bodyOf(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json' || Number(request.headers.get('content-length')) > 4096 || !request.body) return null
  const reader = request.body.getReader(), chunks: Uint8Array[] = []
  let bytes = 0
  try {
    while (true) { const result = await reader.read(); if (result.done) break; bytes += result.value.byteLength; if (bytes > 4096) { await reader.cancel(); return null }; chunks.push(result.value) }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))) as Record<string, unknown>
  } catch { return null } finally { reader.releaseLock() }
}
export async function handleInterest(request: Request, action: string, context: Context) {
  if (request.method !== 'POST') return json({ error: 'Método não permitido.' }, 405)
  if (!['waitlist', 'remove'].includes(action)) return json({ error: 'Página não encontrada.' }, 404)
  const origin = request.headers.get('origin')
  if (!origin || ![new URL(request.url).origin, 'https://www.baxhen.com', 'https://baxhen.com', 'https://websites.baxhen.com'].includes(origin)) return json({ error: 'Pedido não autorizado a partir desta origem.' }, 403)
  const body = await bodyOf(request)
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Não foi possível ler o formulário.' }, 400)
  if (!context.secret) return json({ error: 'A lista está temporariamente indisponível.' }, 503)
  const secret = context.secret
  try {
    if (action === 'remove') {
      if (typeof body.token !== 'string' || !/^[a-f0-9]{48}$/.test(body.token) || Object.keys(body).some(k => k !== 'token')) return json({ error: 'A chave de gestão não é válida.' }, 400)
      const store = await context.getStore(), tokenHash = digest(body.token), tokenKey = PREFIX + 'token:' + tokenHash
      const link = await store.get<{ entryKey?: string }>(tokenKey)
      if (!link?.entryKey?.startsWith(PREFIX + 'entry:')) return json({ ok: true })
      await serial(link.entryKey, async () => {
        const entry = await store.get<Entry>(link.entryKey!)
        if (entry?.recordType === 'career-interest' && entry.tokenHash === tokenHash) await store.delete(link.entryKey!)
        await store.delete(tokenKey)
      })
      return json({ ok: true })
    }
    if (Object.keys(body).some(k => !['email', 'interest', 'stage', 'course', 'focus', 'website', 'consent', 'source'].includes(k))) return json({ error: 'Confirma os campos do formulário.' }, 400)
    if (body.website) return json({ ok: true })
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const interest = typeof body.interest === 'string' ? body.interest : ''
    const stage = typeof body.stage === 'string' ? body.stage : ''
    const course = typeof body.course === 'string' ? body.course.trim() : ''
    const focus = typeof body.focus === 'string' ? body.focus : ''
    const source = typeof body.source === 'string' && /^\/primeiro-contrato(?:\/[a-z-]+)?\/?$/.test(body.source) ? body.source : '/primeiro-contrato'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !Object.hasOwn(focuses, interest) || !stages.includes(stage) || course.length > 100 || (focus && !focuses[interest].includes(focus)) || body.consent !== true) return json({ error: 'Revê o e-mail, a fase e a autorização para esta lista.' }, 400)
    const emailKey = keyed(email, secret), ip = request.headers.get('x-nf-client-connection-ip') || request.headers.get('cf-connecting-ip')
    if (limited('email:' + emailKey, 5) || (ip && limited('ip:' + keyed(ip, secret), 60))) return json({ error: 'Houve várias tentativas. Aguarda alguns minutos antes de tentar novamente.' }, 429)
    const entryKey = PREFIX + 'entry:' + keyed(interest + ':' + email, secret), store = await context.getStore()
    return await serial(entryKey, async () => {
      const previous = await store.get<Entry>(entryKey)
      if (previous?.recordType === 'career-interest') return json({ ok: true }, 201)
      const token = randomBytes(24).toString('hex'), tokenHash = digest(token), tokenKey = PREFIX + 'token:' + tokenHash
      await store.set(tokenKey, { entryKey })
      try { await store.set(entryKey, { recordType: 'career-interest', email, interest, stage, course, focus, source, consentVersion: CONSENT_VERSION, createdAt: new Date().toISOString(), tokenHash } satisfies Entry) }
      catch (error) { await store.delete(tokenKey).catch(() => {}); throw error }
      const saved = await store.get<Entry>(entryKey)
      if (saved?.tokenHash !== tokenHash) { await store.delete(tokenKey); return json({ ok: true }, 201) }
      return json({ ok: true, manageToken: token }, 201)
    })
  } catch { return json({ error: 'Não conseguimos confirmar o pedido agora. Tenta novamente mais tarde.' }, 503) }
}
