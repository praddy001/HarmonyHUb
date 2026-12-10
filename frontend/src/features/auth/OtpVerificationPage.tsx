import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, MailCheck, RefreshCw } from 'lucide-react';
import { OtpInput } from '../../components/OtpInput';
import { api, extractErrorMessage } from '../../services/api';

interface VerifyEmailPageProps {
  mode: 'register' | 'login';
  onVerifiedLogin?: (data: { user: any; access_token: string; refresh_token: string }) => void;
}

export const OtpVerificationPage: React.FC<VerifyEmailPageProps> = ({ mode, onVerifiedLogin }) => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state as { email?: string; expiresIn?: number } | null) || {};

  const [email, setEmail] = useState(state.email || searchParams.get('email') || '');
  const [otp, setOtp] = useState('');
  const [expiryLeft, setExpiryLeft] = useState(state.expiresIn || 300);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setExpiryLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || otp.length !== 6) {
      setError('Please enter your email and all 6 verification digits.');
      return;
    }
    setError(null);
    setStatusMsg(null);
    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/auth/verify-email' : '/auth/verify-login-otp';
      const res = await api.post(endpoint, { email: email.trim(), otp });
      if (mode === 'register') {
        setStatusMsg('Email verified and account activated! Redirecting to login...');
        window.setTimeout(() => navigate('/login', { state: { email: email.trim(), activated: true } }), 1200);
      } else if (onVerifiedLogin) {
        onVerifiedLogin(res.data);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'OTP verification failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim() || resendCooldown > 0) return;
    setError(null);
    setStatusMsg(null);
    setResending(true);
    try {
      const res = await api.post('/auth/resend-otp', {
        email: email.trim(),
        purpose: mode,
      });
      setExpiryLeft(res.data.otp_expires_in_seconds || 300);
      setResendCooldown(60);
      setOtp('');
      setStatusMsg('A fresh 6-digit code has been sent to your email.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not resend code.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-forest-100 bg-white p-8 shadow-soft">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-tealcalm-50 text-tealcalm-600">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-center font-serif text-2xl font-semibold text-forest-900">
          {mode === 'register' ? 'Verify Your Email Address' : 'Two-Step Login Verification'}
        </h1>
        <p className="mt-2 text-center text-sm text-forest-600">
          Enter the 6-digit verification code sent to{' '}
          <span className="font-semibold text-forest-900">{email || 'your email'}</span>.
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {statusMsg && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-forest-200 bg-forest-50 p-3.5 text-sm text-forest-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
            <span>{statusMsg}</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-5">
          {!state.email && !searchParams.get('email') && (
            <div>
              <label className="block text-sm font-medium text-forest-800">Registered Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="student@university.edu"
                className="mt-1.5 w-full rounded-xl border border-forest-200 bg-warmwhite px-4 py-2.5 text-sm focus:border-tealcalm-500 focus:outline-none"
              />
            </div>
          )}

          <OtpInput value={otp} onChange={setOtp} disabled={submitting} />

          <div className="flex items-center justify-between text-xs text-forest-500">
            <span>
              Code expires in:{' '}
              <strong className={expiryLeft === 0 ? 'text-red-600' : 'text-forest-800'}>
                {formatTimer(expiryLeft)}
              </strong>
            </span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0 || resending || !email.trim()}
              className="inline-flex items-center gap-1.5 font-semibold text-tealcalm-600 hover:text-tealcalm-700 disabled:text-forest-400"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting || otp.length !== 6}
            className="w-full rounded-xl bg-forest-700 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800 disabled:opacity-60"
          >
            {submitting ? 'Verifying...' : mode === 'register' ? 'Verify & Activate Account' : 'Verify & Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-forest-500">
          Need to start over?{' '}
          <Link to="/login" className="font-semibold text-forest-700 hover:underline">
            Return to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};
