import settings from './settings.json'

export function checkout(kind: 'access' | 'support') {
  const plan = settings[kind]
  if (
    !settings.delivery.ready ||
    !settings.whopProductId ||
    !settings.delivery.experienceId ||
    !plan.verified ||
    !/^plan_[a-zA-Z0-9]+$/.test(plan.whopPlanId) ||
    plan.checkoutUrl !== `https://whop.com/checkout/${plan.whopPlanId}`
  ) {
    return new Response(
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Access is being prepared | Baxhen</title><body style="background:#faf8f1;color:#173f35;font:18px/1.7 system-ui,sans-serif;max-width:620px;margin:12vh auto;padding:24px"><h1>We are preparing your access.</h1><p>The English e-book and worksheet are being set up on Whop. Checkout will be available once the files are ready.</p><p><a style="color:inherit" href="/the-best-way-to-grow-in-life">Back to the guide</a></p></body></html>',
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

  return new Response(null, {
    status: 303,
    headers: { Location: plan.checkoutUrl, 'Cache-Control': 'no-store' },
  })
}
