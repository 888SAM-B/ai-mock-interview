import { Router } from 'express';
import {
  completeAndEvaluateInterview,
  deleteInterview,
  generateInterview,
  getInterviewById,
  getInterviewResults,
  listInterviews,
  saveAnswer,
  updateProgress,
} from '../controllers/interviewController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', listInterviews);
router.post('/generate', generateInterview);
router.get('/:id', getInterviewById);
router.patch('/:id/answers/:questionId', saveAnswer);
router.patch('/:id/progress', updateProgress);
router.post('/:id/complete', completeAndEvaluateInterview);
router.get('/:id/results', getInterviewResults);
router.delete('/:id', deleteInterview);

export default router;
