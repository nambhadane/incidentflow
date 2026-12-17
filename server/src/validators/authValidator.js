import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().max(254).email();
export const passwordSchema = z.string().refine(value =>
  Array.from(value).length >= 8 &&
  Buffer.byteLength(value, 'utf8') <= 72 && value.trim().length > 0
);

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: passwordSchema,
});

export const registerSchema = loginSchema.extend({
  name: z.string().trim().min(2).max(60),
});

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: 'Check the submitted fields and try again.' });
    }
    req.body = result.data;
    next();
  };
}
