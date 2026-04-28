import { Router } from 'express';
import * as dishController from '../controllers/dishController';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.get('/', asyncHandler(dishController.list));
router.get('/:id', asyncHandler(dishController.detail));
router.post('/', asyncHandler(dishController.create));
router.put('/:id', asyncHandler(dishController.update));
router.patch('/:id/status', asyncHandler(dishController.toggleStatus));
router.delete('/:id', asyncHandler(dishController.remove));

export default router;
