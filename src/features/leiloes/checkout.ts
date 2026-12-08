import settings from './settings.json'

export function checkout() {
  if (
    !settings.ready ||
    !settings.whop_product_id ||
    !settings.experience_id ||
    settings.native_files.length !== 2 ||
    !/^plan_[a-zA-Z0-9]+$/.test(settings.whop_plan_id) ||
    settings.checkout_url !== `https://whop.com/checkout/${settings.whop_plan_id}`
  ) {
    return new Response(
      '<!doctype html><html lang="pt-PT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acesso em preparação | Baxhen</title><body style="font:18px/1.7 system-ui;max-width:620px;margin:12vh auto;padding:24px;color:#163d3a;background:#f7f4ec"><h1>Estamos a preparar o acesso ao guia.</h1><p>A compra será aberta depois de conferir a entrega dos ficheiros.</p><a href="/leiloes-portugal/guia-e-leiloes">Voltar ao guia</a></body></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
    )
  }

  return new Response(null, {
    status: 303,
    headers: { Location: settings.checkout_url, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  })
}
