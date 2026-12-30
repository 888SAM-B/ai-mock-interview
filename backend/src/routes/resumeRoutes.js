import { Router } from 'express';
import {
  analyzeResume,
  deleteResume,
  downloadResumeFile,
  getResumeById,
  listResumes,
} from '../controllers/resumeController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { uploadResumePdf } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/analyze', uploadResumePdf, analyzeResume);
router.get('/', listResumes);
router.get('/:id', getResumeById);
router.get('/:id/file', downloadResumeFile);
router.delete('/:id', deleteResume);

export default router;
