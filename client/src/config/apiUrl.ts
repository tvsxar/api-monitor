const configuredUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://127.0.0.1:3000' : '')

if (!configuredUrl) {
  throw new Error('Set VITE_API_URL to the public API origin')
}

export const apiUrl = configuredUrl.replace(/\/$/, '')
