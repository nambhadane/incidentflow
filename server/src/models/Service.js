import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  owner: { type: mongoose.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.ObjectId, ref: 'User', required: true, immutable: true },
}, { timestamps: true, versionKey: 'version', optimisticConcurrency: true });

export const nameCollation = { locale: 'en', strength: 2 };
schema.index({ name: 1 }, { unique: true, collation: nameCollation });
schema.index({ isActive: 1, name: 1 });

export default mongoose.model('Service', schema);
