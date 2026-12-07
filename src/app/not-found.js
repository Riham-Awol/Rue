import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-vault flex min-h-[75vh] flex-col items-center justify-center pt-24 text-center">
      <p className="font-display text-[120px] leading-none text-vault-accent">404</p>
      <h1 className="mt-2 text-2xl font-bold">This reel is missing</h1>
      <p className="mt-2 text-vault-muted">The title or page you&apos;re looking for isn&apos;t in the vault.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="btn-primary">
          Back home
        </Link>
        <Link href="/search" className="btn-secondary">
          Search
        </Link>
      </div>
    </div>
  );
}
