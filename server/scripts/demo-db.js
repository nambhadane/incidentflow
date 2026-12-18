import { MongoMemoryServer } from 'mongodb-memory-server-core';

if (process.env.NODE_ENV === 'production') {
  console.error('The temporary demo server is for local development only.');
  process.exit(1);
}

// No connection string is consumed here. Refuse to use a different port if busy.
const database = await MongoMemoryServer.create({
  instance: { ip: '127.0.0.1', port: 27019, portGeneration: false },
});
console.log('Temporary local MongoDB is ready on port 27019. Ctrl+C discards this instance.');
async function stop() {
  await database.stop();
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
