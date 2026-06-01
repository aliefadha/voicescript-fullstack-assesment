import { Router } from "express";
import { PaymentController } from "@/controllers/payment.controller";
import { auth } from "@/middlewares/auth";

const router = Router();

router.get("/", auth, PaymentController.getAll);

export default router;
