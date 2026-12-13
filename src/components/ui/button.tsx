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
  const baseStyles = variant === 'ghost'
    ? 'inline-flex items-center justify-center rounded font-normal transition-colors focus:outline-none disabled:opacity-50 disabled:pointer-events-none'
    : 'inline-flex items-center justify-center rounded font-normal transition-colors focus:outline-none focus:ring-2 focus:ring-qa-primary focus:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none shadow-sm';
  
  const variants = {
    primary: 'bg-qa-primary text-white hover:bg-qa-primaryHover active:bg-qa-primaryActive',
    secondary: 'bg-qa-cardBg dark:bg-qa-cardBgDark border border-qa-border dark:border-qa-borderDark text-qa-textMuted hover:bg-slate-50 dark:hover:bg-white/5 hover:text-qa-textTitle',
    outline: 'bg-transparent border border-qa-border dark:border-qa-borderDark text-qa-textMuted hover:bg-slate-50 dark:hover:bg-white/5 hover:text-qa-textTitle',
    danger: 'bg-red-600 text-white hover:bg-red-700 active:bg-red-800',
    ghost: 'bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white shadow-none border-0',
  };
  
  const sizes = {
    sm: 'h-8 px-3 text-xs lg:text-[13px] lg:leading-5 lg:tracking-normal lg:font-normal',
    md: 'h-9 px-4 text-xs lg:text-[13px] lg:leading-5 lg:tracking-normal lg:font-normal',
    lg: 'h-11 px-5 text-sm lg:text-[13px] lg:leading-5 lg:tracking-normal lg:font-normal',
  };
  
  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      {...props}
    />
  );
}