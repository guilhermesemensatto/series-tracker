import z from 'zod';
import { requiredString } from '../util/util';

export const registerSchema = z.object({
  email: z.email(),
  displayName: requiredString('Display Name'),
  publicHandle: z
    .string()
    .regex(/^[a-z0-9_]{3,24}$/, '3–24 lowercase letters, numbers, or _')
    .optional()
    .or(z.literal('')),
  password: z.string().min(6),
});

export type RegisterSchema = z.infer<typeof registerSchema>;
