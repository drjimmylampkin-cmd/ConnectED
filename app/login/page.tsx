'use client';

import { useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { GraduationCap, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';

// Demo credentials — only shown in explicit demo mode, never in production
const DEMO_ACCOUNTS = [
  { role: 'Student',  email: 'student@cps.edu',  password: 'demo' },
  { role: 'Teacher',  email: 'teacher@cps.edu',  password: 'demo' },
  { role: 'Admin',    email: 'admin@cps.edu',     password: 'demo' },
  { role: 'Parent',   email: 'parent@cps.edu',    password: 'demo' },
];

const ROLE_REDIRECT: Record<string, string> = {
  student:      '/student',
  teacher:      '/teacher',
  school_admin: '/admin',
  super_admin:  '/admin',
  parent:       '/parent',
  counselor:    '/counselor',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const router       = useRouter();
  const params       = useSearchParams();
  const redirectPath = params.get('redirect') ?? '/student';

  const [email,       setEmail]       = useState('');
  const [password,    setPassword]    = useState('');
  const [showPw,      setShowPw]      = useState(false);
  const [keepSignedIn,setKeepSignedIn]= useState(false);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState<string | null>(null);
  const [emailError,  setEmailError]  = useState<string | null>(null);

  const emailRef    = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  function validateEmail(value: string): boolean {
    if (!value) return true; // empty is ok before blur
    if (!EMAIL_REGEX.test(value)) {
      setEmailError('Please enter a valid email address.');
      return false;
    }
    setEmailError(null);
    return true;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!validateEmail(email)) {
      emailRef.current?.focus();
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          keepSignedIn,
        }),
      });

      const data = await res.json() as { ok?: boolean; error?: string; user?: { roles: string[] } };

      if (!res.ok || !data.ok) {
        const msg = data.error ?? 'Login failed. Please try again.';
        setError(msg);
        setLoading(false);

        // Focus the appropriate field after error
        const isPasswordError = msg.toLowerCase().includes('password') || msg.toLowerCase().includes('incorrect');
        if (isPasswordError) {
          passwordRef.current?.focus();
          passwordRef.current?.select();
        } else {
          emailRef.current?.focus();
          emailRef.current?.select();
        }
        return;
      }

      const role = data.user?.roles?.[0] ?? 'student';
      const dest = ROLE_REDIRECT[role] ?? redirectPath;
      router.push(dest);
      router.refresh();
    } catch {
      setError('Network error. Please check your connection.');
      setLoading(false);
      emailRef.current?.focus();
    }
  }

  function fillDemo(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    setEmailError(null);
    emailRef.current?.focus();
  }

  // Explicit NEXT_PUBLIC_DEMO_MODE flag only — never derived from NODE_ENV
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--t-bg)' }}
    >
      <div className="w-full max-w-md">

        {/* Logo — uses theme-aware gradient variables */}
        <div className="text-center mb-8">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, var(--t-gpa-from, #003087) 0%, var(--t-gpa-to, #0047bd) 100%)' }}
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

        {/* SSO buttons — primary entry points */}
        <div
          className="rounded-2xl p-6 shadow-lg mb-4"
          style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}
        >
          <h2 className="text-lg font-semibold mb-5" style={{ color: 'var(--t-text)' }}>
            Sign in to your account
          </h2>

          <div className="space-y-2 mb-5">
            <button
              type="button"
              className="w-full flex items-center justify-center gap-3 py-2.5 rounded-lg text-sm font-medium transition-colors hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              style={{ border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
              onClick={() => {/* SSO flow — wire to OAuth provider */}}
            >
              {/* Google SVG icon */}
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.16 7.09-10.29 7.09-17.65z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.5-1.45-.79-3-.79-4.59s.29-3.14.79-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              </svg>
              Sign in with Google
            </button>
            <button
              type="button"
              className="w-full flex items-center justify-center gap-3 py-2.5 rounded-lg text-sm font-medium transition-colors hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              style={{ border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
              onClick={() => {/* SSO flow — wire to Microsoft OAuth */}}
            >
              {/* Microsoft SVG icon */}
              <svg width="18" height="18" viewBox="0 0 21 21" aria-hidden="true">
                <rect x="1" y="1" width="9" height="9" fill="#F25022"/>
                <rect x="11" y="1" width="9" height="9" fill="#7FBA00"/>
                <rect x="1" y="11" width="9" height="9" fill="#00A4EF"/>
                <rect x="11" y="11" width="9" height="9" fill="#FFB900"/>
              </svg>
              Sign in with Microsoft
            </button>
          </div>

          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px" style={{ background: 'var(--t-border)' }} />
            <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>or continue with email</span>
            <div className="flex-1 h-px" style={{ background: 'var(--t-border)' }} />
          </div>

          {/* Global error alert */}
          {error && (
            <div
              id="login-error"
              role="alert"
              aria-live="assertive"
              className="flex items-start gap-2 rounded-lg px-3 py-2.5 mb-4 text-sm"
              style={{ background: 'var(--sem-danger-bg)', color: 'var(--sem-danger-text)' }}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Email */}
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
                onChange={e => { setEmail(e.target.value); if (emailError) validateEmail(e.target.value); }}
                onBlur={e => validateEmail(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                style={{
                  background: 'var(--t-input-bg, var(--t-bg))',
                  border: `1.5px solid ${emailError ? 'var(--sem-danger-text)' : 'var(--t-border)'}`,
                  color: 'var(--t-text)',
                }}
                placeholder="you@cps.edu"
                aria-invalid={emailError ? 'true' : 'false'}
                aria-describedby={emailError ? 'email-error' : error ? 'login-error' : undefined}
              />
              {emailError && (
                <p id="email-error" role="alert" className="mt-1 text-xs" style={{ color: 'var(--sem-danger-text)' }}>
                  {emailError}
                </p>
              )}
            </div>

            {/* Password */}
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
                  ref={passwordRef}
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-3 py-2.5 pr-10 rounded-lg text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  style={{
                    background: 'var(--t-input-bg, var(--t-bg))',
                    border: '1.5px solid var(--t-border)',
                    color: 'var(--t-text)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
                  style={{ color: 'var(--t-text-secondary)' }}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw
                    ? <EyeOff className="w-4 h-4" aria-hidden="true" />
                    : <Eye    className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            </div>

            {/* Remember me + Forgot password row */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={e => setKeepSignedIn(e.target.checked)}
                  className="w-4 h-4 rounded accent-[var(--accent)]"
                />
                <span className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                  Keep me signed in
                </span>
              </label>
              <a
                href="/forgot-password"
                className="text-xs font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
                style={{ color: 'var(--accent)' }}
              >
                Forgot password?
              </a>
            </div>

            <button
              type="submit"
              disabled={loading || !email || !password}
              className="w-full py-2.5 rounded-lg text-white font-semibold text-sm transition-opacity flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent)]"
              style={{ background: 'var(--accent)' }}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        {/* Demo accounts — only when NEXT_PUBLIC_DEMO_MODE=true */}
        {isDemo && (
          <div
            className="rounded-2xl p-5"
            style={{
              background: 'var(--t-surface)',
              border: '2px dashed var(--t-border)',
            }}
          >
            <div className="flex items-center gap-2 mb-3">
              <p className="text-xs font-semibold" style={{ color: 'var(--t-text-secondary)' }}>
                DEMO ACCOUNTS
              </p>
              <span
                className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                style={{ background: 'var(--sem-warning-bg)', color: 'var(--sem-warning-text)' }}
              >
                DEV ONLY
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map(({ role, email: dEmail, password: dPw }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => fillDemo(dEmail, dPw)}
                  className="px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  style={{
                    background: 'var(--t-bg)',
                    border: '1px solid var(--t-border)',
                    color: 'var(--t-text)',
                  }}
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
