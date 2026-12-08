import { adminAuth, db } from '../config/firebase.js';
import { AppError } from '../utils/errors.js';

async function resolveUserFromToken(token) {
  const decoded = await adminAuth.verifyIdToken(token);
  const userSnap = await db.doc(`users/${decoded.uid}`).get();
  const profile = userSnap.exists ? userSnap.data() : null;

  if (profile && profile.isActive === false) {
    throw new AppError('This account has been deactivated.', 403, 'ACCOUNT_DISABLED');
  }

  const resolvedRole = decoded.role || profile?.role || 'customer';
  const resolvedAdminRole =
    resolvedRole === 'admin'
      ? decoded.adminRole || profile?.adminRole || 'owner'
      : null;

  return {
    uid: decoded.uid,
    email: decoded.email || profile?.email || '',
    name: decoded.name || profile?.name || '',
    emailVerified: Boolean(decoded.email_verified),
    role: resolvedRole,
    adminRole: resolvedAdminRole,
    profile,
  };
}

export async function verifyFirebaseToken(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      throw new AppError('Missing Authorization Bearer token.', 401, 'UNAUTHORIZED');
    }

    req.user = await resolveUserFromToken(match[1]);
    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(new AppError('Invalid or expired authentication token.', 401, 'INVALID_TOKEN'));
  }
}

export async function optionalFirebaseToken(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      req.user = null;
      return next();
    }
    req.user = await resolveUserFromToken(match[1]);
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission for this action.', 403, 'FORBIDDEN'));
    }
    return next();
  };
}

export function requireAdminRole(allowedAdminRoles = ['owner']) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (req.user.role !== 'admin') {
      return next(new AppError('Admin access required.', 403, 'FORBIDDEN'));
    }
    const adminRole = req.user.adminRole || 'owner';
    if (!allowedAdminRoles.includes(adminRole)) {
      return next(
        new AppError(
          `Insufficient admin permission (${adminRole}).`,
          403,
          'FORBIDDEN_ADMIN_ROLE'
        )
      );
    }
    return next();
  };
}

export function requireVerifiedEmail(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
  }
  if (!req.user.emailVerified) {
    return next(
      new AppError(
        'Please verify your email address before continuing.',
        403,
        'EMAIL_NOT_VERIFIED'
      )
    );
  }
  return next();
}
