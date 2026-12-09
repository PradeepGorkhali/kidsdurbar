import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { upload } from '../middleware/upload.js';
import { listBanners, createBanner, updateBanner, deleteBanner } from '../controllers/catalogController.js';

const router = express.Router();

router.get('/', listBanners);
router.post('/', verifyFirebaseToken, requireAdmin, upload.single('image'), createBanner);
router.put('/:id', verifyFirebaseToken, requireAdmin, upload.single('image'), updateBanner);
router.delete('/:id', verifyFirebaseToken, requireAdmin, deleteBanner);

export default router;
