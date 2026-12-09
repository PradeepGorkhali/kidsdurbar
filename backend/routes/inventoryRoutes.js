import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { listInventory, updateVariantStock } from '../controllers/commerceController.js';

const router = express.Router();

router.get('/', verifyFirebaseToken, requireAdmin, listInventory);
router.patch('/:variantId', verifyFirebaseToken, requireAdmin, updateVariantStock);

export default router;
