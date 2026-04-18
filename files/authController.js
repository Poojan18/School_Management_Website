import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';

const signToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, role: user.role, teacherId: user.teacherId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required' });

    const user = await prisma.user.findUnique({
      where: { email },
      include: { teacher: { select: { fullName: true, photoUrl: true } } },
    });

    if (!user || !user.isActive)
      return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid)
      return res.status(401).json({ error: 'Invalid credentials' });

    const token = signToken(user);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        teacherId: user.teacherId,
        name: user.teacher?.fullName || 'Admin',
        photo: user.teacher?.photoUrl || null,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/register  (admin only — creates new user accounts)
export const register = async (req, res, next) => {
  try {
    const { email, password, role = 'teacher', teacherId } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required' });

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { email, passwordHash, role, teacherId: teacherId || null },
    });

    res.status(201).json({ id: user.id, email: user.email, role: user.role });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
export const me = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { teacher: { select: { fullName: true, photoUrl: true, subject: true } } },
    });

    res.json({
      id: user.id,
      email: user.email,
      role: user.role,
      teacherId: user.teacherId,
      name: user.teacher?.fullName || 'Admin',
      photo: user.teacher?.photoUrl || null,
      subject: user.teacher?.subject || null,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/change-password
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid)
      return res.status(400).json({ error: 'Current password is incorrect' });

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash } });

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
};
