import mongoose from 'mongoose';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';

let config;
try {
  config = loadEnv();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

let stopping = false;
let retryTimer;

mongoose.connection.on('connected', () => console.log('MongoDB connected.'));
mongoose.connection.on('disconnected', () => {
  if (!stopping) console.warn('MongoDB disconnected. Readiness is unavailable.');
});
mongoose.connection.on('error', () => {
  if (!stopping) console.error('MongoDB connection error.');
});

// Mongoose reconnects after a dropped connection, but initial failures require a retry.
async function startDatabase() {
  try {
    await connectDatabase(config.MONGODB_URI);
  } catch {
    if (stopping) return;
    console.error('MongoDB unavailable. Check MONGODB_URI and network access. Retrying in 10 seconds.');
    retryTimer = setTimeout(startDatabase, 10000);
  }
}

// Persistence routes check readiness before accessing MongoDB.
const app = createApp(config);
const server = app.listen(config.PORT, () => console.log('IncidentFlow API listening.'));
server.on('error', () => {
  console.error('HTTP startup failed. Check PORT availability.');
  process.exitCode = 1;
  shutdown();
});
startDatabase();

async function shutdown() {
  if (stopping) return;
  stopping = true;
  clearTimeout(retryTimer);
  const deadline = setTimeout(() => process.exit(1), 10000);
  try {
    await new Promise(resolve => server.close(resolve));
    await disconnectDatabase();
  } catch {
    console.error('Shutdown failed.');
    process.exitCode = 1;
  } finally {
    clearTimeout(deadline);
  }
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
