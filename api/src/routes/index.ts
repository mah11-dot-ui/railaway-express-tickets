import { Router } from "express";
import { trainRouter } from "../modules/train/train.routes.ts";
import { availabilityRouter } from "../modules/availability/availability.route.ts";
import { paymentRouter } from "../modules/payment/payment.routes.ts";
import { adminUserRouter } from "../modules/identity/user.routes.ts";

const router = Router();

router.use('/trains', trainRouter);
router.use('/payments', paymentRouter);
router.use('/availability', availabilityRouter);
router.use('/admin/users', adminUserRouter);

export default router;