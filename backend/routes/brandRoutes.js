import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { listBrands, createBrand, deleteBrand } from '../controllers/catalogController.js';

const router = express.Router();

router.get('/', listBrands);
router.post('/', verifyFirebaseToken, requireAdmin, createBrand);
router.delete('/:id', verifyFirebaseToken, requireAdmin, deleteBrand);

export default router;
