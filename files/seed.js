// prisma/seed.js  — run with: npm run db:seed
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── Departments ─────────────────────────────────────────────────
  const departments = await Promise.all([
    'Science', 'Mathematics', 'English',
    'Social Studies', 'Commerce', 'Physical Education', 'Arts', 'Administration'
  ].map(name =>
    prisma.department.upsert({ where: { name }, update: {}, create: { name } })
  ));

  const deptMap = Object.fromEntries(departments.map(d => [d.name, d.id]));
  console.log('✅ Departments created');

  // ── Admin User ───────────────────────────────────────────────────
  const adminHash = await bcrypt.hash('Admin@123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@gandhividhyalaya.in' },
    update: {},
    create: {
      email: 'admin@gandhividhyalaya.in',
      passwordHash: adminHash,
      role: 'admin',
    },
  });
  console.log('✅ Admin user: admin@gandhividhyalaya.in / Admin@123');

  // ── Sample Teachers ──────────────────────────────────────────────
  const teacherData = [
    { fullName: 'Priya Sharma',    email: 'priya@gandhividhyalaya.in',    subject: 'Physics',    dept: 'Science',      employeeId: 'GV-2022-001' },
    { fullName: 'Rajesh Patel',    email: 'rajesh@gandhividhyalaya.in',   subject: 'Mathematics',dept: 'Mathematics',  employeeId: 'GV-2022-002' },
    { fullName: 'Meena Desai',     email: 'meena@gandhividhyalaya.in',    subject: 'English',    dept: 'English',      employeeId: 'GV-2023-001' },
    { fullName: 'Arvind Mehta',    email: 'arvind@gandhividhyalaya.in',   subject: 'History',    dept: 'Social Studies',employeeId: 'GV-2023-002' },
    { fullName: 'Sunita Joshi',    email: 'sunita@gandhividhyalaya.in',   subject: 'Chemistry',  dept: 'Science',      employeeId: 'GV-2024-001' },
  ];

  for (const t of teacherData) {
    const teacher = await prisma.teacher.upsert({
      where: { email: t.email },
      update: {},
      create: {
        fullName: t.fullName,
        email: t.email,
        subject: t.subject,
        departmentId: deptMap[t.dept],
        employeeId: t.employeeId,
        joiningDate: new Date('2022-06-01'),
        status: 'active',
      },
    });

    // Create linked user account for each teacher
    const hash = await bcrypt.hash('Teacher@123', 12);
    await prisma.user.upsert({
      where: { email: t.email },
      update: {},
      create: {
        email: t.email,
        passwordHash: hash,
        role: 'teacher',
        teacherId: teacher.id,
      },
    });
  }
  console.log('✅ 5 sample teachers created (password: Teacher@123)');

  // ── Sample Announcement ──────────────────────────────────────────
  await prisma.announcement.create({
    data: {
      title: 'Welcome to Gandhi Vidhyalaya Portal',
      content: 'This portal is now live. Please keep your profiles updated and mark attendance daily.',
      priority: 'high',
      targetRole: 'all',
      isPinned: true,
      createdById: admin.id,
    },
  });
  console.log('✅ Welcome announcement created');

  console.log('\n🎉 Seed complete!');
  console.log('─────────────────────────────────────');
  console.log('Admin login:   admin@gandhividhyalaya.in / Admin@123');
  console.log('Teacher login: priya@gandhividhyalaya.in / Teacher@123');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
