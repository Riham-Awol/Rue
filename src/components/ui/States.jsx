import Link from 'next/link';
import { AlertTriangle, Inbox, KeyRound } from 'lucide-react';
import { cn } from '@/lib/utils';

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center', className)}>
      <div className="mb-4 rounded-full bg-white/5 p-4">
        <Icon className="h-8 w-8 text-vault-muted" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-vault-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, action, className }) {
  return (
    <div role="alert" className={cn('flex items-start gap-3 rounded-xl border border-vault-accent/30 bg-vault-accent/5 p-4 text-sm', className)}>
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-vault-accent" />
      <div>
        <p className="font-semibold">{title}</p>
        {message && <p className="mt-1 text-vault-muted">{message}</p>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

export function SetupNotice({ provider = 'TMDB' }) {
  return (
    <div className="container-vault flex min-h-[70vh] items-center justify-center pt-24">
      <div className="card max-w-xl p-8 text-center">
        <div className="mx-auto mb-4 w-fit rounded-full bg-vault-gold/10 p-4">
          <KeyRound className="h-8 w-8 text-vault-gold" />
        </div>
        <h1 className="text-2xl font-bold">Connect {provider} to open the vault</h1>
        <p className="mt-3 text-sm text-vault-muted">
          CineVault loads its catalog live from {provider}. Add <code className="text-white">TMDB_READ_ACCESS_TOKEN</code> (or{' '}
          <code className="text-white">TMDB_API_KEY</code>) to the server environment and restart. Keys stay on the server and are
          never sent to the browser.
        </p>
        <Link href="https://www.themoviedb.org/settings/api" target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">
          Get a free TMDB key
        </Link>
      </div>
    </div>
  );
}
