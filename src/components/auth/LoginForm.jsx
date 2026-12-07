'use client';
import Link from 'next/link';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import Field from './Field';

export default function LoginForm() {
  const sp = useSearchParams();
  const raw = sp.get('callbackUrl') || '/';
  const callbackUrl = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/';
  const [error, setError] = useState(sp.get('registered') ? null : null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await signIn('credentials', {
      email: form.get('email'),
      password: form.get('password'),
      redirect: false,
    });
    if (res?.error) {
      setLoading(false);
      setError('Incorrect e-mail or password.');
      return;
    }
    // full navigation so server components pick up the new session
    window.location.assign(callbackUrl);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {sp.get('registered') && <p className="rounded-md bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">Account created. Sign in to continue.</p>}
      {sp.get('reset') && <p className="rounded-md bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">Password updated. Sign in with your new password.</p>}
      {error && (
        <p role="alert" className="rounded-md bg-vault-accent/10 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}
      <Field id="email" name="email" type="email" label="E-mail" autoComplete="email" required />
      <Field id="password" name="password" type="password" label="Password" autoComplete="current-password" required />
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-xs text-vault-muted hover:text-white">
          Forgot password?
        </Link>
      </div>
      <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
        {loading && <Loader2 className="h-4 w-4 animate-spin" />} Sign In
      </button>
    </form>
  );
}
