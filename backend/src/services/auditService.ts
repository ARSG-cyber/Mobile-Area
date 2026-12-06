import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';

interface AuditEntry {
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Prisma.InputJsonValue;
  ipAddress?: string;
}

export async function createAuditLog(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: entry.userId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        details: entry.details,
        ipAddress: entry.ipAddress,
      },
    });
  } catch (err) {
    console.warn('Failed to write audit log:', (err as Error).message);
  }
}
