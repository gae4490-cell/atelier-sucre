import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Polices versionnées dans le dépôt (licence SIL OFL, voir src/app/fonts) : le build ne
// télécharge rien chez Google, ce qui échouait sur Netlify (voir commit 3a68c0b).
const serif = localFont({
  src: "./fonts/playfair-display-latin.woff2",
  weight: "400 900",
  variable: "--font-serif",
  display: "swap",
  fallback: ["Georgia", "serif"],
});
const sans = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  variable: "--font-sans",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});

export const metadata: Metadata = {
  title: { default: "Atelier Sucré", template: "%s · Atelier Sucré" },
  description:
    "Les demandes de gâteaux sur mesure de vos clients, directement depuis votre bio Instagram.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fbf6f1",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}