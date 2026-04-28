import { Router } from 'express';
import * as orderController from '../controllers/orderController';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.get('/', asyncHandler(orderController.list));
router.get('/:id', asyncHandler(orderController.detail));
router.post('/', asyncHandler(orderController.create));
router.post('/:id/pay', asyncHandler(orderController.pay));
router.post('/:id/cancel', asyncHandler(orderController.cancel));

export default router;
