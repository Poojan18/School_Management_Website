import express from "express";
import bcrypt from "bcrypt";
import { login, registerTeacher } from "../controllers/authController.js";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import prisma from "../lib/prisma.js";

const router = express.Router();

// Login
router.post("/login", login);

// Admin creates teacher accounts
router.post("/register-teacher", authMiddleware, requireRole("ADMIN"), registerTeacher);

// Change password (any logged-in user)
router.put("/change-password", authMiddleware, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: "Current password is incorrect" });

    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id: req.user.id }, data: { password: hashed } });

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

export default router;