import settings from '@/features/crescer-na-vida/settings.json'
import { deliveryPending } from '@/features/crescer-na-vida/delivery-pending'

export function GET() {
  if (!settings.delivery.ready) return deliveryPending()

  const support = settings.support
  if (
    !support.verified ||
    !support.whopProductId ||
    !/^plan_[a-zA-Z0-9]+$/.test(support.whopVariantId) ||
    support.checkoutUrl !== `https://whop.com/checkout/${support.whopVariantId}`
  ) {
    return Response.json(
      { error: 'O apoio está temporariamente indisponível. O material continua gratuito.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  return new Response(null, {
    status: 303,
    headers: { Location: support.checkoutUrl, 'Cache-Control': 'no-store' },
  })
}
