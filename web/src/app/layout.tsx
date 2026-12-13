import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DSME Santé Sénégal · Aide à la décision",
  description:
    "Suivi épidémiologique régional au Sénégal : cartographie sanitaire, analyse des indicateurs et simulation du risque de létalité.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
