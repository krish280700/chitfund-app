import jwt from 'jsonwebtoken';

export function signToken(payload) {
  const secret = process.env.JWT_SECRET;
  const expiry = process.env.JWT_EXPIRY || '7d';

  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }

  return jwt.sign(payload, secret, { expiresIn: expiry });
}

export function verifyToken(token) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }

  return jwt.verify(token, secret);
}

export function requireSuperAdmin(user) {
  if (user?.role !== 'super_admin') {
    throw { status: 403, message: 'Super Admin access required' };
  }
}

export function hasPermission(user, permission) {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
}

// Returns true if user may access the chit. chit.createdBy may be a populated
// object (has ._id) or a raw ObjectId (call .toString() directly).
export function canAccessChit(user, chit) {
  if (!user || !chit) return false;
  if (user.role === 'super_admin') return true;
  const ownerId = chit.createdBy?._id ?? chit.createdBy;
  return ownerId?.toString() === user.id;
}

export function getCurrentUser(request) {
  const header = request.headers.get('x-user');
  if (!header) return null;
  try {
    return JSON.parse(header);
  } catch {
    return null;
  }
}
