import { loadEnv } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import User from '../src/models/User.js';
import Service, { nameCollation } from '../src/models/Service.js';

const names = [
  'Authentication Service', 'Payment API', 'Order Management Service',
  'Notification Service', 'Database Service', 'Frontend Application',
];

try {
  const config = loadEnv();
  const local = /^mongodb:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/[\w-]+$/.test(config.MONGODB_URI);
  if (!local || config.NODE_ENV === 'production' || process.argv[2] !== '--confirm') {
    console.error('Seeding requires a local development or test database and --confirm.');
    process.exitCode = 1;
  } else {
    await connectDatabase(config.MONGODB_URI);
    const admin = await User.findOne({ role: 'admin', isActive: true }).sort({ createdAt: 1 });
    if (!admin) throw new Error('No admin');
    await Service.init();
    let added = 0;
    for (const name of names) {
      const result = await Service.updateOne(
        { name },
        { $setOnInsert: { name, owner: admin._id, createdBy: admin._id, createdAt: new Date(), updatedAt: new Date() } },
        { upsert: true, collation: nameCollation, timestamps: false },
      );
      added += result.upsertedCount;
    }
    console.log(`Added ${added} services.`);
  }
} catch {
  console.error('Seed failed. Check local database access, configuration and active admin account.');
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
