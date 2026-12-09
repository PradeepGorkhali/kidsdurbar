import express from 'express';
import { initiateEsewaPayment, initiateKhaltiPayment, verifyGatewayPayment } from '../controllers/adminController.js';

const router = express.Router();

router.post('/esewa/initiate', initiateEsewaPayment);
router.post('/khalti/initiate', initiateKhaltiPayment);
router.post('/verify', verifyGatewayPayment);

export default router;
