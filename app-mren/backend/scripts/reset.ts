import { DEV_DB, rebuild } from '../db/db.ts';
import { seed } from '../db/seed/seed.ts';

const db = await rebuild(DEV_DB);
await seed(db);
await db.end();
console.log(`${DEV_DB} rebuilt with demo data (logins and password: backend/db/seed/seed.ts)`);
