'use client';

import { useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { GraduationCap, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';

// Demo credentials helper — only rendered in demo mode
const DEMO_ACCOUNTS = [
  { role: 'Student',  email: 'student@cps.edu',  password: 'demo' },
  { role: 'Teacher',  email: 'teacher@cps.edu',  password: 'demo' },
  { role: 'Admin',    email: 'admin@cps.edu',     password: 'demo' },
  { role: 'Parent',   email: 'parent@cps.edu',    password: 'demo' },
];

const ROLE_REDIRECT: Record<string, string> = {
  student:      '/student',
  teacher:      '/teacher',
  school_admin: '/teacher',
  super_admin:  '/teacher',
  parent:       '/parent',
  counselor:    '/student',
};

export default function LoginPage() {
  const router       = useRouter();
  const params       = useSearchParams();
  const redirectPath = params.get('redirect') ?? '/student';

  const [email,     setEmail]     = useState('');
  const [password,  setPassword]  = useState('');
  const [showPw,    setShowPw]    = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json() as { ok?: boolean; error?: string; user?: { roles: string[] } };

      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Login failed. Please try again.');
        setLoading(false);
        return;
      }

      // Route to role-appropriate dashboard
      const role = data.user?.roles?.[0] ?? 'student';
      const dest = ROLE_REDIRECT[role] ?? redirectPath;
      router.push(dest);
      router.refresh();
    } catch {
      setError('Network error. Please check your connection.');
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    emailRef.current?.focus();
  }

  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true' ||
                 process.env.NODE_ENV === 'development';

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--t-bg)' }}
    >
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, #003087 0%, #0047bd 100%)' }}
          >
            <GraduationCap className="w-8 h-8 text-white" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>
            ConnectED
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--t-text-secondary)' }}>
            Chicago Public Schools
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl p-8 shadow-lg"
          style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}
        >
          <h2 className="text-lg font-semibold mb-6" style={{ color: 'var(--t-text)' }}>
            Sign in to your account
          </h2>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg px-3 py-2.5 mb-4 text-sm"
              style={{ background: 'var(--sem-danger-bg)', color: 'var(--sem-danger-text)' }}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium mb-1.5"
                style={{ color: 'var(--t-text)' }}
              >
                Email address
              </label>
              <input
                ref={emailRef}
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg text-sm outline-none transition-colors"
                style={{
                  background: 'var(--t-input-bg, var(--t-bg))',
                  border: '1.5px solid var(--t-border)',
                  color: 'var(--t-text)',
                }}
                onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                onBlur={e => (e.target.style.borderColor = 'var(--t-border)')}
                placeholder="you@cps.edu"
                aria-describedby={error ? 'login-error' : undefined}
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium mb-1.5"
                style={{ color: 'var(--t-text)' }}
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-3 py-2.5 pr-10 rounded-lg text-sm outline-none transition-colors"
                  style={{
                    background: 'var(--t-input-bg, var(--t-bg))',
                    border: '1.5px solid var(--t-border)',
                    color: 'var(--t-text)',
                  }}
                  onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                  onBlur={e => (e.target.style.borderColor = 'var(--t-border)')}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--t-text-secondary)' }}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw
                    ? <EyeOff className="w-4 h-4" aria-hidden="true" />
                    : <Eye    className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end">
              <a
                href="/forgot-password"
                className="text-xs font-medium"
                style={{ color: 'var(--accent)' }}
              >
                Forgot password?
              </a>
            </div>

            <button
              type="submit"
              disabled={loading || !email || !password}
              className="w-full py-2.5 rounded-lg text-white font-semibold text-sm transition-opacity flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: 'var(--accent)' }}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        {/* Demo accounts panel */}
        {isDemo && (
          <div
            className="mt-4 rounded-2xl p-5"
            style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}
          >
            <p className="text-xs font-semibold mb-3" style={{ color: 'var(--t-text-secondary)' }}>
              DEMO ACCOUNTS
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map(({ role, email: dEmail, password: dPw }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => fillDemo(dEmail, dPw)}
                  className="px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors"
                  style={{
                    background: 'var(--t-bg)',
                    border: '1px solid var(--t-border)',
                    color: 'var(--t-text)',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-surface-hover, var(--t-border))')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'var(--t-bg)')}
                >
                  <span className="block font-semibold" style={{ color: 'var(--accent)' }}>{role}</span>
                  <span style={{ color: 'var(--t-text-secondary)' }}>{dEmail}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] mt-2" style={{ color: 'var(--t-text-secondary)' }}>
              Password: <code className="font-mono">demo</code> for all accounts
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
