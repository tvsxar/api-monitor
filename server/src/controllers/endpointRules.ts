import type { Request, Response } from 'express';
import { getSessionUserId } from '../middleware/requireSession.js';
import {
  deleteEndpointRule,
  listEndpointRules,
  saveEndpointRule,
  updateEndpointRule,
} from '../services/endpointRules.js';
import { suggestEndpointRules } from '../services/runEndpoint.js';

export async function suggestEndpointRulesController(req: Request, res: Response) {
  const { projectId, endpointId } = req.params;
  const suggestions = await suggestEndpointRules(getSessionUserId(res), projectId as string, endpointId as string);
  res.json({ suggestions });
}

export async function saveEndpointRuleController(req: Request, res: Response) {
  const { projectId, endpointId } = req.params;
  const rule = await saveEndpointRule(getSessionUserId(res), projectId as string, endpointId as string, req.body);
  res.status(201).json(rule);
}

export async function listEndpointRulesController(req: Request, res: Response) {
  const { projectId, endpointId } = req.params;
  const rules = await listEndpointRules(getSessionUserId(res), projectId as string, endpointId as string);
  res.json(rules);
}

export async function updateEndpointRuleController(req: Request, res: Response) {
  const { projectId, endpointId, ruleId } = req.params;
  const rule = await updateEndpointRule(
    getSessionUserId(res), projectId as string, endpointId as string, ruleId as string, req.body,
  );
  res.json(rule);
}

export async function deleteEndpointRuleController(req: Request, res: Response) {
  const { projectId, endpointId, ruleId } = req.params;
  await deleteEndpointRule(getSessionUserId(res), projectId as string, endpointId as string, ruleId as string);
  res.status(204).end();
}
