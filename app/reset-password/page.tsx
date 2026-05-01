'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { GraduationCap, Eye, EyeOff, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

export default function ResetPasswordPage() {
  const router  = useRouter();
  const params  = useSearchParams();
  const token   = params.get('token') ?? '';

  const [password,  setPassword]  = useState('');
  const [confirm,   setConfirm]   = useState('');
  const [showPw,    setShowPw]    = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [done,      setDone]      = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  const passwordsMatch = password === confirm;
  const strong = password.length >= 8;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordsMatch || !strong || !token) return;
    setError(null);
    setLoading(true);
    try {
      const res  = await fetch('/api/auth/reset-password', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ token, password }),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Failed to reset password. The link may have expired.');
        return;
      }
      setDone(true);
      setTimeout(() => router.push('/login'), 3000);
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--t-bg)' }}>
        <div className="text-center space-y-4 max-w-sm">
          <AlertCircle className="w-12 h-12 mx-auto" style={{ color: 'var(--sem-danger-text)' }} />
          <h2 className="text-lg font-semibold" style={{ color: 'var(--t-text)' }}>Invalid reset link</h2>
          <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
            This password reset link is missing a token. Request a new one.
          </p>
          <Link href="/forgot-password" className="inline-block text-sm font-medium" style={{ color: 'var(--accent)' }}>
            Request new link
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--t-bg)' }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, var(--t-gpa-from), var(--t-gpa-to))' }}>
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>ConnectED</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--t-text-secondary)' }}>Chicago Public Schools</p>
        </div>

        <div className="rounded-2xl p-8 shadow-lg" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
          {done ? (
            <div className="text-center space-y-4">
              <CheckCircle className="w-12 h-12 mx-auto" style={{ color: 'var(--sem-success-text)' }} />
              <h2 className="text-lg font-semibold" style={{ color: 'var(--t-text)' }}>Password updated</h2>
              <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                Your password has been reset. Redirecting to sign in…
              </p>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-lg font-semibold" style={{ color: 'var(--t-text)' }}>Set a new password</h2>
                <p className="text-sm mt-1" style={{ color: 'var(--t-text-secondary)' }}>
                  Choose a strong password — at least 8 characters.
                </p>
              </div>

              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-lg px-3 py-2.5 mb-4 text-sm"
                  style={{ background: 'var(--sem-danger-bg)', color: 'var(--sem-danger-text)' }}>
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label htmlFor="password" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--t-text)' }}>
                    New password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full px-3 py-2.5 pr-10 rounded-lg text-sm outline-none transition-colors"
                      style={{ background: 'var(--t-input-bg, var(--t-bg))', border: `1.5px solid ${password && !strong ? 'var(--sem-danger-text)' : 'var(--t-border)'}`, color: 'var(--t-text)' }}
                      onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                      onBlur={e => (e.target.style.borderColor = password && !strong ? 'var(--sem-danger-text)' : 'var(--t-border)')}
                    />
                    <button type="button" onClick={() => setShowPw(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--t-text-secondary)' }}
                      aria-label={showPw ? 'Hide password' : 'Show password'}>
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {password && !strong && (
                    <p className="text-xs mt-1" style={{ color: 'var(--sem-danger-text)' }}>At least 8 characters required.</p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirm" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--t-text)' }}>
                    Confirm password
                  </label>
                  <input
                    id="confirm"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg text-sm outline-none transition-colors"
                    style={{ background: 'var(--t-input-bg, var(--t-bg))', border: `1.5px solid ${confirm && !passwordsMatch ? 'var(--sem-danger-text)' : 'var(--t-border)'}`, color: 'var(--t-text)' }}
                    onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                    onBlur={e => (e.target.style.borderColor = confirm && !passwordsMatch ? 'var(--sem-danger-text)' : 'var(--t-border)')}
                  />
                  {confirm && !passwordsMatch && (
                    <p className="text-xs mt-1" style={{ color: 'var(--sem-danger-text)' }}>Passwords do not match.</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || !strong || !passwordsMatch}
                  className="w-full py-2.5 rounded-lg text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{ background: 'var(--accent)' }}>
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loading ? 'Updating…' : 'Set new password'}
                </button>
              </form>

              <div className="mt-6 text-center">
                <Link href="/login" className="text-sm font-medium" style={{ color: 'var(--accent)' }}>
                  Back to sign in
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
