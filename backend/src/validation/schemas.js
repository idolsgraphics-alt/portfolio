import { z } from 'zod';

export const TARGET_KEYS = ['sec-04', 'sec-05', 'sec-06', 'sec-07', 'sec-08'];

export const FILE_NAME_PATTERN = /^[a-f0-9]{24}\.(jpg|png|webp|gif)$/;

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required.').max(64, 'Username is too long.'),
  password: z.string().min(1, 'Password is required.').max(256, 'Password is too long.'),
});

export const updateCredentialsSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Current password is required.')
      .max(256, 'Current password is too long.'),
    newUsername: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters.')
      .max(64, 'Username must be 64 characters or fewer.')
      .optional(),
    newPassword: z
      .string()
      .max(256, 'New password is too long.')
      .optional()
      .default(''),
    confirmPassword: z
      .string()
      .max(256, 'Confirmation password is too long.')
      .optional()
      .default(''),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword.length > 0) {
      if (data.newPassword.length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['newPassword'],
          message: 'New password must be at least 8 characters.',
        });
      }
      if (data.newPassword !== data.confirmPassword) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['confirmPassword'],
          message: 'New password and confirmation do not match.',
        });
      }
    }
  });

export const uploadBodySchema = z.object({
  target: z.enum(TARGET_KEYS, {
    errorMap: () => ({ message: 'Choose a valid portfolio section.' }),
  }),
  alt: z
    .string()
    .trim()
    .max(500, 'Image description must be 500 characters or fewer.')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : 'Portfolio image')),
});

export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(10000).default(0),
});

export const fileNameParamSchema = z.object({
  fileName: z.string().regex(FILE_NAME_PATTERN, 'Invalid upload file name.'),
});
