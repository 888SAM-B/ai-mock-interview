import { Router } from 'express';
import {
  createCustomCategory,
  deleteCustomCategory,
  listCategories,
  updateCustomCategory,
} from '../controllers/categoryController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', listCategories);
router.post('/', createCustomCategory);
router.put('/:id', updateCustomCategory);
router.delete('/:id', deleteCustomCategory);

export default router;
