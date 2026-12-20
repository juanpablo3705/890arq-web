"use client";

import React, { createContext, useContext } from "react";

const ProjectDetailBackContext = createContext<(() => void) | null>(null);

export function ProjectDetailBackProvider({
  onBack,
  children,
}: {
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <ProjectDetailBackContext.Provider value={onBack}>
      {children}
    </ProjectDetailBackContext.Provider>
  );
}

export function useProjectDetailBack(): () => void {
  const ctx = useContext(ProjectDetailBackContext);
  return ctx ?? (() => {});
}
