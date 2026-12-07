import Link from 'next/link';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import AuthShell from '@/components/auth/AuthShell';
import LoginForm from '@/components/auth/LoginForm';
import { auth } from '@/auth';

export const metadata = { title: 'Sign in' };

export default async function LoginPage() {
  if ((await auth())?.user) redirect('/');
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to sync your watchlists and favorites"
      footer={
        <>
          New to CineVault?{' '}
          <Link href="/register" className="font-semibold text-white hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
