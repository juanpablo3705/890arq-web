import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildGlobalStudioSchema, ROOT_METADATA } from "@/lib/seo";
import "./globals.css";

// pesos regulares preloaded para el render inicial
const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal"],
  display: "swap",
});

// unica variante cursiva usada en el sitio (700 italic), sin competir en head preload
const ibmPlexMonoBoldItalic = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono-italic",
  subsets: ["latin"],
  weight: ["700"],
  style: ["italic"],
  preload: false,
  display: "swap",
});

export const metadata: Metadata = ROOT_METADATA;

// marca el estado inicial en opacity 0 antes del primer pintado para que el fade 0->100 sea siempre visible
const INITIAL_REVEAL_SCRIPT =
  "(function(){try{if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){var r=document.documentElement;r.dataset.siteReveal='pending';setTimeout(function(){if(r.dataset.siteReveal==='pending')r.dataset.siteReveal='ready';},1400);}}catch(e){}})();";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${ibmPlexMono.variable} ${ibmPlexMonoBoldItalic.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INITIAL_REVEAL_SCRIPT }} />
      </head>
      <body className="h-full overflow-hidden bg-white text-black font-mono">
        <JsonLd data={buildGlobalStudioSchema()} />
        {children}
      </body>
    </html>
  );
}
