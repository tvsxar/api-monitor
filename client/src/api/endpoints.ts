import { apiUrl } from '../config/apiUrl'
import type { CheckResult, RunResult } from '../types/checkResult'
import type { Endpoint, EndpointInput } from '../types/endpoint'
import type { EndpointAccess, EndpointAccessInput } from '../types/endpointAccess'

function endpointsUrl(projectId: string, endpointId?: string) {
  const url = `${apiUrl}/api/projects/${encodeURIComponent(projectId)}/endpoints`
  return endpointId ? `${url}/${encodeURIComponent(endpointId)}` : url
}

export async function runEndpoint(projectId: string, endpointId: string): Promise<RunResult> {
  const res = await fetch(`${endpointsUrl(projectId, endpointId)}/run`, {
    method: 'POST',
    credentials: 'include',
  })

  if (!res.ok) {
    const error = await res.json().catch(() => null)
    throw new Error(error?.message || 'Could not run the check. Try again.')
  }

  return res.json()
}

export async function fetchCheckHistory(projectId: string, endpointId: string): Promise<CheckResult[]> {
  const res = await fetch(`${endpointsUrl(projectId, endpointId)}/checks`, {
    credentials: 'include',
  })

  if (!res.ok) {
    const error = await res.json().catch(() => null)
    throw new Error(error?.message || 'Could not load check history. Try again.')
  }

  return res.json()
}

export async function saveEndpoint(projectId: string, input: EndpointInput, editing: Endpoint | null): Promise<Endpoint> {
  const res = await fetch(endpointsUrl(projectId, editing?.id), {
    method: editing ? 'PUT' : 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  if (!res.ok) {
    const error = await res.json().catch(() => null)
    throw new Error(error?.message || 'Could not save the endpoint. Try again.')
  }

  const endpoint = await res.json()
  return { ...endpoint, access: editing?.access ?? null, lastCheckPassed: editing?.lastCheckPassed ?? null }
}

export async function deleteEndpoint(projectId: string, endpointId: string) {
  const res = await fetch(endpointsUrl(projectId, endpointId), { method: 'DELETE', credentials: 'include' })

  if (!res.ok) {
    const error = await res.json().catch(() => null)
    throw new Error(error?.message || 'Could not delete the endpoint. Try again.')
  }
}

export async function saveEndpointAccess(
  projectId: string,
  endpointId: string,
  input: EndpointAccessInput | null,
): Promise<EndpointAccess | null> {
  const res = await fetch(`${endpointsUrl(projectId, endpointId)}/access`, {
    method: input ? 'PUT' : 'DELETE',
    credentials: 'include',
    headers: input ? { 'Content-Type': 'application/json' } : undefined,
    body: input ? JSON.stringify(input) : undefined,
  })

  if (!res.ok) {
    const error = await res.json().catch(() => null)
    throw new Error(error?.message || 'Could not save access settings. Try again.')
  }

  return input ? res.json() : null
}
