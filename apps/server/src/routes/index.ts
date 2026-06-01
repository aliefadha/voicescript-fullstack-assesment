import { Router } from "express";
import jobRouter from "./job.route";
import userRouter from "./user.route";
import authRoute from "./auth.route";
import submissionRouter from "./submission.route";
import paymentRouter from "./payment.route";
import {logger} from "@/middlewares/logger";

const router = Router();

router.get("/health",  (_req, res) => {
    logger.info("Health check hit");
    res.status(200).send("OK")});
router.use("/auth", authRoute)
router.use("/jobs", jobRouter);
router.use("/users", userRouter)
router.use("/submissions", submissionRouter)
router.use("/payments", paymentRouter)

export default router;