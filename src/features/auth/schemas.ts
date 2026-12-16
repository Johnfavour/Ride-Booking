import { z } from 'zod';
import { isValidPhone, PHONE_MESSAGE } from '@/lib/validation';

const PLATE = /^[A-Za-z]{3}-?\d{3}[A-Za-z]{2}$/;

export const passwordRule = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use 72 characters or fewer')
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/\d/, 'Include at least one number');

export const signUpSchema = z
  .object({
    role: z.enum(['rider', 'driver']),
    name: z.string().trim().min(2, 'Enter your full name').max(60, 'Keep your name under 60 characters'),
    email: z.string().trim().toLowerCase().email('Enter a valid email address'),
    phone: z.string().trim().refine(isValidPhone, PHONE_MESSAGE),
    password: passwordRule,
    confirmPassword: z.string(),
    // Only checked for drivers (see below)
    vehicle: z.string().trim(),
    color: z.string().trim(),
    plate: z.string().trim(),
    // acceptDemo: z.boolean(),
  })
  .superRefine((v, ctx) => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (v.confirmPassword !== v.password) fail('confirmPassword', 'Passwords do not match');
    // if (!v.acceptDemo) fail('acceptDemo', 'Please confirm to continue');
    if (v.role === 'driver') {
      if (v.vehicle.length < 2) fail('vehicle', 'Enter your car make and model');
      if (v.color.length < 2) fail('color', 'Enter the car colour');
      if (!PLATE.test(v.plate)) fail('plate', 'Use a format like ABC-123DE');
    }
  });

export type SignUpValues = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  email: z.string().trim().email('Enter your email address'),
  password: z.string().min(1, 'Enter your password'),
});

export type SignInValues = z.infer<typeof signInSchema>;