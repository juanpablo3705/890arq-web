import type { Metadata } from "next";
import { SpatialAppShell } from "@/components/canvas/SpatialAppShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { PROJECTS_DATA } from "@/data/projects";
import { buildProjectsIndexSchema, PROYECTOS_METADATA } from "@/lib/seo";

export const metadata: Metadata = PROYECTOS_METADATA;

// ruta indexable del portafolio de proyectos
export default function ProyectosPage() {
  return (
    <>
      <JsonLd data={buildProjectsIndexSchema(PROJECTS_DATA)} />
      <SpatialAppShell initialSection="proyectos" />
    </>
  );
}
