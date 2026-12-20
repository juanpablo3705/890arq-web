import type { Metadata } from "next";
import { SpatialAppShell } from "@/components/canvas/SpatialAppShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildContactoPageSchema, CONTACTO_METADATA } from "@/lib/seo";

export const metadata: Metadata = CONTACTO_METADATA;

// ruta indexable de contacto
export default function ContactoPage() {
  return (
    <>
      <JsonLd data={buildContactoPageSchema()} />
      <SpatialAppShell initialSection="contacto" />
    </>
  );
}
