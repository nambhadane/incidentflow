import { z } from 'zod';
import { environments, severities, statuses } from '../models/Incident.js';
import { RequestError } from '../utils/http.js';

const id = z.string().regex(/^[a-f\d]{24}$/i).toLowerCase();
const text = max => z.string().trim().min(1).max(max);
const nonEmpty = value => Object.keys(value).length > 0;

export const serviceInput = z.strictObject({
  name: text(100),
  description: z.string().trim().max(500).optional(),
  owner: id.optional(),
});
export const servicePatch = serviceInput.partial().extend({ isActive: z.boolean().optional() }).refine(nonEmpty);

const details = z.strictObject({
  title: text(150).min(5),
  description: text(5000).min(10),
  environment: z.enum(environments),
  severity: z.enum(severities).optional(),
  service: id,
});
export const incidentInput = details.extend({ assignedTo: id.nullable().optional() });
export const incidentPatch = details.partial().refine(nonEmpty);
export const assignment = z.strictObject({ assignedTo: id });
export const comment = z.strictObject({ comment: text(2000) });
export const transition = z.strictObject({
  status: z.enum(statuses),
  rootCause: text(5000).optional(),
  resolution: text(5000).optional(),
  preventiveAction: text(5000).optional(),
  reason: text(2000).optional(),
});

const positive = max => z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.number().int().max(max));
export const filters = z.strictObject({
  search: text(150).optional(),
  severity: z.enum(severities).optional(),
  status: z.enum([...statuses, 'Active']).optional(),
  environment: z.enum(environments).optional(),
  service: id.optional(),
  assignedTo: id.optional(),
  reportedBy: id.optional(),
  page: positive(1000000).default(1),
  limit: positive(100).default(10),
  sortBy: z.enum(['createdAt', 'updatedAt', 'severity', 'status', 'title', 'incidentId', 'resolvedAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export function parse(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const field = result.error.issues[0].path[0];
    throw new RequestError(400, field ? 'Invalid or missing field: ' + field : 'Invalid request fields.');
  }
  return result.data;
}

export function validateId(req, res, next, value) {
  if (!id.safeParse(value).success) return next(new RequestError(400, 'Invalid resource ID.'));
  next();
}
