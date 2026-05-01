'use client';

import { useState } from 'react';
import Link from 'next/link';
import { GraduationCap, ArrowLeft, Mail, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email,     setEmail]     = useState('');
  const [loading,   setLoading]   = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const res  = await fetch('/api/auth/forgot-password', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Something went wrong. Please try again.');
        return;
      }
      setSubmitted(true);
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--t-bg)' }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, var(--t-gpa-from), var(--t-gpa-to))' }}>
            <GraduationCap className="w-8 h-8 text-white" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>ConnectED</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--t-text-secondary)' }}>Chicago Public Schools</p>
        </div>

        <div className="rounded-2xl p-8 shadow-lg" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
          {submitted ? (
            <div className="text-center space-y-4">
              <CheckCircle className="w-12 h-12 mx-auto" style={{ color: 'var(--sem-success-text)' }} />
              <h2 className="text-lg font-semibold" style={{ color: 'var(--t-text)' }}>Check your email</h2>
              <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                If an account exists for <strong>{email}</strong>, we sent a password reset link. Check your inbox and spam folder.
              </p>
              <Link href="/login"
                className="inline-flex items-center gap-2 text-sm font-medium mt-4"
                style={{ color: 'var(--accent)' }}>
                <ArrowLeft className="w-4 h-4" /> Back to sign in
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-lg font-semibold" style={{ color: 'var(--t-text)' }}>Forgot your password?</h2>
                <p className="text-sm mt-1" style={{ color: 'var(--t-text-secondary)' }}>
                  Enter your school email and we'll send you a reset link.
                </p>
              </div>

              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-lg px-3 py-2.5 mb-4 text-sm"
                  style={{ background: 'var(--sem-danger-bg)', color: 'var(--sem-danger-text)' }}>
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--t-text)' }}>
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'var(--t-text-muted)' }} />
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@cps.edu"
                      className="w-full pl-10 pr-3 py-2.5 rounded-lg text-sm outline-none transition-colors"
                      style={{ background: 'var(--t-input-bg, var(--t-bg))', border: '1.5px solid var(--t-border)', color: 'var(--t-text)' }}
                      onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                      onBlur={e => (e.target.style.borderColor = 'var(--t-border)')}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || !email.trim()}
                  className="w-full py-2.5 rounded-lg text-white font-semibold text-sm transition-opacity flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{ background: 'var(--accent)' }}>
                  {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  {loading ? 'Sending…' : 'Send reset link'}
                </button>
              </form>

              <div className="mt-6 text-center">
                <Link href="/login"
                  className="inline-flex items-center gap-1.5 text-sm font-medium"
                  style={{ color: 'var(--accent)' }}>
                  <ArrowLeft className="w-4 h-4" /> Back to sign in
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
