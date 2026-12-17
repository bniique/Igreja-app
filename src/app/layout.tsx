import type { Metadata, Viewport } from "next";
import { Archivo, Montserrat } from "next/font/google";

import { RegisterServiceWorker } from "@/components/pwa/register-sw";

import "./globals.css";

// Fontes da identidade visual. As artes usam Cy Grotesk (paga, sem licença web);
// no app usamos Archivo larga (eixo wdth = 125) como substituta gratuita nos títulos.
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"] });
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: "AD Belém Jardim Monte Alegre - Setor 06", template: "%s · AD Belém JMA" },
  description: "Gestão, comunicação e projeção da igreja.",
  applicationName: "AD Belém JMA",
  appleWebApp: { capable: true, title: "AD Belém JMA", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#004aad" },
    { media: "(prefers-color-scheme: dark)", color: "#004aad" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${montserrat.variable} ${archivo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
