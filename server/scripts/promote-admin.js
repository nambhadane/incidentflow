import { loadEnv } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { emailSchema } from '../src/validators/authValidator.js';
import User from '../src/models/User.js';

const email = emailSchema.safeParse(process.argv[2]);
if (!email.success || process.argv[3] !== '--confirm') {
  console.error('Usage: npm run promote-admin -- <email> --confirm');
  process.exit(1);
}

try {
  const config = loadEnv();
  await connectDatabase(config.MONGODB_URI);
  const result = await User.updateOne(
    { email: email.data, isActive: true },
    { $set: { role: 'admin' } },
  );
  if (result.matchedCount === 0) {
    console.error('Active user not found.');
    process.exitCode = 1;
  } else {
    console.log('Admin access confirmed.');
  }
} catch {
  console.error('Promotion failed. Check server configuration and database access.');
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
