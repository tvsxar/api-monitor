import { AppError } from '../errors/appError.js';
import { EndpointNotFoundError, EndpointRuleNotFoundError } from '../errors/endpointErrors.js';
import * as endpointRulesRepository from '../repositories/endpointRules.js';
import { findOwnedEndpoint } from '../repositories/endpoints.js';
import type { RulePatch, RuleSuggestion } from '../types/rule.js';
import { ruleInput } from '../validation/rule.js';

export async function saveEndpointRule(ownerId: string, projectId: string, endpointId: string, rule: RuleSuggestion) {
  await requireOwnedEndpoint(ownerId, projectId, endpointId);
  const saved = await endpointRulesRepository.createEndpointRule(endpointId, rule);
  if (!saved) throw new EndpointNotFoundError();

  return saved;
}

export async function listEndpointRules(ownerId: string, projectId: string, endpointId: string) {
  await requireOwnedEndpoint(ownerId, projectId, endpointId);
  return endpointRulesRepository.listEndpointRules(endpointId);
}

export async function updateEndpointRule(
  ownerId: string, projectId: string, endpointId: string, ruleId: string, patch: RulePatch,
) {
  await requireOwnedEndpoint(ownerId, projectId, endpointId);
  const current = await endpointRulesRepository.findEndpointRule(endpointId, ruleId);
  if (!current) throw new EndpointRuleNotFoundError();

  const rule = ruleInput.safeParse({ ...current, ...patch });
  if (!rule.success) throw new AppError(400, rule.error.issues[0].message);

  const updated = await endpointRulesRepository.updateEndpointRule(endpointId, ruleId, rule.data, current);
  if (!updated) throw new AppError(409, 'The rule changed. Reload it and try again.');

  return updated;
}

export async function deleteEndpointRule(ownerId: string, projectId: string, endpointId: string, ruleId: string) {
  await requireOwnedEndpoint(ownerId, projectId, endpointId);
  const deleted = await endpointRulesRepository.deleteEndpointRule(endpointId, ruleId);
  if (!deleted) throw new EndpointRuleNotFoundError();
}

async function requireOwnedEndpoint(ownerId: string, projectId: string, endpointId: string) {
  const endpoint = await findOwnedEndpoint(ownerId, projectId, endpointId);
  if (!endpoint) throw new EndpointNotFoundError();
}
