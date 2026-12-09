import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { getWishlist, toggleWishlistProduct } from '../controllers/commerceController.js';

const router = express.Router();

router.get('/', verifyFirebaseToken, getWishlist);
router.post('/toggle', verifyFirebaseToken, toggleWishlistProduct);

export default router;
