import { readdirSync, readFileSync } from 'node:fs';
import pg from 'pg';

const BASE = process.env.DATABASE_URL ?? `postgres://postgres@127.0.0.1:${process.env.MREM_PG_PORT ?? 54329}/`;
export const DEV_DB = 'mrem_dev';

export const connect = (database = DEV_DB) => new pg.Pool({ connectionString: new URL(database, BASE).href, max: 5 });

/** Drop and rebuild a local database from the migrations. Never for a real server. */
export async function rebuild(database: string) {
  const host = new URL(BASE).hostname;
  if (host !== '127.0.0.1' && host !== 'localhost') throw new Error(`Refusing to drop a database on ${host}`);
  const admin = connect('postgres');
  await admin.query(`drop database if exists ${database} with (force)`);
  await admin.query(`create database ${database}`);
  await admin.end();
  const db = connect(database);
  const dir = new URL('./migrations/', import.meta.url);
  for (const file of readdirSync(dir).sort()) await db.query(readFileSync(new URL(file, dir), 'utf8'));
  return db;
}

export interface Claims { sub: string; role: string }

/** Run fn as the app role with these claims, so every query passes through row-level security. */
export async function asUser<T>(db: pg.Pool, claims: Claims, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await db.connect();
  try {
    await c.query('begin');
    await c.query('set local role mrem_app');
    await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
    const out = await fn(c);
    await c.query('commit');
    return out;
  } catch (e) {
    await c.query('rollback');
    throw e;
  } finally {
    c.release();
  }
}
