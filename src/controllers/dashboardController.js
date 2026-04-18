import prisma from "../lib/prisma.js";

export const getStats = async (req, res) => {
  const totalTeachers = await prisma.teacher.count();
  const totalUsers = await prisma.user.count();

  res.json({
    totalTeachers,
    totalUsers,
  });
};
