import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { OtpInput } from '../../components/OtpInput';
import { api, extractErrorMessage } from '../../services/api';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim() });
      setSent(true);
      window.setTimeout(() => {
        navigate(`/reset-password?email=${encodeURIComponent(email.trim())}`);
      }, 1000);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not request password reset.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-forest-100 bg-white p-8 shadow-soft">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-center font-serif text-2xl font-semibold text-forest-900">Forgot Password</h1>
        <p className="mt-2 text-center text-sm text-forest-600">
          Enter your verified email address to receive a 6-digit password reset code.
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {sent && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-forest-200 bg-forest-50 p-3.5 text-sm text-forest-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>If your account is eligible, a reset code was sent. Redirecting...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-forest-800">Email Address</label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-forest-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="w-full rounded-xl border border-forest-200 bg-warmwhite py-2.5 pl-10 pr-4 text-sm focus:border-tealcalm-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-forest-700 py-3 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
          >
            {loading ? 'Sending Reset Code...' : 'Send Reset OTP'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-forest-600">
          <Link to="/reset-password" className="font-semibold text-tealcalm-600 hover:underline">
            Already have a reset code?
          </Link>
        </p>
      </div>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', {
        email: email.trim(),
        otp,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setSuccess(res.data.message);
      window.setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to reset password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-forest-100 bg-white p-8 shadow-soft">
        <h1 className="font-serif text-2xl font-semibold text-forest-900">Reset Password</h1>
        <p className="mt-2 text-sm text-forest-600">
          Enter the 6-digit verification code from your email and choose a strong new password.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-forest-200 bg-forest-50 p-3 text-sm text-forest-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-forest-800">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest-200 bg-warmwhite px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-forest-800">6-Digit OTP</label>
            <OtpInput value={otp} onChange={setOtp} disabled={loading} />
          </div>
          <div>
            <label className="block text-sm font-medium text-forest-800">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest-200 bg-warmwhite px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-forest-800">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest-200 bg-warmwhite px-4 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full rounded-xl bg-forest-700 py-3 text-sm font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
          >
            {loading ? 'Updating Password...' : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  );
};
