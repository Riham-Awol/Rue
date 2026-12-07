'use client';
import { useState } from 'react';
import { Loader2, MailCheck } from 'lucide-react';
import Field from './Field';
import { api } from '@/lib/utils';

export default function ForgotForm() {
  const [state, setState] = useState({ loading: false, done: null, error: null });
  const onSubmit = async (e) => {
    e.preventDefault();
    setState({ loading: true, done: null, error: null });
    try {
      const { data } = await api('/api/auth/forgot-password', { method: 'POST', body: { email: new FormData(e.currentTarget).get('email') } });
      setState({ loading: false, done: data.message, error: null });
    } catch (err) {
      setState({ loading: false, done: null, error: err.message });
    }
  };
  if (state.done) {
    return (
      <div className="text-center">
        <MailCheck className="mx-auto h-10 w-10 text-emerald-400" />
        <p className="mt-3 text-sm text-white/85">{state.done}</p>
        <p className="mt-1 text-xs text-vault-muted">The link expires in 1 hour.</p>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {state.error && <p role="alert" className="rounded-md bg-vault-accent/10 px-3 py-2 text-sm text-red-300">{state.error}</p>}
      <Field id="email" name="email" type="email" label="E-mail" autoComplete="email" required />
      <button type="submit" className="btn-primary w-full py-3" disabled={state.loading}>
        {state.loading && <Loader2 className="h-4 w-4 animate-spin" />} Send reset link
      </button>
    </form>
  );
}
