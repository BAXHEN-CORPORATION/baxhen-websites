import { handleInterest } from '@/features/primeiro-contrato/service'
import { getInterestStore } from '@/features/primeiro-contrato/payload-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params
  return handleInterest(request, action, { getStore: getInterestStore, secret: process.env.PAYLOAD_SECRET })
}
