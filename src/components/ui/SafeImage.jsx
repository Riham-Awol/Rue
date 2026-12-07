'use client';
import Image from 'next/image';
import { useState } from 'react';
import { Film, User } from 'lucide-react';
import { cn } from '@/lib/utils';

/** next/image with a graceful placeholder instead of broken image icons. */
export default function SafeImage({ src, alt, className, fallback = 'film', fill = true, sizes, priority, ...rest }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    const Icon = fallback === 'person' ? User : Film;
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex h-full w-full items-center justify-center bg-gradient-to-br from-vault-card to-vault-surface text-vault-muted/40',
          fill && 'absolute inset-0',
          className,
        )}
      >
        <Icon className="h-1/4 max-h-12 w-1/4 max-w-12" strokeWidth={1.25} />
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill={fill}
      sizes={sizes}
      priority={priority}
      className={className}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
