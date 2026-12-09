import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { upload } from '../middleware/upload.js';
import {
  listProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImages,
  deleteProductImage,
} from '../controllers/productController.js';

const router = express.Router();

router.get('/', listProducts);
router.get('/:slug', getProductBySlug);

router.post('/', verifyFirebaseToken, requireAdmin, validateRequest(['name', 'basePrice', 'category']), createProduct);
router.put('/:id', verifyFirebaseToken, requireAdmin, updateProduct);
router.delete('/:id', verifyFirebaseToken, requireAdmin, deleteProduct);
router.post('/:id/images', verifyFirebaseToken, requireAdmin, upload.array('images', 6), uploadProductImages);
router.delete('/:id/images/:imageId', verifyFirebaseToken, requireAdmin, deleteProductImage);

export default router;
