import type { PrivateStore } from './service'

export async function getInterestStore(): Promise<PrivateStore> {
  const [{ getPayload }, { default: config }] = await Promise.all([import('payload'), import('@payload-config')])
  const payload = await getPayload({ config })
  // The existing database KV collection denies all public CRUD access.
  // Only purpose-scoped server routes read, write or delete this namespace.
  return payload.kv
}
