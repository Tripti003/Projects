import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  connectionTimeoutMillis: 2500,
  idleTimeoutMillis: 30000,
  max: 10,
});

export async function isPostgresAvailable(): Promise<boolean> {
  if (env.DB_MODE === 'memory') {
    return false;
  }

  try {
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    return true;
  } catch (error) {
    if (env.DB_MODE === 'postgres') {
      throw error;
    }
    return false;
  }
}
