import React from "react";
import { CanvasProvider } from "@/components/canvas/CanvasContext";
import { UIFrame } from "@/components/canvas/UIFrame";
import { SpatialCanvas } from "@/components/canvas/SpatialCanvas";
import { HomeSection } from "@/components/sections/HomeSection";
import { ProyectosSection } from "@/components/sections/ProyectosSection";
import { ContactoSection } from "@/components/sections/ContactoSection";
import { OficinaSection } from "@/components/sections/OficinaSection";
import { CotizacionesSection } from "@/components/sections/CotizacionesSection";
import { PROJECTS_DATA } from "@/data/projects";
import { ProjectCardItem, SectionId } from "@/types/domain";

// proyecta en servidor solo los metadatos de tarjeta para no enviar las 30 memorias completas al js inicial
const PROJECT_CARDS: ProjectCardItem[] = PROJECTS_DATA.map(
  ({
    id,
    slug,
    code,
    prefix,
    name,
    title,
    cardLocation,
    area,
    category,
    thumbnail,
  }) => ({
    id,
    slug,
    code,
    prefix,
    name,
    title,
    cardLocation,
    area,
    category,
    thumbnail,
  })
);

// contenedor de servidor compartido por todas las rutas indexables del lienzo espacial
export function SpatialAppShell({
  initialSection = "home",
  initialProjectSlug = null,
  initialProjectDetail,
}: {
  initialSection?: SectionId;
  initialProjectSlug?: string | null;
  initialProjectDetail?: React.ReactNode;
}) {
  return (
    <CanvasProvider
      initialSection={initialSection}
      initialProjectSlug={initialProjectSlug}
    >
      <main className="relative w-screen h-screen overflow-hidden bg-white">
        <div className="site-initial-fade relative w-full h-full">
          <UIFrame />
          <SpatialCanvas
            home={<HomeSection />}
            proyectos={
              <ProyectosSection
                projects={PROJECT_CARDS}
                initialDetailSlug={initialProjectSlug ?? undefined}
                initialDetailNode={initialProjectDetail}
              />
            }
            contacto={<ContactoSection />}
            oficina={<OficinaSection eagerHero={initialSection === "oficina"} />}
            cotizaciones={<CotizacionesSection />}
          />
        </div>
      </main>
    </CanvasProvider>
  );
}
