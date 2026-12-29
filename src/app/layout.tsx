import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./globals.css";
import "./welcome.css";
import "./play.css";

export const metadata: Metadata = {
  title: "Rotina Divertida — Sua rotina, sua aventura!",
  description: "Escolha seu personagem, complete suas missões e acompanhe a evolução da sua semana.",
  applicationName: "Rotina Divertida",
  referrer: "no-referrer",
  appleWebApp: { capable: true, title: "Rotina", statusBarStyle: "default" },
  icons: { icon: "/rotina-192.png", apple: "/rotina-180.png" },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f4f1ff",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><body className="min-h-dvh antialiased">{children}</body></html>;
}
