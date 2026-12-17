import mongoose from 'mongoose';

export const severities = ['P1', 'P2', 'P3', 'P4'];
export const statuses = ['Open', 'Investigating', 'Identified', 'Monitoring', 'Resolved'];
export const environments = ['Production', 'Staging', 'Development'];

const userRef = { type: mongoose.ObjectId, ref: 'User' };
const activity = new mongoose.Schema({
  type: {
    type: String, required: true,
    enum: ['created', 'updated', 'severity_changed', 'status_changed', 'assigned',
      'reassigned', 'comment_added', 'resolved', 'reopened', 'deleted'],
  },
  actor: { ...userRef, required: true },
  timestamp: { type: Date, default: Date.now },
  description: { type: String, required: true },
  oldValue: mongoose.Schema.Types.Mixed,
  newValue: mongoose.Schema.Types.Mixed,
  comment: { type: String, maxlength: 2000 },
});

const schema = new mongoose.Schema({
  incidentId: { type: String, required: true, unique: true, immutable: true },
  title: { type: String, required: true, trim: true, minlength: 5, maxlength: 150 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
  severity: { type: String, enum: severities, default: 'P3' },
  status: { type: String, enum: statuses, default: 'Open' },
  environment: { type: String, required: true, enum: environments },
  service: { type: mongoose.ObjectId, required: true, ref: 'Service' },
  reportedBy: { ...userRef, required: true, immutable: true },
  assignedTo: { ...userRef, default: null },
  rootCause: String,
  resolution: String,
  preventiveAction: String,
  resolvedAt: Date,
  resolvedBy: userRef,
  resolutionDurationMs: Number,
  deletedAt: { type: Date, default: null },
  history: { type: [activity], select: false },
}, { timestamps: true, versionKey: 'version' });

schema.index({ deletedAt: 1, createdAt: -1, _id: -1 });
schema.index({ deletedAt: 1, status: 1, severity: 1 });
for (const field of ['service', 'assignedTo', 'reportedBy']) {
  schema.index({ deletedAt: 1, [field]: 1, createdAt: -1 });
}

export default mongoose.model('Incident', schema);
