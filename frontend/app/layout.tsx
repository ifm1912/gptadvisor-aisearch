import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GPTadvisor - AI Search",
  description: "Buscador inteligente de fondos de inversión con IA",
  icons: {
    icon: "/img/Logo square.png",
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
        {children}
      </body>
    </html>
  );
}
