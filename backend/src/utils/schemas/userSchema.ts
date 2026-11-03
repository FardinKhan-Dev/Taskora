import { z } from 'zod';

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters long.').optional(),
    email: z.string().trim().email('Invalid email address format.').optional(),
    preferences: z.record(z.string(), z.any()).optional().nullable(),
  })
  .refine((data) => data.name || data.email || data.preferences, {
    message: 'At least one field (name, email, or preferences) must be provided for update.',
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
