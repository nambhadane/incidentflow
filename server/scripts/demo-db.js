import { MongoMemoryServer } from 'mongodb-memory-server-core';

if (process.env.NODE_ENV === 'production') {
  console.error('The temporary demo server is for local development only.');
  process.exit(1);
}

const port = Number(process.env.DEMO_DB_PORT ?? 27019);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  console.error('DEMO_DB_PORT must be an integer from 1024 to 65535.');
  process.exit(1);
}

// No connection string is consumed here. Refuse to use a different port if busy.
const database = await MongoMemoryServer.create({
  instance: { ip: '127.0.0.1', port, portGeneration: false },
});
console.log(`Temporary local MongoDB is ready on port ${port}. Ctrl+C discards this instance.`);
async function stop() {
  await database.stop();
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
