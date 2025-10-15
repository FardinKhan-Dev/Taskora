import { z } from 'zod';

const baseAuthSchema = z.object({
    email: z.string().trim().email('Invalid email address format.'),
    password: z.string().trim().min(8, 'Password must be at least 8 characters long.')
});

export const registerSchema = baseAuthSchema.extend({
    name: z.string().trim().min(2, 'Name must be at least 2 characters long.'),
});

export const loginSchema = baseAuthSchema;


export const forgotPasswordSchema = z.object({
    email: z.string().trim().email('Invalid email address format.'),
});

export const resetPasswordSchema = z.object({
    password: z.string().trim().min(8, 'Password must be at least 8 characters long.'),
    passwordConfirm: z.string().trim(),
}).refine(data => data.password === data.passwordConfirm, {
    message: 'Passwords do not match.',
    path: ['passwordConfirm'],
});