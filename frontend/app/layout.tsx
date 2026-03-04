import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "@/lib/providers/QueryProvider";
import { AuthProvider } from "@/lib/providers/AuthProvider";
import { brandConfig, brandToCSSVars, cssVarsToString } from "@/lib/brand";
import { BrandProvider } from "@/lib/brand";
import { LogoRegistryProvider } from "@/lib/logo-registry";

const defaultCssVars = cssVarsToString(brandToCSSVars(brandConfig));

export const metadata: Metadata = {
  title: brandConfig.metadata.title,
  description: brandConfig.metadata.description,
  // Favicon is managed dynamically by BrandProvider — do NOT set icons here
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={brandConfig.metadata.locale}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: `:root { ${defaultCssVars} }` }} />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('gptadvisor-theme');if(t==='dark'||(t==null&&window.matchMedia('(prefers-color-scheme:dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})()`,
          }}
        />
        {/* Favicon is created dynamically by BrandProvider — no static fallback so crashed tabs show the browser default icon instead of a stale brand icon */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link id="dynamic-google-fonts" href={brandConfig.fonts.googleFontsUrl} rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-background-app antialiased">
        <BrandProvider defaultBrandId={brandConfig.id}>
          <LogoRegistryProvider>
            <QueryProvider>
              <AuthProvider>{children}</AuthProvider>
            </QueryProvider>
          </LogoRegistryProvider>
        </BrandProvider>
      </body>
    </html>
  );
}
