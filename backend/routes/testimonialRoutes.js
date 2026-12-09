import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { listTestimonials, createTestimonial, updateTestimonial, deleteTestimonial } from '../controllers/catalogController.js';

const router = express.Router();

router.get('/', listTestimonials);
router.post('/', verifyFirebaseToken, requireAdmin, validateRequest(['name', 'quote']), createTestimonial);
router.put('/:id', verifyFirebaseToken, requireAdmin, validateRequest(['name', 'quote']), updateTestimonial);
router.delete('/:id', verifyFirebaseToken, requireAdmin, deleteTestimonial);

export default router;
