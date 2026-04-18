import prisma from '../lib/prisma.js';

// GET /api/dashboard/stats
export const getStats = async (_req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalTeachers,
      activeTeachers,
      todayAttendance,
      pendingLeaves,
      recentActivity,
      monthAttendance,
    ] = await Promise.all([
      prisma.teacher.count(),
      prisma.teacher.count({ where: { status: 'active' } }),

      // Today's attendance breakdown
      prisma.attendance.groupBy({
        by: ['status'],
        where: { date: today },
        _count: { status: true },
      }),

      // Pending leave requests
      prisma.leaveRequest.count({ where: { status: 'pending' } }),

      // Recent 10 activity logs
      prisma.activityLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { email: true } } },
      }),

      // This month's attendance trend (last 30 days)
      prisma.attendance.groupBy({
        by: ['date', 'status'],
        where: {
          date: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
        },
        _count: { status: true },
        orderBy: { date: 'asc' },
      }),
    ]);

    // Reshape today's attendance
    const attendanceSummary = { present: 0, absent: 0, half_day: 0, on_leave: 0 };
    todayAttendance.forEach(({ status, _count }) => {
      attendanceSummary[status] = _count.status;
    });

    res.json({
      totalTeachers,
      activeTeachers,
      pendingLeaves,
      todayAttendance: attendanceSummary,
      recentActivity,
      monthAttendance,
    });
  } catch (err) {
    next(err);
  }
};
