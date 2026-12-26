"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { CATEGORIES, CATEGORY_THEMES } from "@/data/project-categories";
import { CategoryId, ProjectCardItem } from "@/types/domain";
import {
  isPlainLeftClick,
  useCanvas,
  useProjectsView,
} from "@/components/canvas/CanvasContext";
import { ProjectDetailBackProvider } from "@/components/projects/ProjectDetailBackContext";

// tiempos sincronizados con --motion-fade-out (240ms) y --motion-fade-in (500ms) de globals.css
const FADE_OUT_MS = 240;
const STAGGER_STEP_MS = 34;
const MAX_STAGGER_ITEMS = 9;

const ProjectDetailRenderer = dynamic(
  () =>
    import("@/components/projects/ProjectDetailRenderer").then(
      (mod) => mod.ProjectDetailRenderer
    ),
  { ssr: false }
);

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// seccion de proyectos con filtro secuencial escalonado y transicion a detalle
export function ProyectosSection({
  projects,
  initialDetailSlug,
  initialDetailNode,
}: {
  projects: ProjectCardItem[];
  initialDetailSlug?: string;
  initialDetailNode?: React.ReactNode;
}) {
  const { activeSection } = useCanvas();
  const {
    activeProjectSlug,
    selectedCategory,
    openProject,
    closeProject,
    setSelectedCategory,
  } = useProjectsView();

  const sectionRef = useRef<HTMLElement>(null);
  const gridStageRef = useRef<HTMLDivElement>(null);
  const detailStageRef = useRef<HTMLDivElement>(null);
  const lastOpenedSlugRef = useRef<string | null>(initialDetailSlug ?? null);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeSectionRef = useRef(activeSection);
  const activeSlugRef = useRef(activeProjectSlug);

  const [isGridFadedOut, setIsGridFadedOut] = useState(false);
  const [detailPhase, setDetailPhase] = useState<"visible" | "exiting">(
    "visible"
  );
  const [hasLeftInitialSsrDetail, setHasLeftInitialSsrDetail] = useState(false);
  const [popstateFadeKey, setPopstateFadeKey] = useState(0);
  const [filterAnnouncement, setFilterAnnouncement] = useState("");
  const [pendingFilterFrom, setPendingFilterFrom] = useState<
    CategoryId | null | undefined
  >(undefined);
  const [revealKey, setRevealKey] = useState(0);

  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  useEffect(() => {
    activeSlugRef.current = activeProjectSlug;
  }, [activeProjectSlug]);

  // aplica fade de 500ms al volver o avanzar por historial del navegador dentro de proyectos
  useEffect(() => {
    const handlePopState = () => {
      if (activeSectionRef.current !== "proyectos") return;
      const clean = window.location.pathname.replace(/\/+$/, "") || "/";
      const isProjectsRoute =
        clean === "/proyectos" || clean.startsWith("/proyectos/");
      if (!isProjectsRoute) return;

      let nextSlug: string | null = null;
      if (clean.startsWith("/proyectos/")) {
        const raw = clean.slice("/proyectos/".length);
        if (raw && !raw.includes("/")) {
          try {
            nextSlug = decodeURIComponent(raw);
          } catch {
            nextSlug = null;
          }
        }
      }

      if (nextSlug === activeSlugRef.current) return;

      if (fadeTimerRef.current) {
        clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      setHasLeftInitialSsrDetail(true);
      setIsGridFadedOut(false);
      setDetailPhase("visible");
      if (!prefersReducedMotion()) {
        setPopstateFadeKey((prev) => prev + 1);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const isDetailView = activeProjectSlug !== null;
  const isDetailVisible = detailPhase === "visible";
  const isFilterExiting = pendingFilterFrom !== undefined;
  const displayedCategory = isFilterExiting
    ? pendingFilterFrom
    : selectedCategory;

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      if (filterTimerRef.current) clearTimeout(filterTimerRef.current);
    };
  }, []);

  // cancela temporizadores de fade pendientes si el usuario sale de proyectos antes de 240ms
  useEffect(() => {
    if (activeSection === "proyectos") return;
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (filterTimerRef.current) {
      clearTimeout(filterTimerRef.current);
      filterTimerRef.current = null;
    }
    const raf = requestAnimationFrame(() => {
      setIsGridFadedOut(false);
      setDetailPhase("visible");
      setPopstateFadeKey(0);
      setPendingFilterFrom(undefined);
    });
    return () => cancelAnimationFrame(raf);
  }, [activeSection]);

  // cancela un fade pendiente si popstate cambia el proyecto activo antes de los 240ms
  useEffect(() => {
    if (!fadeTimerRef.current) return;
    clearTimeout(fadeTimerRef.current);
    fadeTimerRef.current = null;
    const raf = requestAnimationFrame(() => {
      setIsGridFadedOut(false);
      setDetailPhase("visible");
    });
    return () => cancelAnimationFrame(raf);
  }, [activeProjectSlug]);

  // asegura el titulo exacto del proyecto al restaurar rutas mediante popstate
  useEffect(() => {
    if (activeSection !== "proyectos" || !activeProjectSlug) return;
    const match = projects.find((item) => item.slug === activeProjectSlug);
    if (match) {
      document.title = `${match.title} — ${match.category} | 890 ARQ`;
    }
  }, [activeSection, activeProjectSlug, projects]);

  const scrollParentToTop = useCallback(() => {
    const scrollParent = sectionRef.current?.parentElement;
    if (scrollParent) {
      scrollParent.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const focusDetailStage = useCallback(() => {
    requestAnimationFrame(() => {
      detailStageRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const restoreGridFocus = useCallback(() => {
    requestAnimationFrame(() => {
      const slug = lastOpenedSlugRef.current;
      const trigger = slug
        ? sectionRef.current?.querySelector<HTMLElement>(
            `[data-project-trigger="${slug}"]`
          )
        : null;
      if (trigger) {
        trigger.focus({ preventScroll: true });
      } else {
        gridStageRef.current?.focus({ preventScroll: true });
      }
    });
  }, []);

  // alterna la categoria con fade-out breve (240ms) y entrada escalonada limpia (500ms)
  const handleSelectCategory = (category: CategoryId) => {
    const nextCategory = selectedCategory === category ? null : category;
    const visibleCount =
      nextCategory === null
        ? projects.length
        : projects.filter((p) => p.category === nextCategory).length;

    const announcement =
      nextCategory === null
        ? `Mostrando todos los proyectos (${visibleCount})`
        : `Filtrado por ${nextCategory}: ${visibleCount} ${
            visibleCount === 1 ? "proyecto" : "proyectos"
          }`;

    setSelectedCategory(nextCategory);
    setFilterAnnouncement(announcement);

    if (filterTimerRef.current) {
      clearTimeout(filterTimerRef.current);
      filterTimerRef.current = null;
    }

    if (prefersReducedMotion()) {
      setPendingFilterFrom(undefined);
      return;
    }

    // si el usuario cancela en medio de la salida volviendo a lo ya mostrado, restaura suavemente
    if (nextCategory === displayedCategory) {
      setPendingFilterFrom(undefined);
      return;
    }

    setPendingFilterFrom(displayedCategory);
    filterTimerRef.current = setTimeout(() => {
      setPendingFilterFrom(undefined);
      setRevealKey((prev) => prev + 1);
      filterTimerRef.current = null;
    }, FADE_OUT_MS);
  };

  const handleOpenProject = (project: ProjectCardItem) => {
    const pageTitle = `${project.title} — ${project.category} | 890 ARQ`;
    lastOpenedSlugRef.current = project.slug;
    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    if (filterTimerRef.current) {
      clearTimeout(filterTimerRef.current);
      filterTimerRef.current = null;
    }
    setPendingFilterFrom(undefined);
    setPopstateFadeKey(0);

    if (prefersReducedMotion()) {
      setRevealKey(0);
      openProject(project.slug, pageTitle);
      setIsGridFadedOut(false);
      setDetailPhase("visible");
      scrollParentToTop();
      focusDetailStage();
      return;
    }

    setIsGridFadedOut(true);

    fadeTimerRef.current = setTimeout(() => {
      fadeTimerRef.current = null;
      setRevealKey(0);
      openProject(project.slug, pageTitle);
      setIsGridFadedOut(false);
      setDetailPhase("visible");
      scrollParentToTop();
      focusDetailStage();
    }, FADE_OUT_MS);
  };

  const handleBackToGrid = useCallback(() => {
    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    setPopstateFadeKey(0);
    setHasLeftInitialSsrDetail(true);

    if (prefersReducedMotion()) {
      setDetailPhase("visible");
      setIsGridFadedOut(false);
      closeProject();
      scrollParentToTop();
      restoreGridFocus();
      return;
    }

    setDetailPhase("exiting");

    fadeTimerRef.current = setTimeout(() => {
      fadeTimerRef.current = null;
      setIsGridFadedOut(true);
      closeProject();
      setDetailPhase("visible");
      scrollParentToTop();
      restoreGridFocus();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsGridFadedOut(false);
        });
      });
    }, FADE_OUT_MS);
  }, [closeProject, restoreGridFocus, scrollParentToTop]);

  const visibleProjects = useMemo(
    () =>
      displayedCategory === null
        ? projects
        : projects.filter((project) => project.category === displayedCategory),
    [projects, displayedCategory]
  );

  const useInitialSsrDetail =
    !hasLeftInitialSsrDetail &&
    Boolean(initialDetailNode) &&
    Boolean(initialDetailSlug) &&
    activeProjectSlug === initialDetailSlug;

  return (
    <section
      ref={sectionRef}
      aria-label="Proyectos 890 ARQ"
      className="site-section"
    >
      <div className="site-container">
        {!isDetailView ? (
          <div
            ref={gridStageRef}
            tabIndex={-1}
            key={`grid-${popstateFadeKey}`}
            data-visible={isGridFadedOut ? "false" : "true"}
            className={
              popstateFadeKey > 0
                ? "site-view-fade site-fade-enter focus:outline-none"
                : "site-view-fade focus:outline-none"
            }
          >
            <h1 className="sr-only">Proyectos y Obras — 890 ARQ</h1>

            {/* barra superior de filtros por tipologia alineada a la derecha sobre separador completo */}
            <header className="mb-12 w-full">
              <div
                role="group"
                aria-label="Filtrar proyectos por tipología"
                className="project-filter-group flex items-center justify-end gap-x-2.5 gap-y-2"
              >
                {CATEGORIES.map((category) => {
                  const isActive = selectedCategory === category;
                  const theme = CATEGORY_THEMES[category];
                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleSelectCategory(category)}
                      style={{
                        "--cat-bg": theme.highlightBg,
                        "--cat-fg": theme.highlightText,
                        "--cat-hover": theme.hoverAccent,
                      }}
                      className="project-filter-btn font-mono text-xs tracking-tight cursor-pointer whitespace-nowrap"
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              <div aria-hidden="true" className="h-px bg-black mt-5 w-full" />
            </header>

            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {filterAnnouncement}
            </p>

            {/* grilla de 3 columnas con tarjetas de tipologia */}
            <ul
              key={revealKey}
              role="list"
              data-exiting={isFilterExiting ? "true" : "false"}
              className="projects-grid-stage grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-14"
            >
              {visibleProjects.map((project, idx) => {
                const theme = CATEGORY_THEMES[project.category];
                const delayMs =
                  idx < MAX_STAGGER_ITEMS ? idx * STAGGER_STEP_MS : 0;
                return (
                  <li
                    key={project.id}
                    className={
                      revealKey > 0 ? "project-card-reveal" : undefined
                    }
                    style={
                      revealKey > 0 && delayMs > 0
                        ? { "--card-delay": `${delayMs}ms` }
                        : undefined
                    }
                  >
                    <article
                      className="project-card flex items-start gap-[7px]"
                      style={{
                        "--cat-bg": theme.highlightBg,
                        "--cat-fg": theme.highlightText,
                        "--cat-box-border": theme.boxBorder,
                        "--cat-box-text": theme.boxText,
                      }}
                    >
                      {/* franja vertical izquierda con nombre y color de categoria */}
                      <span className="project-vertical-tag font-mono font-normal tracking-[0.01em] whitespace-nowrap select-none shrink-0">
                        {project.category}
                      </span>

                      {/* columna principal: portada cuadrada uniforme y ficha inferior */}
                      <div className="flex-1 min-w-0 flex flex-col">
                        <div className="w-full aspect-square border border-black overflow-hidden bg-neutral-100">
                          <Image
                            src={project.thumbnail}
                            alt={`${project.title} — ${project.category}, ${project.cardLocation}`}
                            width={900}
                            height={900}
                            loading={
                              activeSection === "proyectos" && idx < 6
                                ? "eager"
                                : "lazy"
                            }
                            sizes="(min-width: 1024px) 320px, (min-width: 768px) 44vw, 90vw"
                            className="project-card-img block w-full h-full object-cover"
                          />
                        </div>

                        {/* fila inferior con titulo, ubicacion, superficie y caja de id */}
                        <div className="pt-2.5 flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <h2 className="project-card-title font-mono tracking-[-0.01em] text-black uppercase">
                              <Link
                                href={`/proyectos/${project.slug}`}
                                prefetch={false}
                                data-project-trigger={project.slug}
                                onClick={(e) => {
                                  if (!isPlainLeftClick(e)) return;
                                  e.preventDefault();
                                  handleOpenProject(project);
                                }}
                                className="project-card-trigger block text-left text-black no-underline cursor-pointer"
                              >
                                {project.prefix ? (
                                  <>
                                    <span className="font-normal">
                                      {project.prefix}{" "}
                                    </span>
                                    <span className="font-bold italic">
                                      {project.name}
                                    </span>
                                  </>
                                ) : (
                                  <span className="font-bold italic">
                                    {project.name}
                                  </span>
                                )}
                              </Link>
                            </h2>

                            <p className="project-card-meta mt-1 font-mono font-normal text-black">
                              {project.cardLocation}
                            </p>
                            <p className="project-card-meta font-mono font-normal text-black tabular-nums">
                              {project.area}
                            </p>
                          </div>

                          <div className="project-id-box shrink-0 w-[56px] min-h-[48px] flex flex-col items-center justify-center gap-[1px] text-center px-1.5 py-1.5 font-mono leading-[1.15]">
                            <span className="text-[10px] tracking-[0.04em] font-normal">
                              PROY
                            </span>
                            <span className="text-[12px] font-semibold tabular-nums">
                              {project.code}
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          /* vista de proyecto individual con fade puro (240ms salida / 500ms entrada) */
          <div
            ref={detailStageRef}
            tabIndex={-1}
            key={`detail-${activeProjectSlug ?? ""}-${popstateFadeKey}`}
            data-visible={isDetailVisible ? "true" : "false"}
            className={
              popstateFadeKey > 0
                ? "site-view-fade site-fade-enter focus:outline-none"
                : "site-view-fade focus:outline-none"
            }
          >
            {useInitialSsrDetail ? (
              <ProjectDetailBackProvider onBack={handleBackToGrid}>
                {initialDetailNode}
              </ProjectDetailBackProvider>
            ) : (
              activeProjectSlug && (
                <ProjectDetailRenderer
                  key={activeProjectSlug}
                  slug={activeProjectSlug}
                  onBack={handleBackToGrid}
                  animateEnter={popstateFadeKey === 0}
                />
              )
            )}
          </div>
        )}
      </div>
    </section>
  );
}
