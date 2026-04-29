/**
 * UserAvatar — displays a user's avatar image or their initials as a fallback.
 * Sizes: sm (24px) | md (32px) | lg (40px) | xl (64px)
 */

interface Props {
  firstName: string;
  lastName:  string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASS: Record<NonNullable<Props['size']>, string> = {
  sm: 'w-6 h-6 text-[10px]',
  md: 'w-8 h-8 text-xs',
  lg: 'w-10 h-10 text-sm',
  xl: 'w-16 h-16 text-xl',
};

export function UserAvatar({ firstName, lastName, avatarUrl, size = 'md', className = '' }: Props) {
  const initials = `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase();
  const sizeClass = SIZE_CLASS[size];

  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={`${firstName} ${lastName}`}
        className={`${sizeClass} rounded-full object-cover shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center font-bold shrink-0 ${className}`}
      style={{ background: 'var(--accent)', color: '#fff' }}
      aria-label={`${firstName} ${lastName}`}
    >
      {initials}
    </div>
  );
}
