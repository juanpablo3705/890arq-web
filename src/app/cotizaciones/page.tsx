import type { Metadata } from "next";
import { SpatialAppShell } from "@/components/canvas/SpatialAppShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildCotizacionesPageSchema, COTIZACIONES_METADATA } from "@/lib/seo";

export const metadata: Metadata = COTIZACIONES_METADATA;

// ruta indexable de cotizaciones
export default function CotizacionesPage() {
  return (
    <>
      <JsonLd data={buildCotizacionesPageSchema()} />
      <SpatialAppShell initialSection="cotizaciones" />
    </>
  );
}
