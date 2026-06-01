import { Router } from "express";
import { JobController } from "@/controllers/job.controller";
import { auth } from "@/middlewares/auth";
import { upload } from "@/middlewares/upload";

const router = Router();

router.get("/", auth, JobController.getAll);
router.post("/", JobController.create);
router.get("/:id", JobController.getById)
router.patch("/:id", JobController.update)
router.delete("/:id", JobController.remove)
router.post("/:id/audio", upload.single("audio"), JobController.uploadAudio)

export default router;