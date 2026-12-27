'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export function DemoLoginButton({ label, className, style }: {
  label: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDemoLogin() {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/sandbox-login', { method: 'POST' });
      if (!res.ok) throw new Error('demo login failed');
      router.replace('/dashboard');
      router.refresh();
    } catch {
      toast.error('Demo is temporarily unavailable. Please try again in a moment.');
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDemoLogin}
      disabled={loading}
      aria-busy={loading}
      className={className}
      style={style}
    >
      {loading ? (
        <>
          <Loader2 aria-hidden="true" className="animate-spin" />
          <span>{label}</span>
        </>
      ) : (
        <>
          <span>{label}</span>
          <ArrowRight aria-hidden="true" />
        </>
      )}
    </button>
  );
}
