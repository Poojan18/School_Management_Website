import express from "express";
import {
  createTeacher,
  getTeachers,
  updateTeacher,
  deleteTeacher,
} from "../controllers/teacherController.js";

import { authMiddleware, requireRole } from "../middleware/auth.js";

const router = express.Router();

// ADMIN only
router.post("/", authMiddleware, requireRole("ADMIN"), createTeacher);
router.put("/:id", authMiddleware, requireRole("ADMIN"), updateTeacher);
router.delete("/:id", authMiddleware, requireRole("ADMIN"), deleteTeacher);

// Authenticated users
router.get("/", authMiddleware, getTeachers);

export default router;
