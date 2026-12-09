import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { upload } from '../middleware/upload.js';
import {
  getPublicSettings,
  getAdminPaymentGateways,
  updatePaymentGateways,
  updateStoreSettings,
  subscribeNewsletter,
  submitContactMessage,
  createHeroTag,
  updateHeroTag,
  deleteHeroTag,
  createCourierPartner,
  updateCourierPartner,
  deleteCourierPartner,
  createSupportContact,
  updateSupportContact,
  deleteSupportContact,
} from '../controllers/adminController.js';

const router = express.Router();

router.get('/', getPublicSettings);
router.get('/payment-gateways', verifyFirebaseToken, requireAdmin, getAdminPaymentGateways);
router.put('/payment-gateways', verifyFirebaseToken, requireAdmin, updatePaymentGateways);
router.put('/', verifyFirebaseToken, requireAdmin, updateStoreSettings);
router.post('/newsletter', subscribeNewsletter);
router.post('/contact', submitContactMessage);

router.post('/hero-tags', verifyFirebaseToken, requireAdmin, createHeroTag);
router.put('/hero-tags/:id', verifyFirebaseToken, requireAdmin, updateHeroTag);
router.delete('/hero-tags/:id', verifyFirebaseToken, requireAdmin, deleteHeroTag);

router.post('/couriers', verifyFirebaseToken, requireAdmin, upload.single('logo'), createCourierPartner);
router.put('/couriers/:id', verifyFirebaseToken, requireAdmin, upload.single('logo'), updateCourierPartner);
router.delete('/couriers/:id', verifyFirebaseToken, requireAdmin, deleteCourierPartner);

router.post('/support-contacts', verifyFirebaseToken, requireAdmin, createSupportContact);
router.put('/support-contacts/:id', verifyFirebaseToken, requireAdmin, updateSupportContact);
router.delete('/support-contacts/:id', verifyFirebaseToken, requireAdmin, deleteSupportContact);

export default router;
