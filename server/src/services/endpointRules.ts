import { EndpointNotFoundError } from '../errors/endpointErrors.js';
import { createEndpointRule } from '../repositories/endpointRules.js';
import { findOwnedEndpoint } from '../repositories/endpoints.js';
import type { RuleSuggestion } from '../types/rule.js';

export async function saveEndpointRule(ownerId: string, projectId: string, endpointId: string, rule: RuleSuggestion) {
  const endpoint = await findOwnedEndpoint(ownerId, projectId, endpointId);
  if (!endpoint) throw new EndpointNotFoundError();

  const saved = await createEndpointRule(endpoint.id, rule);
  if (!saved) throw new EndpointNotFoundError();

  return saved;
}
