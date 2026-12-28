import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Please log in.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId).populate(
      'stallId',
      'name stallCode slug location tokenPrefix isActive'
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account no longer exists.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact the owner.',
      });
    }

    if (user.role === 'worker' && (!user.stallId || !user.stallId.isActive)) {
      return res.status(403).json({
        success: false,
        message: 'Your assigned stall is currently inactive or missing.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Session expired or invalid token. Please log in again.',
    });
  }
};

export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not have permission for this action.',
      });
    }
    next();
  };
};

/**
 * Enforces stall isolation across all stall-scoped routes.
 * - Workers are locked strictly to req.user.stallId._id.
 * - Owners can view all stalls ('all') or filter by a specific stallId.
 */
export const enforceStallAccess = (req, res, next) => {
  const requestedStallId =
    req.params.stallId || req.query.stallId || req.body?.stallId;

  if (req.user.role === 'worker') {
    const assignedStallId = req.user.stallId._id.toString();

    if (
      requestedStallId &&
      requestedStallId !== 'all' &&
      requestedStallId !== assignedStallId
    ) {
      return res.status(403).json({
        success: false,
        message: 'Stall access denied: Workers can only access their assigned stall.',
      });
    }

    req.scopedStallId = assignedStallId;
    return next();
  }

  // Owner
  req.scopedStallId =
    requestedStallId && requestedStallId !== 'all' ? requestedStallId : null;
  next();
};