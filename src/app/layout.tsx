import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Toaster } from "sonner";
import "./globals.css";
import "./app.css";

export const metadata: Metadata = {
  title: "QA Management Platform",
  description: "Modern SaaS platform for software testing lifecycle management",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem('qa_theme');
                if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased bg-background text-foreground transition-colors duration-150">
        <ThemeProvider>
          <ErrorBoundary><AuthProvider>{children}</AuthProvider></ErrorBoundary>
        </ThemeProvider>
        <Toaster position="top-right" theme="system" toastOptions={{ className: "!bg-white dark:!bg-[#111726] !border !border-[#e6e9f0] dark:!border-[#1f293d] !text-slate-900 dark:!text-[#e8ecf5] !rounded-xl !shadow-lg", style: { marginTop: '72px' } }} />
      </body>
    </html>
  );
}