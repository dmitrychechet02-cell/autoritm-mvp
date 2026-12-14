import 'dotenv/config';
import { createRuntime } from './runtime.js';

const { app, pool, port } = createRuntime();
const server = app.listen(port, () => console.log(`АвтоРитм API: http://localhost:${port}`));

async function shutdown() {
  server.close();
  await pool.end();
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
