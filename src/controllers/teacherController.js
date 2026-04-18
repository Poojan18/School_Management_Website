import prisma from "../lib/prisma.js";

// CREATE
export const createTeacher = async (req, res) => {
  const { name, email, subject } = req.body;

  const teacher = await prisma.teacher.create({
    data: { name, email, subject },
  });

  res.json(teacher);
};

// READ ALL
export const getTeachers = async (req, res) => {
  const teachers = await prisma.teacher.findMany();
  res.json(teachers);
};

// UPDATE
export const updateTeacher = async (req, res) => {
  const { id } = req.params;
  const { name, email, subject } = req.body;

  const teacher = await prisma.teacher.update({
    where: { id: Number(id) },
    data: { name, email, subject },
  });

  res.json(teacher);
};

// DELETE
export const deleteTeacher = async (req, res) => {
  const { id } = req.params;

  await prisma.teacher.delete({
    where: { id: Number(id) },
  });

  res.json({ message: "Teacher deleted" });
};
