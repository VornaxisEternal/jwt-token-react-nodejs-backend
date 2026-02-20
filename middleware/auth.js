import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from '../utils/errorHandler.js';

/**
 * Protect routes: verify JWT and attach user to request.
 * Use this middleware on any route that requires authentication.
 */
export const protect = async (req, res, next) => {
  let token;

  // Get token from Authorization header (Bearer scheme)
  if (req.headers.authorization?.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Not authorized. No token provided.', 401));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new AppError('User no longer exists.', 401));
    }
    req.user = user;
    next();
  } catch (error) {
    return next(new AppError('Not authorized. Invalid or expired token.', 401));
  }
};
