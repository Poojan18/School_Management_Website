import express from "express";
import prisma from "../lib/prisma.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

// GET all leaves (admin)
router.get("/", authMiddleware, async (req, res) => {
  const leaves = await prisma.leaveRequest.findMany({
    include: { teacher: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(leaves);
});

// PATCH approve/reject
router.patch("/:id/status", authMiddleware, async (req, res) => {
  const { status, rejectionReason } = req.body;
  const leave = await prisma.leaveRequest.update({
    where: { id: Number(req.params.id) },
    data: { status, ...(rejectionReason && { rejectionReason }) },
  });
  res.json(leave);
});

export default router;
