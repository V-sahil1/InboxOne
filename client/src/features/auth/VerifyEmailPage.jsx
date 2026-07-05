import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';

import { getApiErrorMessage } from '@/lib/apiError.js';

import { useAuth } from './AuthContext.jsx';
import * as authApi from './authApi.js';
import { AuthCard, Field } from './LoginPage.jsx';

const RESEND_SECONDS = 60;

export default function VerifyEmailPage() {
  const { verifyEmail, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const presetEmail = location.state?.email || '';

  const [email, setEmail] = useState(presetEmail);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef(null);

  // Count the resend cooldown down to zero.
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    timerRef.current = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timerRef.current);
  }, [cooldown]);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleVerify(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      await verifyEmail({ email, code });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Verification failed. Check the code and try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setError('');
    setNotice('');
    try {
      await authApi.resendOtp(email);
      setNotice('A new code is on its way. Check your inbox.');
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      const code_ = err?.response?.data?.code;
      if (code_ === 'EMAIL_ALREADY_VERIFIED') {
        setNotice('This email is already verified — you can sign in.');
      } else if (code_ === 'OTP_COOLDOWN') {
        const retry = err?.response?.data?.details?.[0]?.retryAfter || RESEND_SECONDS;
        setCooldown(retry);
        setError(getApiErrorMessage(err));
      } else {
        setError(getApiErrorMessage(err, 'Could not resend the code.'));
      }
    }
  }

  return (
    <AuthCard title="Verify your email" subtitle="Enter the code we emailed you">
      <form onSubmit={handleVerify} className="space-y-4">
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Field
          label="Verification code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          maxLength={6}
          required
        />

        {error && <p className="text-sm text-red-600">{error}</p>}
        {notice && <p className="text-sm text-brand-dark">{notice}</p>}

        <button
          type="submit"
          disabled={submitting || code.length < 4}
          className="w-full rounded-lg bg-brand py-2.5 font-medium text-white transition hover:bg-brand-dark disabled:opacity-60"
        >
          {submitting ? 'Verifying…' : 'Verify & continue'}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-gray-500">
        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || !email}
          className="font-medium text-brand-dark hover:underline disabled:text-gray-400 disabled:no-underline"
        >
          {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
        </button>
        <span className="mx-2">·</span>
        <Link to="/login" className="font-medium text-brand-dark hover:underline">
          Back to sign in
        </Link>
      </div>
    </AuthCard>
  );
}
