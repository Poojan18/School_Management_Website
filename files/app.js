import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler } from './middleware/errorHandler.js';

// Routes
import authRoutes         from './routes/auth.js';
import teacherRoutes      from './routes/teachers.js';
import attendanceRoutes   from './routes/attendance.js';
import leaveRoutes        from './routes/leaves.js';
import announcementRoutes from './routes/announcements.js';
import dashboardRoutes    from './routes/dashboard.js';

const app = express();

// ── Middleware ──────────────────────────────
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(morgan('dev'));

// ── Routes ──────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/teachers',      teacherRoutes);
app.use('/api/attendance',    attendanceRoutes);
app.use('/api/leaves',        leaveRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/dashboard',     dashboardRoutes);

// Health check
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

// ── Error Handler ────────────────────────────
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));

export default app;
