import mongoose from 'mongoose';
import { loadEnv } from '../src/config/env.js';
import { passwordSchema } from '../src/validators/authValidator.js';
import User from '../src/models/User.js';
import Service from '../src/models/Service.js';
import Incident from '../src/models/Incident.js';
import { catalog, demoIncidents, team } from './demo-data.js';

async function seed() {
  const config = loadEnv();
  const localDemo = /^mongodb:\/\/127\.0\.0\.1:\d{1,5}\/incidentflow_demo$/;
  if (config.NODE_ENV === 'production' || !localDemo.test(config.MONGODB_URI)) {
    throw new Error('Only a loopback incidentflow_demo database is permitted.');
  }

  await mongoose.connect(config.MONGODB_URI, { directConnection: true, serverSelectionTimeoutMS: 5000 });
  const db = mongoose.connection.db;
  const markers = db.collection('demo_seeds');
  const marker = { _id: 'incidentflow-v1' };
  if (await markers.findOne({ ...marker, complete: true })) {
    console.log('Demo already populated. Existing data left unchanged.');
    return;
  }

  const passwords = [process.env.DEMO_ADMIN_PASSWORD, process.env.DEMO_MEMBER_PASSWORD];
  if (passwords[0] === passwords[1] || !passwords.every(value => passwordSchema.safeParse(value).success)) {
    throw new Error('Supply distinct demo passwords.');
  }

  // Never adopt or promote an existing account. A unique marker also excludes parallel runs.
  for (const collection of await db.collections()) {
    if (await collection.findOne({}, { projection: { _id: 1 } })) throw new Error('Expected an empty database.');
  }
  await markers.insertOne({ ...marker, complete: false });
  const createdAt = new Date(Date.now() - 45 * 86400000);
  const users = [];
  for (const [index, [name, email]] of team.entries()) {
    const admin = index === 0;
    const user = new User({
      name, email, role: admin ? 'admin' : 'member', password: passwords[admin ? 0 : 1],
      createdAt, updatedAt: createdAt,
    });
    user.$locals.rounds = config.BCRYPT_SALT_ROUNDS;
    users.push(await user.save({ timestamps: false }));
  }
  const services = await Service.insertMany(catalog.map(([name, description], index) => ({
    name, description, owner: users[index % users.length]._id, createdBy: users[0]._id,
    createdAt, updatedAt: createdAt,
  })), { timestamps: false });
  const records = demoIncidents(users, services);
  await db.collection('counters').insertOne({ _id: 'incident', value: records.length });
  await Incident.insertMany(records, { timestamps: false });
  await markers.updateOne(marker, { $set: { complete: true } });
  console.log('Created fictional demo data with 4 accounts, 6 services and 30 incidents.');
}

try {
  await seed();
} catch {
  console.error('Demo seed refused or failed. Check the local demo URI, empty database and distinct demo passwords. No data was deleted.');
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
