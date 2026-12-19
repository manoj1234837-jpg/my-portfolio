import { getDb } from '../db/adapter.js';

export async function logActivity(params: {
  administratorId: number | null;
  action: string;
  entityType: string;
  description: string;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    const db = getDb();
    await db.execute(
      `INSERT INTO activity_logs (administrator_id, action, entity_type, description, ip_address)
       VALUES ($1,$2,$3,$4,$5)`,
      [
        params.administratorId,
        params.action,
        params.entityType,
        params.description,
        params.ipAddress ?? null,
      ]
    );
  } catch {
    // Non-blocking audit log
  }
}
