import { Router } from 'express';
import {
  getAllTeachers, getTeacher,
  createTeacher, updateTeacher, deleteTeacher,
} from '../controllers/teacherController.js';
import { authenticate, adminOnly, adminOrSelf } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/',     adminOnly,   getAllTeachers);
router.get('/:id',  adminOrSelf, getTeacher);
router.post('/',    adminOnly,   createTeacher);
router.put('/:id',  adminOnly,   updateTeacher);
router.delete('/:id', adminOnly, deleteTeacher);

export default router;
