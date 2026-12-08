import type { Request, Response } from 'express';
import { getSessionUserId } from '../middleware/requireSession.js';
import { getCheckHistory } from '../services/checkResults.js';

export async function getCheckHistoryController(req: Request, res: Response) {
  const { projectId, endpointId } = req.params;
  const history = await getCheckHistory(getSessionUserId(res), projectId as string, endpointId as string);
  res.json(history);
}
