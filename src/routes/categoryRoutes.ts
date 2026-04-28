import { Router } from 'express';
import * as categoryController from '../controllers/categoryController';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.get('/', asyncHandler(categoryController.list));
router.get('/:id', asyncHandler(categoryController.detail));
router.post('/', asyncHandler(categoryController.create));
router.put('/:id', asyncHandler(categoryController.update));
router.delete('/:id', asyncHandler(categoryController.remove));

export default router;
