"use client";

import React from "react";
import { ProjectDetailRenderer } from "./ProjectDetailRenderer";
import { useProjectDetailBack } from "./ProjectDetailBackContext";

// puente ssr usado solo en /proyectos/[slug] para indexar el contenido completo sin engordar el home
export function ProjectDetailRouteBridge({ slug }: { slug: string }) {
  const onBack = useProjectDetailBack();
  return <ProjectDetailRenderer slug={slug} onBack={onBack} />;
}
