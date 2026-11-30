import type { Request, Response } from 'express';
import { getSessionUserId } from '../middleware/requireSession.js';
import { removeEndpointAccess, saveEndpointAccess } from '../services/endpointAccess.js';

export async function saveEndpointAccessController(req: Request, res: Response) {
  const { projectId, endpointId } = req.params;
  const access = await saveEndpointAccess(getSessionUserId(res), projectId as string, endpointId as string, req.body);
  res.json(access);
}

export async function deleteEndpointAccessController(req: Request, res: Response) {
  const { projectId, endpointId } = req.params;
  await removeEndpointAccess(getSessionUserId(res), projectId as string, endpointId as string);
  res.status(204).end();
}
