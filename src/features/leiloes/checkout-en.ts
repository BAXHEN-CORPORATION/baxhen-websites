import settings from './settings-en.json'

export function checkoutEnglish() {
  if (
    !settings.ready ||
    !settings.whop_product_id ||
    !settings.experience_id ||
    settings.native_files.length !== 2 ||
    !/^plan_[a-zA-Z0-9]+$/.test(settings.whop_plan_id) ||
    settings.checkout_url !== `https://whop.com/checkout/${settings.whop_plan_id}`
  ) {
    return new Response(
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Access being prepared | Baxhen</title><body style="font:18px/1.7 system-ui;max-width:620px;margin:12vh auto;padding:24px;color:#163d3a;background:#f7f4ec"><h1>We are preparing access to the guide.</h1><p>Purchase opens after file delivery is checked.</p><a href="/auctions-portugal/e-leiloes-guide">Back to the guide</a></body></html>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
    )
  }

  return new Response(null, {
    status: 303,
    headers: { Location: settings.checkout_url, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  })
}
