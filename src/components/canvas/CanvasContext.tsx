"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  CategoryId,
  SectionId,
  SocialChannelId,
  SocialDockPhase,
} from "@/types/domain";

// duracion maestra del desplazamiento del lienzo en cruz (sincronizada en todo el sitio)
export const CANVAS_TRANSITION_MS = 1050;

interface CanvasContextValue {
  activeSection: SectionId;
  navigateTo: (section: SectionId) => void;
  goHome: () => void;
  registerContactoPane: (el: HTMLDivElement | null) => void;
  getContactoPane: () => HTMLDivElement | null;
  registerSocialSlot: (id: SocialChannelId, el: HTMLElement | null) => void;
  getSocialSlot: (id: SocialChannelId) => HTMLElement | null;
}

interface ProjectsViewContextValue {
  activeProjectSlug: string | null;
  selectedCategory: CategoryId | null;
  openProject: (slug: string) => void;
  closeProject: () => void;
  setSelectedCategory: (category: CategoryId | null) => void;
}

interface SocialDockContextValue {
  socialDockPhase: SocialDockPhase;
  setSocialDockPhase: (phase: SocialDockPhase) => void;
}

const CanvasContext = createContext<CanvasContextValue | undefined>(undefined);
const ProjectsViewContext = createContext<ProjectsViewContextValue | undefined>(
  undefined
);
const SocialDockContext = createContext<SocialDockContextValue | undefined>(
  undefined
);

export function CanvasProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSectionState] = useState<SectionId>("home");
  const [activeProjectSlug, setActiveProjectSlug] = useState<string | null>(
    null
  );
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | null>(
    null
  );
  const [socialDockPhase, setSocialDockPhase] =
    useState<SocialDockPhase>("corner");
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contactoPaneRef = useRef<HTMLDivElement | null>(null);
  const socialSlotRefs = useRef<Record<SocialChannelId, HTMLElement | null>>({
    mail: null,
    whatsapp: null,
    instagram: null,
  });

  const clearPendingReset = useCallback(() => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearPendingReset, [clearPendingReset]);

  const navigateTo = useCallback(
    (section: SectionId) => {
      clearPendingReset();
      setActiveSectionState(section);

      // limpia estado de proyectos al terminar el desplazamiento de regreso al home
      if (section === "home") {
        resetTimerRef.current = setTimeout(() => {
          setActiveProjectSlug(null);
          setSelectedCategory(null);
          resetTimerRef.current = null;
        }, CANVAS_TRANSITION_MS);
      }
    },
    [clearPendingReset]
  );

  const goHome = useCallback(() => {
    navigateTo("home");
  }, [navigateTo]);

  const openProject = useCallback((slug: string) => {
    setActiveProjectSlug(slug);
  }, []);

  const closeProject = useCallback(() => {
    setActiveProjectSlug(null);
  }, []);

  const registerContactoPane = useCallback((el: HTMLDivElement | null) => {
    contactoPaneRef.current = el;
  }, []);

  const getContactoPane = useCallback(() => contactoPaneRef.current, []);

  const registerSocialSlot = useCallback(
    (id: SocialChannelId, el: HTMLElement | null) => {
      socialSlotRefs.current[id] = el;
    },
    []
  );

  const getSocialSlot = useCallback(
    (id: SocialChannelId) => socialSlotRefs.current[id],
    []
  );

  const navValue = useMemo<CanvasContextValue>(
    () => ({
      activeSection,
      navigateTo,
      goHome,
      registerContactoPane,
      getContactoPane,
      registerSocialSlot,
      getSocialSlot,
    }),
    [
      activeSection,
      navigateTo,
      goHome,
      registerContactoPane,
      getContactoPane,
      registerSocialSlot,
      getSocialSlot,
    ]
  );

  const projectsValue = useMemo<ProjectsViewContextValue>(
    () => ({
      activeProjectSlug,
      selectedCategory,
      openProject,
      closeProject,
      setSelectedCategory,
    }),
    [activeProjectSlug, selectedCategory, openProject, closeProject]
  );

  const socialDockValue = useMemo<SocialDockContextValue>(
    () => ({
      socialDockPhase,
      setSocialDockPhase,
    }),
    [socialDockPhase]
  );

  return (
    <CanvasContext.Provider value={navValue}>
      <ProjectsViewContext.Provider value={projectsValue}>
        <SocialDockContext.Provider value={socialDockValue}>
          {children}
        </SocialDockContext.Provider>
      </ProjectsViewContext.Provider>
    </CanvasContext.Provider>
  );
}

export function useCanvas() {
  const context = useContext(CanvasContext);
  if (!context) {
    throw new Error("usecanvas debe usarse dentro de canvasprovider");
  }
  return context;
}

export function useProjectsView() {
  const context = useContext(ProjectsViewContext);
  if (!context) {
    throw new Error("useprojectsview debe usarse dentro de canvasprovider");
  }
  return context;
}

export function useSocialDock() {
  const context = useContext(SocialDockContext);
  if (!context) {
    throw new Error("usesocialdock debe usarse dentro de canvasprovider");
  }
  return context;
}
