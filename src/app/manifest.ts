import type { MetadataRoute } from "next";
import { ICON_VERSION, SITE_NAME } from "@/lib/seo";

// manifiesto web para marcadores, accesos directos e iconos en escritorio y movil
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Arquitectura y Construcción`,
    short_name: SITE_NAME,
    description:
      "Estudio de arquitectura, construcción, regularización municipal y viviendas modulares en la Región de Valparaíso, Chile.",
    start_url: "/",
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      {
        src: `/icon-192.png?v=${ICON_VERSION}`,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `/icon-512.png?v=${ICON_VERSION}`,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `/icon.svg?v=${ICON_VERSION}`,
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
