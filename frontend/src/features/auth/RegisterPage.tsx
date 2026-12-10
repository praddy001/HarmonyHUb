import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Mail, User, AlertCircle } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';

const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Include at least one letter and one number'),
    confirm_password: z.string().min(8, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

 
const onSubmit = async (values: RegisterFormValues) => {
  setServerError(null);

  try {
    const payload = {
      full_name: values.full_name.trim(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
      confirm_password: values.confirm_password, // <- add this
    };

    const res = await api.post('/auth/register', payload);

    navigate(
      `/verify-email?email=${encodeURIComponent(res.data.email || payload.email)}`,
      {
        state: {
          email: res.data.email || payload.email,
          expiresIn: res.data.otp_expires_in_seconds || 300,
        },
      }
    );
  } catch (err) {
    console.error('Registration error:', err);
    setServerError(
      extractErrorMessage(err, 'Registration failed. Please try again.')
    );
  }
};


  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-forest-100 bg-white p-8 shadow-soft">
        <h1 className="font-serif text-3xl font-semibold text-forest-900">Student Registration</h1>
        <p className="mt-2 text-sm text-forest-600">
          Create your HarmonyHub account. We will send a 6-digit verification code to your email.
        </p>

        {serverError && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-forest-800">Full Name</label>
            <div className="relative mt-1.5">
              <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-forest-400" />
              <input
                type="text"
                {...register('full_name')}
                placeholder="Aarav Sharma"
                className="w-full rounded-xl border border-forest-200 bg-warmwhite py-2.5 pl-10 pr-4 text-sm focus:border-tealcalm-500 focus:outline-none focus:ring-2 focus:ring-tealcalm-200"
              />
            </div>
            {errors.full_name && <p className="mt-1 text-xs text-red-600">{errors.full_name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-forest-800">Email Address</label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-forest-400" />
              <input
                type="email"
                {...register('email')}
                placeholder="student@university.edu"
                className="w-full rounded-xl border border-forest-200 bg-warmwhite py-2.5 pl-10 pr-4 text-sm focus:border-tealcalm-500 focus:outline-none focus:ring-2 focus:ring-tealcalm-200"
              />
            </div>
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-forest-800">Password</label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-forest-400" />
              <input
                type="password"
                {...register('password')}
                placeholder="At least 8 characters with letters & numbers"
                className="w-full rounded-xl border border-forest-200 bg-warmwhite py-2.5 pl-10 pr-4 text-sm focus:border-tealcalm-500 focus:outline-none focus:ring-2 focus:ring-tealcalm-200"
              />
            </div>
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-forest-800">Confirm Password</label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-forest-400" />
              <input
                type="password"
                {...register('confirm_password')}
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-forest-200 bg-warmwhite py-2.5 pl-10 pr-4 text-sm focus:border-tealcalm-500 focus:outline-none focus:ring-2 focus:ring-tealcalm-200"
              />
            </div>
            {errors.confirm_password && (
              <p className="mt-1 text-xs text-red-600">{errors.confirm_password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-forest-700 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800 disabled:opacity-60"
          >
            {isSubmitting ? 'Creating Account & Sending OTP...' : 'Register & Send Verification Code'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-forest-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-tealcalm-600 hover:text-tealcalm-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
