import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { emailSchema, passwordSchema } from '../validators/authValidator.js';

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  email: {
    type: String, required: true, lowercase: true, trim: true, unique: true,
    validate: value => emailSchema.safeParse(value).success,
  },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'member'], default: 'member', required: true },
  isActive: { type: Boolean, default: true },
  lastLogin: Date,
}, {
  timestamps: true,
  toJSON: { transform: (_doc, data) => { delete data.password; } },
});

// All password writes go through save(). A profile update must never rehash a hash.
schema.pre('save', async function () {
  if (!this.isModified('password')) return;
  passwordSchema.parse(this.password);
  this.password = await bcrypt.hash(this.password, this.$locals.rounds ?? 12);
});

schema.methods.matchesPassword = function (password) {
  return bcrypt.compare(password, this.password);
};

export default mongoose.model('User', schema);
