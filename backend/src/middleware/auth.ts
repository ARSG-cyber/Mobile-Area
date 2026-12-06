import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../utils/errors';
import { verifyToken } from '../utils/jwt';

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

async function resolveUserFromHeader(authHeader?: string): Promise<AuthenticatedUser | undefined> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return undefined;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return undefined;
  }

  const decoded = verifyToken(token);
  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      isActive: true,
      role: { select: { name: true } },
    },
  });

  if (!user || !user.isActive) {
    return undefined;
  }

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role.name,
  };
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const user = await resolveUserFromHeader(authHeader);
    if (!user) {
      throw new AppError('Invalid or inactive user session', 401, 'UNAUTHORIZED');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof AppError) {
      next(err);
      return;
    }
    next(new AppError('Invalid or expired authentication token', 401, 'UNAUTHORIZED'));
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await resolveUserFromHeader(req.headers.authorization);
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional tokens so public routes stay accessible
  }
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    return;
  }
  if (req.user.role !== 'ADMIN') {
    next(new AppError('Administrator permissions required', 403, 'FORBIDDEN'));
    return;
  }
  next();
}
