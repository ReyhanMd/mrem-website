import { connect } from '../db/db.ts';
import { createApp } from './app.ts';

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? '127.0.0.1';
createApp(connect()).listen(port, host, () => console.log(`API on http://${host}:${port}`));
