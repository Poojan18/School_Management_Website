import express from "express";
import prisma from "../lib/prisma.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";

const router = express.Router();

// ── Helpers ───────────────────────────────────────────────────────────────────
const todayStart = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const nowTime = () => new Date().toTimeString().slice(0, 5); // "HH:MM"

const calcMinutes = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const [inH, inM]   = checkIn.split(":").map(Number);
  const [outH, outM] = checkOut.split(":").map(Number);
  return Math.max(0, (outH * 60 + outM) - (inH * 60 + inM));
};

const FULL_DAY_MINUTES = 1; // 1 minute — for testing, change back to 480 later

// ── ADMIN: GET all attendance for a date ──────────────────────────────────────
router.get("/", authMiddleware, requireRole("ADMIN"), async (req, res) => {
  try {
    const date = req.query.date ? new Date(req.query.date) : todayStart();
    date.setHours(0, 0, 0, 0);
    const records = await prisma.attendance.findMany({
      where: { date },
      include: {
        teacher: { select: { id: true, name: true, email: true, subject: true } },
        regularization: true,
      },
      orderBy: { teacher: { name: "asc" } },
    });
    res.json(records);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── ADMIN: POST bulk mark attendance ─────────────────────────────────────────
router.post("/", authMiddleware, requireRole("ADMIN"), async (req, res) => {
  try {
    const { records } = req.body;
    const results = await Promise.all(
      records.map(r => {
        const date = new Date(r.date);
        date.setHours(0, 0, 0, 0);
        return prisma.attendance.upsert({
          where: { teacherId_date: { teacherId: r.teacherId, date } },
          create: { teacherId: r.teacherId, date, status: r.status, checkIn: r.checkIn || null, checkOut: r.checkOut || null },
          update: { status: r.status, checkIn: r.checkIn || null, checkOut: r.checkOut || null },
        });
      })
    );
    res.json(results);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── TEACHER: Clock In ─────────────────────────────────────────────────────────
router.post("/clock-in", authMiddleware, async (req, res) => {
  try {
    const { teacherId } = req.user;
    if (!teacherId) return res.status(403).json({ message: "Not a teacher account" });

    const date    = todayStart();
    const checkIn = nowTime();

    const record = await prisma.attendance.upsert({
      where: { teacherId_date: { teacherId, date } },
      create: { teacherId, date, status: "present", checkIn },
      update: { checkIn, status: "present" },
    });
    res.json(record);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── TEACHER: Clock Out — auto marks half_day if < 8 hours ────────────────────
router.post("/clock-out", authMiddleware, async (req, res) => {
  try {
    const { teacherId } = req.user;
    if (!teacherId) return res.status(403).json({ message: "Not a teacher account" });

    const date     = todayStart();
    const checkOut = nowTime();

    const existing = await prisma.attendance.findUnique({
      where: { teacherId_date: { teacherId, date } },
    });
    if (!existing) return res.status(400).json({ message: "Please clock in first" });
    if (!existing.checkIn) return res.status(400).json({ message: "No clock-in time found" });

    const minutes = calcMinutes(existing.checkIn, checkOut);
    const status  = minutes >= FULL_DAY_MINUTES ? "present" : "half_day";

    const record = await prisma.attendance.update({
      where: { teacherId_date: { teacherId, date } },
      data: { checkOut, status },
    });

    res.json({
      ...record,
      minutesWorked: minutes,
      markedAs: status,
      message: status === "half_day"
        ? `Only ${Math.floor(minutes/60)}h ${minutes%60}m worked. Marked as half day. You can request regularization.`
        : `Full day completed — ${Math.floor(minutes/60)}h ${minutes%60}m worked.`,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── TEACHER: Get today's record ───────────────────────────────────────────────
router.get("/my/today", authMiddleware, async (req, res) => {
  try {
    const { teacherId } = req.user;
    if (!teacherId) return res.status(403).json({ message: "Not a teacher account" });
    const date   = todayStart();
    const record = await prisma.attendance.findUnique({
      where: { teacherId_date: { teacherId, date } },
      include: { regularization: true },  // ← MUST have this
    });
    res.json(record || null);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── TEACHER: Get own monthly attendance ──────────────────────────────────────
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const { teacherId } = req.user;
    if (!teacherId) return res.status(403).json({ message: "Not a teacher account" });

    const { month, year } = req.query;
    const now = new Date();
    const y = Number(year) || now.getFullYear();
    const m = Number(month) || now.getMonth() + 1;

    const records = await prisma.attendance.findMany({
      where: {
        teacherId,
        date: { gte: new Date(y, m-1, 1), lte: new Date(y, m, 0, 23, 59, 59) },
      },
      include: { regularization: true },
      orderBy: { date: "desc" },
    });
    res.json(records);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── ADMIN: Monthly report ─────────────────────────────────────────────────────
router.get("/report", authMiddleware, requireRole("ADMIN"), async (req, res) => {
  try {
    const { month, year } = req.query;
    const now = new Date();
    const y = Number(year) || now.getFullYear();
    const m = Number(month) || now.getMonth() + 1;

    const from = new Date(y, m-1, 1);
    const to   = new Date(y, m, 0, 23, 59, 59);

    const [teachers, records] = await Promise.all([
      prisma.teacher.findMany({ orderBy: { name: "asc" } }),
      prisma.attendance.findMany({
        where: { date: { gte: from, lte: to } },
        include: {
          teacher: { select: { name: true, email: true, subject: true } },
          regularization: true,
        },
        orderBy: [{ teacher: { name: "asc" } }, { date: "asc" }],
      }),
    ]);

    const summary = teachers.map(t => {
      const tr = records.filter(r => r.teacherId === t.id);
      return {
        teacher:  { id: t.id, name: t.name, email: t.email, subject: t.subject },
        present:  tr.filter(r => r.status === "present").length,
        absent:   tr.filter(r => r.status === "absent").length,
        half_day: tr.filter(r => r.status === "half_day").length,
        on_leave: tr.filter(r => r.status === "on_leave").length,
        total:    tr.length,
        records:  tr,
      };
    });

    res.json({ month: m, year: y, summary, allRecords: records });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;