export type Endpoint = {
  id: string
  name: string
  path: string
  intervalSeconds: number
  timeoutMs: number
  expectedStatus: number
  access: {
    type: 'API_KEY' | 'LOGIN'
    keyLocation: 'HEADER' | 'QUERY' | null
    keyName: string | null
    loginPath: string | null
  } | null
}

export type EndpointInput = {
  name: string
  path: string
  intervalSeconds?: number
  timeoutMs?: number
  expectedStatus?: number
}
