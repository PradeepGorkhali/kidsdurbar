import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { upload } from '../middleware/upload.js';
import { listCategories, createCategory, updateCategory, deleteCategory } from '../controllers/catalogController.js';

const router = express.Router();

router.get('/', listCategories);
router.post('/', verifyFirebaseToken, requireAdmin, upload.single('image'), createCategory);
router.put('/:id', verifyFirebaseToken, requireAdmin, upload.single('image'), updateCategory);
router.delete('/:id', verifyFirebaseToken, requireAdmin, deleteCategory);

export default router;
