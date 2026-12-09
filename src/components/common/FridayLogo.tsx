import { cn } from '@/utils/cn';

interface FridayLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export function FridayLogo({
  size = 'md',
  showWordmark = true,
  className,
}: FridayLogoProps) {
  const iconSize =
    size === 'sm' ? 'h-7 w-7 rounded-lg' : size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-8 w-8 rounded-xl';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center border border-primary/30 bg-gradient-to-br from-primary/20 via-surface to-surface shadow-sm',
          iconSize,
        )}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className={cn(size === 'lg' ? 'h-6 w-6' : 'h-4 w-4')}
          aria-hidden="true"
        >
          <path
            d="M8 6H24V10.5H13V14.5H21.5V19H13V26H8V6Z"
            fill="url(#fridayLogoGrad)"
          />
          <circle cx="22.5" cy="23.5" r="2.5" fill="#A78BFA" />
          <defs>
            <linearGradient
              id="fridayLogoGrad"
              x1="8"
              y1="6"
              x2="24"
              y2="26"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#A78BFA" />
              <stop offset="1" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              'font-semibold tracking-tight text-foreground',
              size === 'lg' ? 'text-xl' : 'text-sm',
            )}
          >
            FRIDAY
          </span>
        </div>
      )}
    </div>
  );
}
