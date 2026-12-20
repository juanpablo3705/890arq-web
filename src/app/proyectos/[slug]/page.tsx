import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpatialAppShell } from "@/components/canvas/SpatialAppShell";
import { ProjectDetailRouteBridge } from "@/components/projects/ProjectDetailRouteBridge";
import { JsonLd } from "@/components/seo/JsonLd";
import { PROJECTS_DATA } from "@/data/projects";
import { buildProjectMetadata, buildProjectSchema } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECTS_DATA.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = PROJECTS_DATA.find((item) => item.slug === slug);
  if (!project) return {};
  return buildProjectMetadata(project);
}

// ruta estatica individual por proyecto con open graph y schema.org dedicado
export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = PROJECTS_DATA.find((item) => item.slug === slug);

  if (!project) {
    notFound();
  }

  return (
    <>
      <JsonLd data={buildProjectSchema(project)} />
      <SpatialAppShell
        initialSection="proyectos"
        initialProjectSlug={project.slug}
        initialProjectDetail={<ProjectDetailRouteBridge slug={project.slug} />}
      />
    </>
  );
}
