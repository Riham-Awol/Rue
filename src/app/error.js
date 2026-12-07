'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container-vault flex min-h-[70vh] flex-col items-center justify-center pt-24 text-center">
      <AlertTriangle className="h-12 w-12 text-vault-accent" />
      <h1 className="mt-4 text-3xl font-bold">Scene interrupted</h1>
      <p className="mt-2 max-w-md text-vault-muted">Something went wrong loading this page. The movie service may be temporarily unavailable.</p>
      <div className="mt-6 flex gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/" className="btn-secondary">
          Go home
        </Link>
      </div>
    </div>
  );
}
