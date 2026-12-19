import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { updateProfile, addAddress, deleteAddress, listCustomers, createUserByAdmin, updateUserRole, updateAdminUser, deleteAdminUser, toggleBlockUser } from '../controllers/userController.js';

const router = express.Router();

router.put('/profile', verifyFirebaseToken, updateProfile);
router.post('/addresses', verifyFirebaseToken, validateRequest(['line1', 'city', 'state', 'postalCode']), addAddress);
router.delete('/addresses/:addressId', verifyFirebaseToken, deleteAddress);

router.get('/', verifyFirebaseToken, requireAdmin, listCustomers);
router.post('/admin', verifyFirebaseToken, requireAdmin, createUserByAdmin);
router.patch('/:id/admin', verifyFirebaseToken, requireAdmin, updateAdminUser);
router.delete('/:id', verifyFirebaseToken, requireAdmin, deleteAdminUser);
router.patch('/:id/role', verifyFirebaseToken, requireAdmin, updateUserRole);
router.patch('/:id/block', verifyFirebaseToken, requireAdmin, toggleBlockUser);

export default router;
