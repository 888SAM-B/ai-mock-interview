import { Router } from 'express';
import { getMe, getPublicConfig, googleAuth, login, register } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/config', getPublicConfig);
router.post('/register', register);
router.post('/login', login);
router.post('/google', googleAuth);
router.get('/me', requireAuth, getMe);

export default router;
