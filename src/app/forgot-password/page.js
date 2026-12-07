import Link from 'next/link';
import AuthShell from '@/components/auth/AuthShell';
import ForgotForm from '@/components/auth/ForgotForm';

export const metadata = { title: 'Forgot password' };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      subtitle="We'll e-mail you a secure reset link"
      footer={
        <Link href="/login" className="text-white hover:underline">
          Back to sign in
        </Link>
      }
    >
      <ForgotForm />
    </AuthShell>
  );
}
