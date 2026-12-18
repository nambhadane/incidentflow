export const levels = { P1: 'Critical', P2: 'High', P3: 'Medium', P4: 'Low' };
export const stages = ['Open', 'Investigating', 'Identified', 'Monitoring', 'Resolved'];
export const environments = ['Production', 'Staging', 'Development'];

export function canEdit(item, user) {
  return user.role === 'admin' || item.assignedTo?._id === user.id ||
    (!item.assignedTo && item.reportedBy?._id === user.id);
}

export function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
}

export function dateTime(value) {
  return new Date(value).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

export function duration(ms) {
  if (ms == null) return 'No resolutions yet';
  const minutes = Math.round(ms / 60000);
  if (ms < 60000) return '< 1 min';
  if (minutes < 60) return minutes + ' min';
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? hours + 'h ' + minutes % 60 + 'm' : Math.floor(hours / 24) + 'd ' + hours % 24 + 'h';
}
