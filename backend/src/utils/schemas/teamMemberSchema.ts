import { z } from 'zod';

export const addTeamMemberSchema = z
  .object({
    email: z
      .string({
        message: 'Email is required to add a team member.',
      })
      .email('Invalid email format.')
      .trim()
      .toLowerCase(),
  })
  .strict();

export type AddTeamMemberInput = z.infer<typeof addTeamMemberSchema>;

const objectIdSchema = z
  .string()
  .length(24, 'ID must be a 24-character hexadecimal string.')
  .regex(/^[0-9a-fA-F]{24}$/, 'ID must contain only hexadecimal characters (0-9, a-f).');

export const removeTeamMemberSchema = z.object({
  memberId: objectIdSchema,
});

export type RemoveTeamMemberInput = z.infer<typeof removeTeamMemberSchema>;

export const inviteIdParamSchema = z.object({
  inviteId: objectIdSchema,
});

export type InviteIdParamInput = z.infer<typeof inviteIdParamSchema>;

export const leaveTeamParamSchema = z.object({
  ownerId: objectIdSchema,
});

export type LeaveTeamParamInput = z.infer<typeof leaveTeamParamSchema>;
