import type { RuleSuggestion } from './rule'

export type RunResult = {
  status?: number
  error?: string
  expectedStatus: number
  durationMs: number
  passed: boolean
}

export type CheckResult = {
  id: string
  endpointId: string
  checkedAt: string
  actualStatus: number | null
  error: string | null
  expectedStatus: number
  durationMs: number
  passed: boolean
  failedRules: (RuleSuggestion & { reason?: 'response_json_unavailable' })[]
}
