import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "@/lib/providers/QueryProvider";

export const metadata: Metadata = {
  title: "Santander - AI Search",
  description: "Buscador inteligente de fondos de inversión con IA",
  icons: {
    icon: "/img/santander-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-background-app antialiased">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
