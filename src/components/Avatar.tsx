import { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  initials: string;
  size?: 'sm' | 'md' | 'lg';
}

export function Avatar({ src, name, initials, size = 'md' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
        ? 'w-12 h-12 text-sm'
        : 'w-9 h-9 text-xs';

  if (!src || failed) {
    return (
      <div
        className={`${dims} rounded-full bg-slate-200 text-slate-700 font-semibold flex items-center justify-center shrink-0 select-none`}
        aria-label={name}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${dims} rounded-full object-cover object-top bg-slate-100 shrink-0`}
    />
  );
}
