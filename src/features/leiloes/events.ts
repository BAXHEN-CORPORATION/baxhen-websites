const paths = new Set(['', 'e-leiloes-como-funciona', 'leiloes-imoveis', 'terrenos-rusticos', 'e-leiloes-registo', 'riscos-leiloes', 'negociacao-particular', 'custos-comprar-leilao', 'e-leiloes-ou-financas', 'leiloes-carros', 'guia-e-leiloes', 'consultoria-leiloes', 'sobre', 'contactos'].map(slug => `/leiloes-portugal${slug ? `/${slug}` : ''}`))
const sources = new Set(['chatgpt', 'google', 'bing', 'other_search', 'referral', 'direct'])
const actions = new Set(['page_view', 'guide_click', 'sample_open', 'checkout_click'])
const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }

export async function recordEvent(request: Request) {
  const allowedOrigins = new Set(['https://www.baxhen.com', 'https://baxhen.com', 'https://websites.baxhen.com'])
  if (process.env.NODE_ENV !== 'production') allowedOrigins.add('http://localhost:4337')
  if (!allowedOrigins.has(request.headers.get('origin') || '')) return new Response(null, { status: 403, headers })
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return new Response(null, { status: 415, headers })
  if (Number(request.headers.get('content-length') || 0) > 512) return new Response(null, { status: 413, headers })
  try {
    // Bound the body before parsing. Unexpected values and identifying fields are rejected.
    const reader = request.body?.getReader()
    if (!reader) return new Response(null, { status: 400, headers })
    const chunks: Uint8Array[] = []
    let size = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 512) { await reader.cancel(); return new Response(null, { status: 413, headers }) }
      chunks.push(value)
    }
    const bytes = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
    const data = JSON.parse(new TextDecoder().decode(bytes))
    if (!data || Array.isArray(data) || Object.keys(data).sort().join(',') !== 'action,path,source' || !paths.has(data.path) || !sources.has(data.source) || !actions.has(data.action)) return new Response(null, { status: 400, headers })
    // Host logs are the sink; counts are not unique people, verified referrals or purchases.
    console.info(JSON.stringify({ event: 'leiloes.discovery', version: 1, at: new Date().toISOString(), action: data.action, path: data.path, source: data.source }))
    return new Response(null, { status: 204, headers })
  } catch {
    return new Response(null, { status: 400, headers })
  }
}
