import User from '../models/User.js';

export async function registerMember({ name, email, password }, rounds) {
  // Wait for the unique index before accepting concurrent first registrations.
  await User.init();
  if (await User.exists({ email })) return null;
  const user = new User({ name, email, password, role: 'member' });
  user.$locals.rounds = rounds;
  try {
    return await user.save();
  } catch (error) {
    if (error.code === 11000) return null;
    throw error;
  }
}

export async function authenticate({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  if (!user || !user.isActive || !(await user.matchesPassword(password))) return null;
  return User.findOneAndUpdate(
    { _id: user._id, isActive: true },
    { $set: { lastLogin: new Date() } },
    { returnDocument: 'after' },
  );
}

export function profile({ id, name, email, role, createdAt, lastLogin }) {
  return { id, name, email, role, createdAt, lastLogin: lastLogin ?? null };
}
