export function deliveryPending() {
  return new Response(
    `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acesso em preparação | Baxhen</title><body style="background:#faf8f1;color:#173f35;font:18px/1.7 system-ui,sans-serif;max-width:620px;margin:12vh auto;padding:24px"><h1>Estamos preparando seu acesso.</h1><p>O e-book e a ficha estão sendo organizados na Whop. O checkout ficará disponível assim que os arquivos estiverem prontos.</p><p><a style="color:inherit" href="/a-melhor-forma-de-crescer-na-vida">Voltar à página do e-book</a></p></body></html>`,
    {
      status: 503,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex',
      },
    },
  )
}
