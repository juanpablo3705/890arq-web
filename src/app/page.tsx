import type { Metadata } from "next";
import { SpatialAppShell } from "@/components/canvas/SpatialAppShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildHomePageSchema, HOME_METADATA } from "@/lib/seo";

export const metadata: Metadata = HOME_METADATA;

// entrada principal del lienzo espacial 890 arq
export default function Page() {
  return (
    <>
      <JsonLd data={buildHomePageSchema()} />
      <SpatialAppShell initialSection="home" />
    </>
  );
}
