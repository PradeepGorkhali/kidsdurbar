import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import {
  listShippingOptions,
  listAllShippingRates,
  createShippingZone,
  createShippingRate,
  updateShippingRate,
  toggleShippingRate,
  deleteShippingRate,
} from '../controllers/commerceController.js';

const router = express.Router();

router.get('/', listShippingOptions);
router.get('/all', verifyFirebaseToken, requireAdmin, listAllShippingRates);
router.post('/zones', verifyFirebaseToken, requireAdmin, createShippingZone);
router.post('/rates', verifyFirebaseToken, requireAdmin, createShippingRate);
router.put('/rates/:id', verifyFirebaseToken, requireAdmin, updateShippingRate);
router.patch('/rates/:id', verifyFirebaseToken, requireAdmin, toggleShippingRate);
router.delete('/rates/:id', verifyFirebaseToken, requireAdmin, deleteShippingRate);

export default router;
