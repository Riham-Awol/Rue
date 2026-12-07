import Logo from '@/components/layout/Logo';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-28">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(229,9,20,0.25),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(212,175,55,0.12),transparent_50%)]" />
      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-vault-surface/80 p-8 shadow-2xl backdrop-blur-xl">
        <Logo className="mb-6 justify-center" />
        <h1 className="text-center text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-center text-sm text-vault-muted">{subtitle}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-vault-muted">{footer}</div>}
      </div>
    </div>
  );
}
