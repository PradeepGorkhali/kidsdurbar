import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { getAnalyticsReport, downloadAnalyticsReport } from '../controllers/adminController.js';

const router = express.Router();

router.get('/export', verifyFirebaseToken, requireAdmin, downloadAnalyticsReport);
router.get('/', verifyFirebaseToken, requireAdmin, getAnalyticsReport);

export default router;
