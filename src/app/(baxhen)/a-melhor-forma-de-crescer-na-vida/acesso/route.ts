import settings from '@/features/crescer-na-vida/settings.json'
import { deliveryPending } from '@/features/crescer-na-vida/delivery-pending'

export function GET() {
  if (!settings.delivery.ready) return deliveryPending()

  const access = settings.access
  if (
    !access.verified ||
    access.whopProductId !== settings.support.whopProductId ||
    !/^plan_[a-zA-Z0-9]+$/.test(access.whopVariantId) ||
    access.checkoutUrl !== `https://whop.com/checkout/${access.whopVariantId}`
  ) {
    return Response.json(
      { error: 'O acesso está temporariamente indisponível. Tente novamente em breve.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  return new Response(null, {
    status: 303,
    headers: { Location: access.checkoutUrl, 'Cache-Control': 'no-store' },
  })
}
