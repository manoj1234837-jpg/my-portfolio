import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import pg from 'pg';
import { env, SERVER_ROOT } from '../config/env.js';

const require = createRequire(import.meta.url);

export type SqlParam = string | number | null | Buffer;
export type SqlRow = Record<string, unknown>;

export interface DbClient {
  driver: 'postgres' | 'sqlite';
  query<T extends SqlRow = SqlRow>(sql: string, params?: SqlParam[]): Promise<T[]>;
  queryOne<T extends SqlRow = SqlRow>(sql: string, params?: SqlParam[]): Promise<T | null>;
  execute(sql: string, params?: SqlParam[]): Promise<{ rowCount: number }>;
  close(): Promise<void>;
}

/**
 * Translates PostgreSQL `$1, $2` parameter placeholders into SQLite `?` placeholders,
 * duplicating/reordering parameters if `$N` appears out of order or multiple times.
 */
function translatePgToSqlite(sql: string, params: SqlParam[]): { sql: string; params: SqlParam[] } {
  const reordered: SqlParam[] = [];
  const translated = sql.replace(/\$(\d+)/g, (_match, numStr) => {
    const idx = Number(numStr) - 1;
    reordered.push(params[idx] ?? null);
    return '?';
  });
  return { sql: translated, params: reordered };
}

function normalizeRow<T extends SqlRow>(row: unknown): T | null {
  if (!row || typeof row !== 'object') return null;
  return { ...(row as Record<string, unknown>) } as T;
}

class PostgresClient implements DbClient {
  driver: 'postgres' = 'postgres';
  private pool: pg.Pool;

  constructor(connectionString: string) {
    const useSsl =
      connectionString.includes('supabase.co') ||
      connectionString.includes('sslmode=require') ||
      env.isProd;
    this.pool = new pg.Pool({
      connectionString,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      max: 10,
    });
  }

  async query<T extends SqlRow = SqlRow>(sql: string, params: SqlParam[] = []): Promise<T[]> {
    const res = await this.pool.query(sql, params);
    return res.rows as T[];
  }

  async queryOne<T extends SqlRow = SqlRow>(sql: string, params: SqlParam[] = []): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows[0] ?? null;
  }

  async execute(sql: string, params: SqlParam[] = []): Promise<{ rowCount: number }> {
    const res = await this.pool.query(sql, params);
    return { rowCount: res.rowCount ?? 0 };
  }

  async execRaw(sql: string): Promise<void> {
    await this.pool.query(sql);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

class SqliteClient implements DbClient {
  driver: 'sqlite' = 'sqlite';
  private db: any;

  constructor(dbFilePath: string) {
    const dir = path.dirname(dbFilePath);
    fs.mkdirSync(dir, { recursive: true });
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { DatabaseSync } = require('node:sqlite');
    this.db = new DatabaseSync(dbFilePath);
    this.db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  }

  async query<T extends SqlRow = SqlRow>(sql: string, params: SqlParam[] = []): Promise<T[]> {
    const { sql: qSql, params: qParams } = translatePgToSqlite(sql, params);
    const stmt = this.db.prepare(qSql);
    const rows = stmt.all(...qParams) as unknown[];
    return rows.map((r) => normalizeRow<T>(r)).filter((r): r is T => r !== null);
  }

  async queryOne<T extends SqlRow = SqlRow>(sql: string, params: SqlParam[] = []): Promise<T | null> {
    const { sql: qSql, params: qParams } = translatePgToSqlite(sql, params);
    const stmt = this.db.prepare(qSql);
    const row = stmt.get(...qParams);
    return normalizeRow<T>(row);
  }

  async execute(sql: string, params: SqlParam[] = []): Promise<{ rowCount: number }> {
    const { sql: qSql, params: qParams } = translatePgToSqlite(sql, params);
    const stmt = this.db.prepare(qSql);
    const info = stmt.run(...qParams);
    return { rowCount: Number(info?.changes ?? 0) };
  }

  async execRaw(sql: string): Promise<void> {
    this.db.exec(sql);
  }

  async close(): Promise<void> {
    this.db.close();
  }
}

let dbInstance: (DbClient & { execRaw(sql: string): Promise<void> }) | null = null;

export function createDbClient(overrideUrl?: string): DbClient & { execRaw(sql: string): Promise<void> } {
  const url = (overrideUrl ?? env.databaseUrl).trim();
  if (url.startsWith('postgres://') || url.startsWith('postgresql://')) {
    return new PostgresClient(url);
  }

  let sqlitePath = path.join(SERVER_ROOT, 'data', 'neural_nexus.db');
  if (url === ':memory:') {
    sqlitePath = ':memory:';
  } else if (url.startsWith('file:')) {
    const rel = url.slice(5);
    sqlitePath = path.isAbsolute(rel) ? rel : path.resolve(SERVER_ROOT, rel);
  } else if (url) {
    sqlitePath = path.isAbsolute(url) ? url : path.resolve(SERVER_ROOT, url);
  }

  return new SqliteClient(sqlitePath);
}

export function getDb(): DbClient & { execRaw(sql: string): Promise<void> } {
  if (!dbInstance) {
    dbInstance = createDbClient();
  }
  return dbInstance;
}

export function setDbForTesting(client: DbClient & { execRaw(sql: string): Promise<void> }): void {
  dbInstance = client;
}
