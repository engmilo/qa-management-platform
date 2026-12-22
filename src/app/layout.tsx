import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { LocaleProvider } from "@/lib/i18n";
import { Toaster } from "sonner";
import "./globals.css";
import "./app.css";

const appSans = Inter({
  subsets: ["latin"],
  variable: "--font-app-sans",
  display: "swap",
});

const appDisplay = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-app-display",
  display: "swap",
});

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
                if (theme !== 'light') {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className={`${appSans.variable} ${appDisplay.variable} font-sans antialiased bg-background text-foreground transition-colors duration-150`}>
        <ThemeProvider>
          <LocaleProvider>
            <ErrorBoundary><AuthProvider>{children}</AuthProvider></ErrorBoundary>
          </LocaleProvider>
        </ThemeProvider>
        <Toaster position="top-right" theme="system" toastOptions={{ className: "!bg-[#0a0d1c]/95 !border !border-white/10 !text-[#f5f6fc] !rounded-xl !shadow-2xl backdrop-blur-xl", style: { marginTop: '4.5rem' } }} />
      </body>
    </html>
  );
}