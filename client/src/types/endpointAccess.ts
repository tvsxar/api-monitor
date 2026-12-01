export type KeyLocation = 'HEADER' | 'QUERY'

export type EndpointAccess = {
  type: 'API_KEY' | 'LOGIN'
  keyLocation: KeyLocation | null
  keyName: string | null
  loginPath: string | null
}

export type EndpointAccessInput =
  | { type: 'API_KEY'; keyLocation: KeyLocation; keyName: string; key: string }
  | { type: 'LOGIN'; loginPath: string; email: string; password: string }
