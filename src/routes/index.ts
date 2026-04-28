import { Router } from 'express';
import categoryRoutes from './categoryRoutes';
import dishRoutes from './dishRoutes';
import tableRoutes from './tableRoutes';
import orderRoutes from './orderRoutes';

const router = Router();

router.use('/categories', categoryRoutes);
router.use('/dishes', dishRoutes);
router.use('/tables', tableRoutes);
router.use('/orders', orderRoutes);

export default router;
