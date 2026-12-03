import { Router } from 'express';
import { authenticate, requireRoles } from '../../../../middlewares/auth.middleware.js';
import { getChainAnalyticsOverviewController } from '../controllers/analytics.get.controller.js';

export function createAdminAnalyticsRouter(): Router {
  const router = Router();

  router.get(
    '/overview',
    authenticate,
    requireRoles('admin_he_thong'),
    getChainAnalyticsOverviewController
  );

  return router;
}
