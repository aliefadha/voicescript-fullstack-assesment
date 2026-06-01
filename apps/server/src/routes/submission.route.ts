import { Router } from "express";
import { SubmissionController } from "@/controllers/submission.controller";
import { documentUpload } from "@/middlewares/document-upload";
import { auth } from "@/middlewares/auth";

const router = Router();

router.get("/", auth, SubmissionController.getAll);
router.get("/job/:jobId", SubmissionController.getByJob);
router.post("/", SubmissionController.create);
router.post("/:id/document", auth, documentUpload.single("document"), SubmissionController.uploadDocument);
router.patch("/:id", auth, SubmissionController.update);
router.delete("/:id", auth, SubmissionController.remove);

export default router;
