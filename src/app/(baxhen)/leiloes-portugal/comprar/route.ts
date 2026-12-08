import { checkout } from '@/features/leiloes/checkout'

export const dynamic = 'force-dynamic'

export function GET() {
  return checkout()
}
