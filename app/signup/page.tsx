'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GraduationCap, Eye, EyeOff, Loader2, AlertCircle, ChevronDown } from 'lucide-react';

const ROLE_OPTIONS = [
  { value: 'student',      label: 'Student' },
  { value: 'teacher',      label: 'Teacher' },
  { value: 'parent',       label: 'Parent / Guardian' },
];

export default function SignupPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '', role: 'student', schoolCode: '',
  });
  const [showPw,  setShowPw]  = useState(false);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  function update(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }));
    setError(null);
  }

  const strong = form.password.length >= 8;
  const valid  = form.firstName.trim() && form.lastName.trim() && form.email.trim() && strong && form.schoolCode.trim();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setError(null);
    setLoading(true);
    try {
      const res  = await fetch('/api/auth/signup', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          firstName:  form.firstName.trim(),
          lastName:   form.lastName.trim(),
          email:      form.email.trim().toLowerCase(),
          password:   form.password,
          role:       form.role,
          schoolCode: form.schoolCode.trim().toUpperCase(),
        }),
      });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Registration failed. Please try again.');
        return;
      }
      router.push('/login?registered=1');
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    background: 'var(--t-input-bg, var(--t-bg))',
    border: '1.5px solid var(--t-border)',
    color: 'var(--t-text)',
  };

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
          <h2 className="text-lg font-semibold mb-6" style={{ color: 'var(--t-text)' }}>Create your account</h2>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg px-3 py-2.5 mb-4 text-sm"
              style={{ background: 'var(--sem-danger-bg)', color: 'var(--sem-danger-text)' }}>
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="firstName" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--t-text)' }}>First name</label>
                <input id="firstName" type="text" autoComplete="given-name" required
                  value={form.firstName} onChange={e => update('firstName', e.target.value)}
                  placeholder="Jordan"
                  className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
                  style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                  onBlur={e => (e.target.style.borderColor = 'var(--t-border)')} />
              </div>
              <div>
                <label htmlFor="lastName" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--t-text)' }}>Last name</label>
                <input id="lastName" type="text" autoComplete="family-name" required
                  value={form.lastName} onChange={e => update('lastName', e.target.value)}
                  placeholder="Williams"
                  className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
                  style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                  onBlur={e => (e.target.style.borderColor = 'var(--t-border)')} />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--t-text)' }}>School email</label>
              <input id="email" type="email" autoComplete="email" required
                value={form.email} onChange={e => update('email', e.target.value)}
                placeholder="you@cps.edu"
                className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
                style={inputStyle}
                onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                onBlur={e => (e.target.style.borderColor = 'var(--t-border)')} />
            </div>

            <div>
              <label htmlFor="role" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--t-text)' }}>I am a…</label>
              <div className="relative">
                <select id="role" value={form.role} onChange={e => update('role', e.target.value)}
                  className="w-full appearance-none px-3 py-2.5 rounded-lg text-sm outline-none"
                  style={inputStyle}
                  onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent)')}
                  onBlur={e => (e.currentTarget.style.borderColor = 'var(--t-border)')}>
                  {ROLE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'var(--t-text-muted)' }} />
              </div>
            </div>

            <div>
              <label htmlFor="schoolCode" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--t-text)' }}>School code</label>
              <input id="schoolCode" type="text" required
                value={form.schoolCode} onChange={e => update('schoolCode', e.target.value)}
                placeholder="e.g. CPS001"
                className="w-full px-3 py-2.5 rounded-lg text-sm outline-none uppercase"
                style={inputStyle}
                onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                onBlur={e => (e.target.style.borderColor = 'var(--t-border)')} />
              <p className="text-xs mt-1" style={{ color: 'var(--t-text-muted)' }}>Provided by your school administrator.</p>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--t-text)' }}>Password</label>
              <div className="relative">
                <input id="password" type={showPw ? 'text' : 'password'} autoComplete="new-password" required
                  value={form.password} onChange={e => update('password', e.target.value)}
                  className="w-full px-3 py-2.5 pr-10 rounded-lg text-sm outline-none"
                  style={{ ...inputStyle, borderColor: form.password && !strong ? 'var(--sem-danger-text)' : 'var(--t-border)' }}
                  onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                  onBlur={e => (e.target.style.borderColor = form.password && !strong ? 'var(--sem-danger-text)' : 'var(--t-border)')} />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--t-text-secondary)' }}
                  aria-label={showPw ? 'Hide password' : 'Show password'}>
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {form.password && !strong && (
                <p className="text-xs mt-1" style={{ color: 'var(--sem-danger-text)' }}>At least 8 characters required.</p>
              )}
            </div>

            <button type="submit" disabled={loading || !valid}
              className="w-full py-2.5 rounded-lg text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: 'var(--accent)' }}>
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="text-sm text-center mt-6" style={{ color: 'var(--t-text-secondary)' }}>
            Already have an account?{' '}
            <Link href="/login" className="font-medium" style={{ color: 'var(--accent)' }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
