import mongoose from 'mongoose';

const Counter = mongoose.model('Counter', new mongoose.Schema({
  _id: String,
  value: Number,
}, { versionKey: false }));

export async function nextIncidentId() {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'incident' },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  return 'INC-' + String(counter.value).padStart(4, '0');
}
