import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { syncAuthProfile, getCurrentUser } from '../controllers/authController.js';

const router = express.Router();

router.post('/sync', verifyFirebaseToken, syncAuthProfile);
router.get('/me', verifyFirebaseToken, getCurrentUser);

export default router;
