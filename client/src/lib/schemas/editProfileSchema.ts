import { z } from 'zod';
import { requiredString } from '../util/util';

export const editProfileSchema = z.object({
  displayName: requiredString('Display Name'),
  publicHandle: z
    .string()
    .regex(/^[a-z0-9_]{3,24}$/, '3–24 lowercase letters, numbers, or _')
    .optional()
    .or(z.literal('')),
  bio: z.string().optional(),
});

export type EditProfileSchema = z.infer<typeof editProfileSchema>;
