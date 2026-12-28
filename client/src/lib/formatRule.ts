import type { RuleSuggestion } from '../types/rule'

const ruleLabels = {
  type: 'Type is',
  equals: 'Equals',
  length_gt: 'Length is greater than',
}

export function formatRuleCondition(rule: RuleSuggestion) {
  return `${ruleLabels[rule.operator]} ${rule.expectedValue}`
}

export function formatRulePath(path: RuleSuggestion['path']) {
  let label = ''
  for (const part of path) {
    if (part === null) label += '[*]'
    else if (/^[a-zA-Z_$][\w$]*$/.test(part)) label += label ? `.${part}` : part
    else label += `[${JSON.stringify(part)}]`
  }
  return label || 'Response body'
}
