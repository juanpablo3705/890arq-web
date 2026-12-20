import React from "react";
import { serializeJsonLd } from "@/lib/seo";

// inyecta datos estructurados json-ld sin alterar el layout visual
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
