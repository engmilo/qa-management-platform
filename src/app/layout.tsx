import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { LocaleProvider } from "@/lib/i18n";
import { SandboxCursorTour } from "@/components/dashboard/sandbox-cursor-tour";
import { Toaster } from "sonner";
import "./globals.css";
import "./app.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://qa-management-platform.vercel.app"),
  title: "QA Management Platform",
  description:
    "Plan requirements, design test cases, execute runs, track defects, and report quality in one workspace. Explore the private sandbox demo.",
  openGraph: {
    title: "QA Management Platform",
    description:
      "Plan requirements, design test cases, execute runs, track defects, and report quality in one workspace. Explore the private sandbox demo.",
    url: "/",
    siteName: "QA Management Platform",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "QA Management Platform",
    description:
      "Plan requirements, design test cases, execute runs, track defects, and report quality in one workspace. Explore the private sandbox demo.",
  },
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
              
                if (localStorage.getItem('qa_sidebar_collapsed') === '1') {
                  document.documentElement.classList.add('qa-sidebar-collapsed');
                } else {
                  document.documentElement.classList.remove('qa-sidebar-collapsed');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased bg-background text-foreground transition-colors duration-150">
        <ThemeProvider>
          <LocaleProvider>
            <ErrorBoundary><AuthProvider>{children}<SandboxCursorTour /></AuthProvider></ErrorBoundary>
          </LocaleProvider>
        </ThemeProvider>
        <Toaster position="top-right" theme="system" toastOptions={{ className: "!bg-[#0a0d1c]/95 !border !border-white/10 !text-[#f5f6fc] !rounded-xl !shadow-2xl backdrop-blur-xl", style: { marginTop: '4.5rem' } }} />
      </body>
    </html>
  );
}