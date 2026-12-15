import type { EndpointAccess } from './endpointAccess'

export type Endpoint = {
  id: string
  name: string
  path: string
  intervalSeconds: number
  timeoutMs: number
  expectedStatus: number
  access: EndpointAccess | null
  lastCheckPassed: boolean | null
}

export type EndpointInput = {
  name: string
  path: string
  intervalSeconds?: number
  timeoutMs?: number
  expectedStatus?: number
}
