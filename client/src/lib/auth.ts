import { createAuthClient } from 'better-auth/react'
import { apiUrl } from '../config/apiUrl'

export const authClient = createAuthClient({
  baseURL: apiUrl,
  fetchOptions: { credentials: 'include' },
})
