import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { validateCoupon, listCoupons, createCoupon, updateCoupon, deleteCoupon, toggleCoupon } from '../controllers/commerceController.js';

const router = express.Router();

router.post('/validate', validateCoupon);
router.get('/', verifyFirebaseToken, requireAdmin, listCoupons);
router.post('/', verifyFirebaseToken, requireAdmin, createCoupon);
router.put('/:id', verifyFirebaseToken, requireAdmin, updateCoupon);
router.patch('/:id/toggle', verifyFirebaseToken, requireAdmin, toggleCoupon);
router.delete('/:id', verifyFirebaseToken, requireAdmin, deleteCoupon);

export default router;
