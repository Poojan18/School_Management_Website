import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";

const router = Router();

// Hardcoded departments until DB model is added
const DEPARTMENTS = [
  { id: "1", name: "Science" },
  { id: "2", name: "Mathematics" },
  { id: "3", name: "English" },
  { id: "4", name: "Social Studies" },
  { id: "5", name: "Commerce" },
  { id: "6", name: "Physical Education" },
  { id: "7", name: "Arts" },
  { id: "8", name: "Administration" },
];

router.get("/", authMiddleware, async (_req, res) => {
  res.json(DEPARTMENTS);
});

export default router;
