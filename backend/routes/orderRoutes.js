import express from 'express';
import { verifyFirebaseToken, optionalFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  placeOrder,
  getMyOrders,
  trackOrderByNumber,
  downloadInvoice,
  listAllOrders,
  updateOrderStatus,
  updateAdminOrder,
  deleteAdminOrder,
} from '../controllers/orderController.js';

const router = express.Router();

router.post('/track', validateRequest(['orderNumber', 'email']), trackOrderByNumber);
router.post('/', optionalFirebaseToken, validateRequest(['customerName', 'customerEmail', 'customerPhone', 'shippingAddress', 'items']), placeOrder);
router.get('/mine', verifyFirebaseToken, getMyOrders);
router.get('/:id/invoice', verifyFirebaseToken, downloadInvoice);

router.get('/', verifyFirebaseToken, requireAdmin, listAllOrders);
router.patch('/:id/status', verifyFirebaseToken, requireAdmin, updateOrderStatus);
router.put('/:id', verifyFirebaseToken, requireAdmin, updateAdminOrder);
router.delete('/:id', verifyFirebaseToken, requireAdmin, deleteAdminOrder);

export default router;
