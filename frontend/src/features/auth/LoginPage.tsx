import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, Lock, Mail } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const locState = (location.state as { email?: string; activated?: boolean } | null) || {};
  const [serverError, setServerError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: locState.email || '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    setUnverifiedEmail(null);
    try {
      const res = await api.post('/auth/login', values);
      navigate(`/verify-login-otp?email=${encodeURIComponent(res.data.email || values.email)}`, {
        state: {
          email: res.data.email || values.email,
          expiresIn: res.data.otp_expires_in_seconds || 300,
        },
      });
    } catch (err: any) {
      const code = err?.response?.data?.code;
      if (code === 'EMAIL_UNVERIFIED') {
        setUnverifiedEmail(err?.response?.data?.email || values.email);
      }
      setServerError(extractErrorMessage(err, 'Sign in failed.'));
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-forest-100 bg-white p-8 shadow-soft">
        <h1 className="font-serif text-3xl font-semibold text-forest-900">Welcome Back</h1>
        <p className="mt-2 text-sm text-forest-600">
          Sign in with your email and password. Every sign-in is protected by a 6-digit email OTP.
        </p>

        {locState.activated && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-forest-200 bg-forest-50 p-3.5 text-sm text-forest-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
            <span>Your email is verified and your account is active. Please sign in.</span>
          </div>
        )}

        {serverError && (
          <div className="mt-5 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
            {unverifiedEmail && (
              <Link
                to={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                className="font-semibold underline text-red-900"
              >
                Verify email now →
              </Link>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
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
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-forest-800">Password</label>
              <Link to="/forgot-password" className="text-xs font-semibold text-tealcalm-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-forest-400" />
              <input
                type="password"
                {...register('password')}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-forest-200 bg-warmwhite py-2.5 pl-10 pr-4 text-sm focus:border-tealcalm-500 focus:outline-none focus:ring-2 focus:ring-tealcalm-200"
              />
            </div>
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-forest-700 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800 disabled:opacity-60"
          >
            {isSubmitting ? 'Checking Credentials & Sending OTP...' : 'Continue to Email OTP'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-forest-600">
          New to HarmonyHub?{' '}
          <Link to="/register" className="font-semibold text-tealcalm-600 hover:text-tealcalm-700">
            Register as a student
          </Link>
        </p>
      </div>
    </div>
  );
};
