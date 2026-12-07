import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/components/ui/Toast";
import { CustomizationProvider } from "@/context/CustomizationContext";
import { AppShell } from "@/components/shared/AppShell";

export const metadata: Metadata = {
  title: "Kala — Your Private Space, Together",
  description: "Aplikasi web privat dan aman eksklusif untuk pasangan.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Kala",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/icons/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/icon.svg" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var c = JSON.parse(localStorage.getItem('kala_customization') || '{}');
                if (c.themeColor && c.themeColor.primary) {
                  var r = document.documentElement;
                  r.style.setProperty('--color-primary', c.themeColor.primary);
                  if (c.themeColor.hover) r.style.setProperty('--color-primary-hover', c.themeColor.hover);
                  if (c.themeColor.light) r.style.setProperty('--color-primary-light', c.themeColor.light);
                  if (c.themeColor.secondary) r.style.setProperty('--color-secondary', c.themeColor.secondary);
                  if (c.themeColor.accent) r.style.setProperty('--color-accent', c.themeColor.accent);
                }
                if (c.bgMode === 'dark') {
                  document.documentElement.classList.add('dark');
                  document.documentElement.style.setProperty('--color-background', '#0F172A');
                  document.documentElement.style.setProperty('--color-surface', '#1E293B');
                  document.documentElement.style.setProperty('--color-surface-solid', '#1E293B');
                  document.documentElement.style.setProperty('--color-surface-muted', '#334155');
                  document.documentElement.style.setProperty('--color-text', '#F8FAFC');
                  document.documentElement.style.setProperty('--color-text-light', '#94A3B8');
                  document.documentElement.style.setProperty('--color-border', '#334155');
                } else if (c.bgMode === 'image' && c.customBgImage) {
                  document.documentElement.style.setProperty('--color-background', 'transparent');
                  if (c.isWallpaperDark) {
                    document.documentElement.classList.add('dark');
                    document.documentElement.style.setProperty('--color-surface', 'rgba(15, 23, 42, 0.75)');
                    document.documentElement.style.setProperty('--color-surface-solid', '#1E293B');
                    document.documentElement.style.setProperty('--color-surface-muted', 'rgba(30, 41, 59, 0.65)');
                    document.documentElement.style.setProperty('--color-text', '#F8FAFC');
                    document.documentElement.style.setProperty('--color-text-light', '#94A3B8');
                    document.documentElement.style.setProperty('--color-border', 'rgba(255, 255, 255, 0.12)');
                  } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.style.setProperty('--color-surface', 'rgba(255, 255, 255, 0.78)');
                    document.documentElement.style.setProperty('--color-surface-solid', '#FFFFFF');
                    document.documentElement.style.setProperty('--color-surface-muted', 'rgba(241, 245, 249, 0.72)');
                    document.documentElement.style.setProperty('--color-text', '#0F172A');
                    document.documentElement.style.setProperty('--color-text-light', '#475569');
                    document.documentElement.style.setProperty('--color-border', 'rgba(255, 255, 255, 0.45)');
                  }
                }
                if (c.appName) {
                  document.title = c.appName + (c.tagline ? ' — ' + c.tagline : '');
                }
                var tc = (c.themeColor && c.themeColor.primary) ? c.themeColor.primary : '#6B46C1';
                var metas = document.querySelectorAll('meta[name="theme-color"]');
                for (var i = 0; i < metas.length; i++) { metas[i].remove(); }
                var m = document.createElement('meta');
                m.setAttribute('name', 'theme-color');
                m.setAttribute('content', tc);
                document.head.appendChild(m);
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="font-sans min-h-screen bg-background text-appText antialiased">
        <ToastProvider>
          <CustomizationProvider>
            <AuthProvider>
              <AppShell>{children}</AppShell>
            </AuthProvider>
          </CustomizationProvider>
        </ToastProvider>
      </body>
    </html>
  );
}

