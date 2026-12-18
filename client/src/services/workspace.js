import { api } from './api.js';

function versioned(record) {
  return { headers: { 'If-Match': String(record.version) } };
}

export const incidents = {
  create: fields => api.post('/incidents', fields),
  edit: (item, fields) => api.patch('/incidents/' + item._id, fields, versioned(item)),
  assign: (item, assignedTo) => api.patch('/incidents/' + item._id + '/assign', { assignedTo }, versioned(item)),
  advance: (item, fields) => api.patch('/incidents/' + item._id + '/status', fields, versioned(item)),
  comment: (item, comment) => api.post('/incidents/' + item._id + '/comments', { comment }),
  remove: item => api.delete('/incidents/' + item._id, versioned(item)),
};

export const services = {
  create: fields => api.post('/services', fields),
  edit: (item, fields) => api.patch('/services/' + item._id, fields, versioned(item)),
};

export function failure(error) {
  if (!error.response) return 'Could not reach the API. Check your connection and try again.';
  if (error.response.status === 503) return 'The database is unavailable. Please try again shortly.';
  return error.response.data?.error || 'The request failed. Please try again.';
}
