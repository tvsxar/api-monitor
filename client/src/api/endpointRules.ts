import { apiUrl } from '../config/apiUrl'
import type { EndpointRule, RulePatch, RuleSuggestion } from '../types/rule'

function rulesUrl(projectId: string, endpointId: string, ruleId?: string) {
  const url = `${apiUrl}/api/projects/${encodeURIComponent(projectId)}/endpoints/${encodeURIComponent(endpointId)}/rules`
  return ruleId === undefined ? url : `${url}/${encodeURIComponent(ruleId)}`
}

async function checkResponse(res: Response, fallbackMessage: string) {
  if (!res.ok) {
    const error = await res.json().catch(() => null)
    throw new Error(error?.message || fallbackMessage)
  }
}

export async function fetchEndpointRules(
  projectId: string,
  endpointId: string,
  signal?: AbortSignal,
): Promise<EndpointRule[]> {
  const res = await fetch(rulesUrl(projectId, endpointId), { credentials: 'include', signal })
  await checkResponse(res, 'Could not load rules. Try again.')
  return res.json()
}

export async function suggestEndpointRules(projectId: string, endpointId: string): Promise<RuleSuggestion[]> {
  const res = await fetch(`${rulesUrl(projectId, endpointId)}/suggestions`, {
    method: 'POST',
    credentials: 'include',
  })
  await checkResponse(res, 'Could not suggest rules. Try again.')
  const { suggestions } = await res.json()
  return suggestions
}

export async function saveEndpointRule(
  projectId: string,
  endpointId: string,
  rule: RuleSuggestion,
): Promise<EndpointRule> {
  const res = await fetch(rulesUrl(projectId, endpointId), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(rule),
  })
  await checkResponse(res, 'Could not save the rule. Try again.')
  return res.json()
}

export async function updateEndpointRule(
  projectId: string,
  endpointId: string,
  ruleId: string,
  changes: RulePatch,
): Promise<EndpointRule> {
  const res = await fetch(rulesUrl(projectId, endpointId, ruleId), {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  })
  await checkResponse(res, 'Could not update the rule. Try again.')
  return res.json()
}

export async function deleteEndpointRule(projectId: string, endpointId: string, ruleId: string): Promise<void> {
  const res = await fetch(rulesUrl(projectId, endpointId, ruleId), {
    method: 'DELETE',
    credentials: 'include',
  })
  await checkResponse(res, 'Could not delete the rule. Try again.')
}
