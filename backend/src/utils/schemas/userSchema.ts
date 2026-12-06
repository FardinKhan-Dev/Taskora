import { z } from 'zod';

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters long.').optional(),
    email: z.string().trim().email('Invalid email address format.').optional(),
    bio: z.string().trim().max(500, 'Bio must be at most 500 characters.').optional(),
    jobTitle: z.string().trim().max(100, 'Job title must be at most 100 characters.').optional(),
    location: z.string().trim().max(120, 'Location must be at most 120 characters.').optional(),
    phone: z.string().trim().max(30, 'Phone must be at most 30 characters.').optional(),
    skills: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    socialLinks: z
      .object({
        github: z.string().trim().max(200).optional(),
        linkedin: z.string().trim().max(200).optional(),
        website: z.string().trim().max(200).optional(),
      })
      .optional(),
    preferences: z.record(z.string(), z.any()).optional().nullable(),
    settings: z.record(z.string(), z.any()).optional().nullable(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.email !== undefined ||
      data.bio !== undefined ||
      data.jobTitle !== undefined ||
      data.location !== undefined ||
      data.phone !== undefined ||
      data.skills !== undefined ||
      data.socialLinks !== undefined ||
      data.preferences !== undefined ||
      data.settings !== undefined,
    {
      message: 'At least one valid profile field must be provided for update.',
    }
  );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
