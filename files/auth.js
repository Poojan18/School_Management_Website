import jwt from 'jsonwebtoken';

// Verify JWT and attach user to request
export const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;   // { id, email, role, teacherId }
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// Allow only admins
export const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Allow admin OR the teacher themselves (for self-access routes)
export const adminOrSelf = (req, res, next) => {
  const { role, teacherId } = req.user;
  const requestedId = req.params.teacherId || req.params.id;

  if (role === 'admin' || teacherId === requestedId) {
    return next();
  }
  return res.status(403).json({ error: 'Access denied' });
};
