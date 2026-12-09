import express from 'express';
import { optionalFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { listProductReviews, createReview } from '../controllers/catalogController.js';

const router = express.Router();

router.get('/', listProductReviews);
router.post('/', optionalFirebaseToken, validateRequest(['productId', 'rating', 'comment']), createReview);

export default router;
