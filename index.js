import { createRuntime } from './server/runtime.js';

// Vercel invokes this Express application; it must not open a listening port.
const { app } = createRuntime();
export default app;
