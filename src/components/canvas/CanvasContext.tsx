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

// duracion maestra del desplazamiento del lienzo en cruz (independiente de los fades de 500ms)
export const CANVAS_TRANSITION_MS = 1000;

// detecta clic izquierdo simple sin teclas modificadoras para interceptar solo navegacion spa
export function isPlainLeftClick(
  event: React.MouseEvent<HTMLAnchorElement>
): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

const SECTION_DOCUMENT_TITLES: Record<SectionId, string> = {
  home: "890 ARQ — Arquitectura, Construcción y Gestión Normativa en la Región de Valparaíso",
  proyectos: "Proyectos | 890 ARQ",
  oficina: "Oficina y Servicios | 890 ARQ",
  contacto: "Contacto | 890 ARQ",
  cotizaciones: "Cotizaciones | 890 ARQ",
};

interface CanvasHistoryState {
  __title890?: string;
  [key: string]: unknown;
}

function buildSectionPath(
  section: SectionId,
  projectSlug: string | null = null
): string {
  if (section === "home") return "/";
  if (section === "proyectos") {
    return projectSlug ? `/proyectos/${projectSlug}` : "/proyectos";
  }
  return `/${section}`;
}

function parseLocationPath(pathname: string): {
  section: SectionId;
  projectSlug: string | null;
} {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/") return { section: "home", projectSlug: null };
  if (clean === "/oficina") return { section: "oficina", projectSlug: null };
  if (clean === "/contacto") return { section: "contacto", projectSlug: null };
  if (clean === "/cotizaciones") {
    return { section: "cotizaciones", projectSlug: null };
  }
  if (clean === "/proyectos") {
    return { section: "proyectos", projectSlug: null };
  }
  if (clean.startsWith("/proyectos/")) {
    const rawSlug = clean.slice("/proyectos/".length);
    if (rawSlug && !rawSlug.includes("/")) {
      try {
        return {
          section: "proyectos",
          projectSlug: decodeURIComponent(rawSlug),
        };
      } catch {
        return { section: "proyectos", projectSlug: null };
      }
    }
  }
  return { section: "home", projectSlug: null };
}

function getSafeHistoryState(): CanvasHistoryState {
  if (typeof window === "undefined") return {};
  const state = window.history.state;
  return state && typeof state === "object"
    ? (state as CanvasHistoryState)
    : {};
}

function syncBrowserUrl(path: string, title?: string) {
  if (typeof window === "undefined") return;
  if (window.location.pathname !== path) {
    window.history.pushState(
      { ...getSafeHistoryState(), __title890: title },
      "",
      path
    );
  }
  if (title) {
    document.title = title;
  }
}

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
  openProject: (slug: string, pageTitle?: string) => void;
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

export function CanvasProvider({
  children,
  initialSection = "home",
  initialProjectSlug = null,
}: {
  children: React.ReactNode;
  initialSection?: SectionId;
  initialProjectSlug?: string | null;
}) {
  const [activeSection, setActiveSectionState] =
    useState<SectionId>(initialSection);
  const [activeProjectSlug, setActiveProjectSlug] = useState<string | null>(
    initialProjectSlug
  );
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | null>(
    null
  );
  const [socialDockPhase, setSocialDockPhase] = useState<SocialDockPhase>(
    initialSection === "contacto" ? "docked" : "corner"
  );

  const activeSectionRef = useRef<SectionId>(initialSection);
  const projectTitleMapRef = useRef<Map<string, string>>(new Map());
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

  // dispara el fade inicial de 500ms tras hidratar, resolver fuentes y pintar un frame real en opacity 0
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.siteReveal !== "pending") return;

    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;

    const waitForFonts =
      document.fonts && typeof document.fonts.ready?.then === "function"
        ? Promise.race([
            document.fonts.ready.catch(() => undefined),
            new Promise<void>((resolve) => setTimeout(resolve, 350)),
          ])
        : Promise.resolve();

    void waitForFonts.then(() => {
      if (cancelled) return;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          if (!cancelled && root.dataset.siteReveal === "pending") {
            root.dataset.siteReveal = "ready";
          }
        });
      });
    });

    return () => {
      cancelled = true;
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, []);

  // guarda el titulo inicial ssr en history.state y en memoria para restaurarlo al navegar atras/adelante
  useEffect(() => {
    const initialTitle = document.title;
    if (initialProjectSlug && initialTitle) {
      projectTitleMapRef.current.set(initialProjectSlug, initialTitle);
    }
    const current = getSafeHistoryState();
    if (!current.__title890 && initialTitle) {
      window.history.replaceState(
        { ...current, __title890: initialTitle },
        "",
        window.location.pathname + window.location.search + window.location.hash
      );
    }
  }, [initialProjectSlug]);

  // sincroniza el lienzo espacial al usar los botones atras/adelante del navegador
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      clearPendingReset();
      const parsed = parseLocationPath(window.location.pathname);
      activeSectionRef.current = parsed.section;
      setActiveSectionState(parsed.section);
      setActiveProjectSlug(parsed.projectSlug);
      if (parsed.section === "home") {
        setSelectedCategory(null);
      }

      const stateTitle =
        event.state && typeof event.state === "object"
          ? (event.state as CanvasHistoryState).__title890
          : undefined;

      if (parsed.projectSlug) {
        const cachedTitle =
          projectTitleMapRef.current.get(parsed.projectSlug) || stateTitle;
        document.title = cachedTitle || SECTION_DOCUMENT_TITLES.proyectos;
      } else {
        document.title = SECTION_DOCUMENT_TITLES[parsed.section];
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [clearPendingReset]);

  const navigateTo = useCallback(
    (section: SectionId) => {
      clearPendingReset();
      activeSectionRef.current = section;
      setActiveSectionState(section);
      if (section !== "home") {
        setActiveProjectSlug(null);
        setSelectedCategory(null);
      }
      syncBrowserUrl(
        buildSectionPath(section, null),
        SECTION_DOCUMENT_TITLES[section]
      );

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

  const openProject = useCallback((slug: string, pageTitle?: string) => {
    // evita secuestrar la url si el usuario ya salio de proyectos durante el fade
    if (activeSectionRef.current !== "proyectos") return;
    if (pageTitle) {
      projectTitleMapRef.current.set(slug, pageTitle);
    }
    setActiveProjectSlug(slug);
    syncBrowserUrl(buildSectionPath("proyectos", slug), pageTitle);
  }, []);

  const closeProject = useCallback(() => {
    // evita sobrescribir la url si el usuario navego fuera de proyectos durante el fade
    if (activeSectionRef.current !== "proyectos") return;
    setActiveProjectSlug(null);
    syncBrowserUrl(
      buildSectionPath("proyectos", null),
      SECTION_DOCUMENT_TITLES.proyectos
    );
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
