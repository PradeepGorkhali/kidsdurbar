import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { getCart, syncCart } from '../controllers/commerceController.js';

const router = express.Router();

router.get('/', verifyFirebaseToken, getCart);
router.put('/', verifyFirebaseToken, syncCart);

export default router;
