import prisma from '../lib/prisma.js';

// GET /api/teachers
export const getAllTeachers = async (req, res, next) => {
  try {
    const { status, departmentId, search } = req.query;

    const teachers = await prisma.teacher.findMany({
      where: {
        ...(status && { status }),
        ...(departmentId && { departmentId }),
        ...(search && {
          OR: [
            { fullName: { contains: search } },
            { email: { contains: search } },
            { employeeId: { contains: search } },
          ],
        }),
      },
      include: { department: { select: { id: true, name: true } } },
      orderBy: { fullName: 'asc' },
    });

    res.json(teachers);
  } catch (err) {
    next(err);
  }
};

// GET /api/teachers/:id
export const getTeacher = async (req, res, next) => {
  try {
    const teacher = await prisma.teacher.findUniqueOrThrow({
      where: { id: req.params.id },
      include: {
        department: true,
        attendance: { orderBy: { date: 'desc' }, take: 30 },
        leaveRequests: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    res.json(teacher);
  } catch (err) {
    next(err);
  }
};

// POST /api/teachers
export const createTeacher = async (req, res, next) => {
  try {
    const {
      fullName, email, phone, subject,
      departmentId, joiningDate, dateOfBirth,
      address, employeeId, photoUrl,
    } = req.body;

    const teacher = await prisma.teacher.create({
      data: {
        fullName, email, phone, subject,
        departmentId: departmentId || null,
        joiningDate: joiningDate ? new Date(joiningDate) : null,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        address, employeeId, photoUrl,
      },
      include: { department: true },
    });

    // Log activity
    await prisma.activityLog.create({
      data: {
        actorId: req.user.id,
        action: 'TEACHER_CREATED',
        targetTable: 'teachers',
        targetId: teacher.id,
        metadata: { name: teacher.fullName },
      },
    });

    res.status(201).json(teacher);
  } catch (err) {
    next(err);
  }
};

// PUT /api/teachers/:id
export const updateTeacher = async (req, res, next) => {
  try {
    const {
      fullName, phone, subject, departmentId,
      joiningDate, dateOfBirth, address, photoUrl, status,
    } = req.body;

    const teacher = await prisma.teacher.update({
      where: { id: req.params.id },
      data: {
        fullName, phone, subject,
        departmentId: departmentId || null,
        joiningDate: joiningDate ? new Date(joiningDate) : undefined,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        address, photoUrl, status,
      },
      include: { department: true },
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user.id,
        action: 'TEACHER_UPDATED',
        targetTable: 'teachers',
        targetId: teacher.id,
        metadata: { name: teacher.fullName },
      },
    });

    res.json(teacher);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/teachers/:id
export const deleteTeacher = async (req, res, next) => {
  try {
    await prisma.teacher.delete({ where: { id: req.params.id } });

    await prisma.activityLog.create({
      data: {
        actorId: req.user.id,
        action: 'TEACHER_DELETED',
        targetTable: 'teachers',
        targetId: req.params.id,
      },
    });

    res.json({ message: 'Teacher deleted successfully' });
  } catch (err) {
    next(err);
  }
};
