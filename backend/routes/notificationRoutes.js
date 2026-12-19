import express from 'express';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { listMyNotifications, markNotificationRead } from '../controllers/notificationController.js';

const router = express.Router();

router.get('/', verifyFirebaseToken, listMyNotifications);
router.patch('/:id/read', verifyFirebaseToken, markNotificationRead);

export default router;
