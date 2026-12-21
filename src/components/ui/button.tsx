import { cn } from '@/lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: ButtonProps) {
  const baseStyles = 'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-accent-ring)] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap';

  const variants = {
    primary: 'bg-gradient-to-br from-[#6065f0] to-[#7a5af8] text-white border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_24px_-14px_rgba(91,92,240,0.85)] hover:brightness-110',
    secondary: 'bg-[var(--app-surface)] border border-[var(--app-border-strong)] text-[var(--app-text-2)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]',
    outline: 'bg-transparent border border-[var(--app-border-strong)] text-[var(--app-text-2)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]',
    danger: 'bg-[var(--app-danger)] text-white hover:bg-[var(--app-danger-hover)] border border-[var(--app-danger)]',
    ghost: 'bg-transparent text-[var(--app-text-2)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]',
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-9 px-3.5 text-[0.8125rem]',
    lg: 'h-10 px-4 text-[0.8125rem]',
  };

  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      {...props}
    />
  );
}
