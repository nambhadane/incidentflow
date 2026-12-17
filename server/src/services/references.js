import User from '../models/User.js';
import Service from '../models/Service.js';
import { RequestError } from '../utils/http.js';

export async function requireActiveUser(id) {
  if (!await User.exists({ _id: id, isActive: true })) {
    throw new RequestError(400, 'Select an active user.');
  }
}

export async function requireActiveService(id) {
  if (!await Service.exists({ _id: id, isActive: true })) {
    throw new RequestError(400, 'Select an active service.');
  }
}
