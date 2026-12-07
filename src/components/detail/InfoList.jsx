import Link from 'next/link';

/** Definition list for facts (director, studio, budget…). Items with no value are skipped. */
export default function InfoList({ rows }) {
  const visible = rows.filter((r) => r.value && (!Array.isArray(r.value) || r.value.length));
  if (!visible.length) return null;
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-1">
      {visible.map((r) => (
        <div key={r.label}>
          <dt className="text-xs font-semibold uppercase tracking-wider text-vault-muted">{r.label}</dt>
          <dd className="mt-1 text-sm text-white/90">
            {Array.isArray(r.value)
              ? r.value.map((v, i) => (
                  <span key={v.id ?? v.name ?? v}>
                    {i > 0 && ', '}
                    {v.href ? (
                      <Link href={v.href} className="hover:text-vault-accent hover:underline">
                        {v.name}
                      </Link>
                    ) : (
                      v.name ?? v
                    )}
                  </span>
                ))
              : r.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
