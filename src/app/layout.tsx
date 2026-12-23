import type { Metadata, Viewport } from "next";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/poppins/800.css";
import "./globals.css";
import { HorsLigne } from "@/components/ui";
import { EnregistrerSW } from "@/components/sw";
import { SynchroAuto } from "@/components/synchro";
import { NavGlobale } from "@/components/nav-globale";

export const metadata: Metadata = {
  title: "ServiLink, votre facture en un clic",
  description: "Dictez votre devis, envoyez-le sur WhatsApp, suivez vos paiements.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
  appleWebApp: { capable: true, title: "ServiLink", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#2457C5",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <div className="app">
          <HorsLigne />
          {children}
          <NavGlobale />
        </div>
        <EnregistrerSW />
        <SynchroAuto />
      </body>
    </html>
  );
}
