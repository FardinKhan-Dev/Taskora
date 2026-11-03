import { z } from 'zod';

const objectIdSchema = z.string().length(24, 'ID must be a 24-character hexadecimal string (ObjectId).');

export const createProjectSchema = z.object({
  name: z.string().trim().min(3, 'Project name must be at least 3 characters long.'),
  description: z.string().trim().optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(3, 'Project name must be at least 3 characters long.').optional(),
    description: z.string().trim().optional(),
  })
  .refine((data) => Boolean(data.name || data.description), {
    message: 'At least one field must be provided for project update.',
  });

export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const addMemberSchema = z
  .object({
    memberUserId: objectIdSchema,
    role: z
      .enum(['Admin', 'Member', 'Viewer'], {
        message: 'Role must be one of Admin, Member, or Viewer.',
      })
      .default('Member'),
  })
  .strict();

export type AddMemberInput = z.infer<typeof addMemberSchema>;

export const updateMemberRoleSchema = z
  .object({
    role: z.enum(['Owner', 'Admin', 'Member', 'Viewer'], {
      message: 'Role must be one of Owner, Admin, Member, or Viewer.',
    }),
  })
  .strict();

export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
