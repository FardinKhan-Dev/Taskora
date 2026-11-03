import { z } from 'zod';

export const aiAnalyzeTaskSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters long for AI analysis.'),
  description: z.string().trim().optional(),
});

export type AiAnalyzeTaskInput = z.infer<typeof aiAnalyzeTaskSchema>;
