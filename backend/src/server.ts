import 'dotenv/config';

import { PrismaClient } from '@prisma/client';

import { createApp } from './app';
import { loadConfig } from './config/config';
import { createDependencies } from './dependencies';
import { SystemClock } from './lib/systemClock';

const config = loadConfig(process.env);
const app = createApp(
  createDependencies({ prisma: new PrismaClient(), clock: new SystemClock(), jwt: config.jwt }),
  { corsOrigins: ['http://localhost:5173'], authRateLimit: 30, trustedProxies: 0 },
);

app.listen(config.port, (error) => {
  if (error) throw error;
  console.log(`API listening on http://localhost:${config.port}`);
});
