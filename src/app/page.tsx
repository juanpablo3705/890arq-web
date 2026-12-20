import { CanvasProvider } from "@/components/canvas/CanvasContext";
import { UIFrame } from "@/components/canvas/UIFrame";
import { SpatialCanvas } from "@/components/canvas/SpatialCanvas";
import { HomeSection } from "@/components/sections/HomeSection";
import { ProyectosSection } from "@/components/sections/ProyectosSection";
import { ContactoSection } from "@/components/sections/ContactoSection";
import { OficinaSection } from "@/components/sections/OficinaSection";
import { CotizacionesSection } from "@/components/sections/CotizacionesSection";
import { PROJECTS_DATA } from "@/data/projects";
import { ProjectCardItem } from "@/types/domain";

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

// entrada principal del lienzo espacial 890 arq
export default function Page() {
  return (
    <CanvasProvider>
      <main className="relative w-screen h-screen overflow-hidden bg-white">
        <UIFrame />
        <SpatialCanvas
          home={<HomeSection />}
          proyectos={<ProyectosSection projects={PROJECT_CARDS} />}
          contacto={<ContactoSection />}
          oficina={<OficinaSection />}
          cotizaciones={<CotizacionesSection />}
        />
      </main>
    </CanvasProvider>
  );
}
