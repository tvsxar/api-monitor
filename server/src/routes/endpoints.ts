import { Router } from 'express';
import { getCheckHistoryController } from '../controllers/checkResults.js';
import { deleteEndpointAccessController, saveEndpointAccessController } from '../controllers/endpointAccess.js';
import {
  deleteEndpointRuleController,
  listEndpointRulesController,
  saveEndpointRuleController,
  suggestEndpointRulesController,
  updateEndpointRuleController,
} from '../controllers/endpointRules.js';
import {
  createEndpointController,
  deleteEndpointController,
  listEndpointsController,
  runEndpointController,
  updateEndpointController,
} from '../controllers/endpoints.js';
import { validateBody } from '../middleware/validateBody.js';
import { validateEndpointParams, validateEndpointRuleParams } from '../middleware/validateEndpoint.js';
import { validateProjectParams } from '../middleware/validateProject.js';
import { endpointAccessInput } from '../validation/endpointAccess.js';
import { endpointInput } from '../validation/endpoints.js';
import { ruleInput, rulePatchInput } from '../validation/rule.js';

export const endpointsRouter = Router({ mergeParams: true });

endpointsRouter.get('/', validateProjectParams, listEndpointsController);
endpointsRouter.post('/', validateProjectParams, validateBody(endpointInput), createEndpointController);
endpointsRouter.put('/:endpointId', validateEndpointParams, validateBody(endpointInput), updateEndpointController);
endpointsRouter.delete('/:endpointId', validateEndpointParams, deleteEndpointController);
endpointsRouter.post('/:endpointId/run', validateEndpointParams, runEndpointController);
endpointsRouter.post('/:endpointId/rules/suggestions', validateEndpointParams, suggestEndpointRulesController);
endpointsRouter.get('/:endpointId/rules', validateEndpointParams, listEndpointRulesController);
endpointsRouter.post('/:endpointId/rules', validateEndpointParams, validateBody(ruleInput), saveEndpointRuleController);
endpointsRouter.patch(
  '/:endpointId/rules/:ruleId',
  validateEndpointRuleParams,
  validateBody(rulePatchInput),
  updateEndpointRuleController,
);
endpointsRouter.delete('/:endpointId/rules/:ruleId', validateEndpointRuleParams, deleteEndpointRuleController);
endpointsRouter.get('/:endpointId/checks', validateEndpointParams, getCheckHistoryController);
endpointsRouter.put('/:endpointId/access', validateEndpointParams, validateBody(endpointAccessInput), saveEndpointAccessController);
endpointsRouter.delete('/:endpointId/access', validateEndpointParams, deleteEndpointAccessController);
