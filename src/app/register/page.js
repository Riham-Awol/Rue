import Link from 'next/link';
import { redirect } from 'next/navigation';
import AuthShell from '@/components/auth/AuthShell';
import RegisterForm from '@/components/auth/RegisterForm';
import { auth } from '@/auth';

export const metadata = { title: 'Create account' };

export default async function RegisterPage() {
  if ((await auth())?.user) redirect('/');
  return (
    <AuthShell
      title="Create your vault"
      subtitle="Watchlists, favorites and recommendations — free"
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-white hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
