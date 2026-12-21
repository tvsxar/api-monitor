import { Router } from 'express';
import { getCheckHistoryController } from '../controllers/checkResults.js';
import { deleteEndpointAccessController, saveEndpointAccessController } from '../controllers/endpointAccess.js';
import {
  createEndpointController,
  deleteEndpointController,
  listEndpointsController,
  runEndpointController,
  saveEndpointRuleController,
  suggestEndpointRulesController,
  updateEndpointController,
} from '../controllers/endpoints.js';
import { validateBody } from '../middleware/validateBody.js';
import { validateEndpointParams } from '../middleware/validateEndpoint.js';
import { validateProjectParams } from '../middleware/validateProject.js';
import { endpointAccessInput } from '../validation/endpointAccess.js';
import { endpointInput } from '../validation/endpoints.js';
import { ruleInput } from '../validation/rule.js';

export const endpointsRouter = Router({ mergeParams: true });

endpointsRouter.get('/', validateProjectParams, listEndpointsController);
endpointsRouter.post('/', validateProjectParams, validateBody(endpointInput), createEndpointController);
endpointsRouter.put('/:endpointId', validateEndpointParams, validateBody(endpointInput), updateEndpointController);
endpointsRouter.delete('/:endpointId', validateEndpointParams, deleteEndpointController);
endpointsRouter.post('/:endpointId/run', validateEndpointParams, runEndpointController);
endpointsRouter.post('/:endpointId/rules/suggestions', validateEndpointParams, suggestEndpointRulesController);
endpointsRouter.post('/:endpointId/rules', validateEndpointParams, validateBody(ruleInput), saveEndpointRuleController);
endpointsRouter.get('/:endpointId/checks', validateEndpointParams, getCheckHistoryController);
endpointsRouter.put('/:endpointId/access', validateEndpointParams, validateBody(endpointAccessInput), saveEndpointAccessController);
endpointsRouter.delete('/:endpointId/access', validateEndpointParams, deleteEndpointAccessController);
