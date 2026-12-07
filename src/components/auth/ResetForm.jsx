'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import Field from './Field';
import { api } from '@/lib/utils';

export default function ResetForm() {
  const token = useSearchParams().get('token') || '';
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!/^[a-f0-9]{64}$/.test(token)) {
    return (
      <p className="text-center text-sm text-vault-muted">
        This reset link is invalid.{' '}
        <Link href="/forgot-password" className="text-white underline">
          Request a new one
        </Link>
        .
      </p>
    );
  }

  const onSubmit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (form.get('password') !== form.get('confirm')) {
      setErrors({ confirm: 'Passwords do not match' });
      return;
    }
    setErrors({});
    setError(null);
    setLoading(true);
    try {
      await api('/api/auth/reset-password', { method: 'POST', body: { token, password: form.get('password') } });
      window.location.assign('/login?reset=1');
    } catch (err) {
      setLoading(false);
      if (err.details?.fields?.password) setErrors({ password: err.details.fields.password });
      else setError(err.message);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <p role="alert" className="rounded-md bg-vault-accent/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      <Field id="password" name="password" type="password" label="New password" autoComplete="new-password" required error={errors.password} />
      <Field id="confirm" name="confirm" type="password" label="Confirm new password" autoComplete="new-password" required error={errors.confirm} />
      <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
        {loading && <Loader2 className="h-4 w-4 animate-spin" />} Update password
      </button>
    </form>
  );
}
