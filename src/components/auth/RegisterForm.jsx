'use client';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { Loader2 } from 'lucide-react';
import Field from './Field';
import { api } from '@/lib/utils';

export default function RegisterForm() {
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setFormError(null);
    const form = new FormData(e.currentTarget);
    const body = { displayName: form.get('displayName'), email: form.get('email'), password: form.get('password') };
    if (body.password !== form.get('confirm')) {
      setErrors({ confirm: 'Passwords do not match' });
      return;
    }
    setLoading(true);
    try {
      await api('/api/auth/register', { method: 'POST', body });
      const res = await signIn('credentials', { email: body.email, password: body.password, redirect: false });
      window.location.assign(res?.error ? '/login?registered=1' : '/profile?welcome=1');
    } catch (err) {
      setLoading(false);
      if (err.details?.fields) setErrors(err.details.fields);
      else setFormError(err.message);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {formError && (
        <p role="alert" className="rounded-md bg-vault-accent/10 px-3 py-2 text-sm text-red-300">
          {formError}
        </p>
      )}
      <Field id="displayName" name="displayName" label="Display name" autoComplete="nickname" required minLength={2} maxLength={60} error={errors.displayName} />
      <Field id="email" name="email" type="email" label="E-mail" autoComplete="email" required error={errors.email} />
      <Field id="password" name="password" type="password" label="Password" autoComplete="new-password" required minLength={8} error={errors.password} />
      <Field id="confirm" name="confirm" type="password" label="Confirm password" autoComplete="new-password" required error={errors.confirm} />
      <p className="text-xs text-vault-muted">At least 8 characters, including a letter and a number.</p>
      <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
        {loading && <Loader2 className="h-4 w-4 animate-spin" />} Create account
      </button>
    </form>
  );
}
