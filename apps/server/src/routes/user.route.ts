import { UserController } from "@/controllers/user.controller";
import { Router } from "express";

const router = Router();

router.get("/", UserController.getAll);
router.post("/", UserController.create);
router.get("/:id", UserController.getById)
router.patch("/:id", UserController.update)
router.delete("/:id", UserController.remove)

export default router;