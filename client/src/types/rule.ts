export type RuleSuggestion = {
  path: (string | null)[]
} & (
  | { operator: 'type'; expectedValue: string }
  | { operator: 'equals'; expectedValue: boolean }
  | { operator: 'length_gt'; expectedValue: number }
)

export type EndpointRule = RuleSuggestion & {
  id: string
  endpointId: string
}

export type RulePatch = {
  path?: RuleSuggestion['path']
  operator?: RuleSuggestion['operator']
  expectedValue?: RuleSuggestion['expectedValue']
}
