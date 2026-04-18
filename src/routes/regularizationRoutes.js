import express from "express";
import prisma from "../lib/prisma.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";

const router = express.Router();

// ── TEACHER: Submit regularization request ────────────────────────────────────
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { teacherId } = req.user;
    if (!teacherId) return res.status(403).json({ message: "Not a teacher account" });

    const { attendanceId, reason } = req.body;
    if (!attendanceId || !reason?.trim()) {
      return res.status(400).json({ message: "Attendance ID and reason are required" });
    }

    // Verify the attendance record belongs to this teacher
    const attendance = await prisma.attendance.findUnique({
      where: { id: Number(attendanceId) },
      include: { regularization: true },
    });
    if (!attendance) return res.status(404).json({ message: "Attendance record not found" });
    if (attendance.teacherId !== teacherId) return res.status(403).json({ message: "Not your attendance record" });
    if (attendance.regularization) return res.status(409).json({ message: "Regularization already submitted for this day" });
    if (attendance.status === "present") return res.status(400).json({ message: "No regularization needed — already marked present" });

    const request = await prisma.regularizationRequest.create({
      data: {
        teacherId,
        attendanceId: Number(attendanceId),
        reason: reason.trim(),
      },
      include: {
        teacher:    { select: { name: true, email: true } },
        attendance: true,
      },
    });

    res.status(201).json(request);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── TEACHER: Get own regularization requests ──────────────────────────────────
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const { teacherId } = req.user;
    if (!teacherId) return res.status(403).json({ message: "Not a teacher account" });

    const requests = await prisma.regularizationRequest.findMany({
      where: { teacherId },
      include: { attendance: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(requests);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── ADMIN: Get all regularization requests ────────────────────────────────────
router.get("/", authMiddleware, requireRole("ADMIN"), async (req, res) => {
  try {
    const { status } = req.query;
    const requests = await prisma.regularizationRequest.findMany({
      where: status ? { status } : {},
      include: {
        teacher:    { select: { id: true, name: true, email: true, subject: true } },
        attendance: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(requests);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── ADMIN: Approve / Reject ───────────────────────────────────────────────────
router.patch("/:id/status", authMiddleware, requireRole("ADMIN"), async (req, res) => {
  try {
    const { status, adminRemark } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be approved or rejected" });
    }

    const reqRecord = await prisma.regularizationRequest.findUnique({
      where: { id: Number(req.params.id) },
      include: { attendance: true },
    });
    if (!reqRecord) return res.status(404).json({ message: "Request not found" });

    // Update the request
    const updated = await prisma.regularizationRequest.update({
      where: { id: Number(req.params.id) },
      data: { status, adminRemark: adminRemark || null },
      include: {
        teacher:    { select: { name: true, email: true } },
        attendance: true,
      },
    });

    // If approved → mark attendance as present
    if (status === "approved") {
      await prisma.attendance.update({
        where: { id: reqRecord.attendanceId },
        data: { status: "present" },
      });
    }

    res.json(updated);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;