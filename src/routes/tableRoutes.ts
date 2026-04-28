import { Router } from 'express';
import * as tableController from '../controllers/tableController';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.get('/', asyncHandler(tableController.list));
router.get('/:id', asyncHandler(tableController.detail));
router.post('/', asyncHandler(tableController.create));
router.put('/:id', asyncHandler(tableController.update));
router.delete('/:id', asyncHandler(tableController.remove));

export default router;
