import type { Metadata } from "next";
import { SpatialAppShell } from "@/components/canvas/SpatialAppShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildOficinaPageSchema, OFICINA_METADATA } from "@/lib/seo";

export const metadata: Metadata = OFICINA_METADATA;

// ruta indexable de oficina y servicios
export default function OficinaPage() {
  return (
    <>
      <JsonLd data={buildOficinaPageSchema()} />
      <SpatialAppShell initialSection="oficina" />
    </>
  );
}
