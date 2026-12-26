"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { preconnect } from "react-dom";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { isPlainLeftClick } from "@/components/canvas/CanvasContext";
import { CATEGORY_THEMES } from "@/data/project-categories";
import { PROJECTS_DATA } from "@/data/projects";
import {
  CategoryTheme,
  ProjectItem,
  ProjectMediaItem,
  ProjectSpec,
} from "@/types/domain";

const LightboxLoupe = dynamic(
  () => import("./LightboxLoupe").then((mod) => mod.LightboxLoupe),
  { ssr: false }
);

const SUPABASE_ORIGIN = (() => {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.origin : null;
  } catch {
    return null;
  }
})();

export const PROJECT_IMAGE_SIZES = {
  FULL: "(min-width: 1248px) 1120px, (min-width: 768px) calc(100vw - 8rem), calc(100vw - 3rem)",
  HALF: "(min-width: 1248px) 544px, (min-width: 768px) calc(50vw - 5rem), calc(100vw - 3rem)",
  COL_8:
    "(min-width: 1248px) 733px, (min-width: 1024px) 62vw, (min-width: 768px) calc(100vw - 8rem), calc(100vw - 3rem)",
  COL_7:
    "(min-width: 1248px) 637px, (min-width: 1024px) 54vw, (min-width: 768px) calc(100vw - 8rem), calc(100vw - 3rem)",
  COL_5:
    "(min-width: 1248px) 446px, (min-width: 1024px) 38vw, (min-width: 768px) calc(100vw - 8rem), calc(100vw - 3rem)",
} as const;

interface ResolvedProjectMeta {
  project: ProjectItem;
  theme: CategoryTheme;
}

export interface ProjectLayoutProps {
  project: ProjectItem;
  theme: CategoryTheme;
  onZoom: (item: ProjectMediaItem) => void;
}

// obtiene metadatos y tema cromatico desde el catalogo
export function getProjectMeta(slug: string): ResolvedProjectMeta {
  const project =
    PROJECTS_DATA.find((item) => item.slug === slug) ?? PROJECTS_DATA[0];
  const theme = CATEGORY_THEMES[project.category];
  return { project, theme };
}

interface ProjectNavBarProps {
  theme: CategoryTheme;
  onBack: () => void;
}

// barra superior de retorno en fichas de proyecto
function ProjectTopBar({ theme, onBack }: ProjectNavBarProps) {
  return (
    <header className="mb-12 w-full">
      <div className="flex items-center justify-end">
        <Link
          href="/proyectos"
          prefetch={false}
          onClick={(e) => {
            if (!isPlainLeftClick(e)) return;
            e.preventDefault();
            onBack();
          }}
          style={{ "--link-hover": theme.hoverAccent }}
          className="project-bar-link font-mono text-xs tracking-tight no-underline cursor-pointer whitespace-nowrap"
        >
          &lt; Volver a proyectos
        </Link>
      </div>

      <div aria-hidden="true" className="h-px bg-black mt-5 w-full" />
    </header>
  );
}

// pie de retorno comun de fichas de proyecto
function ProjectBackLink({ theme, onBack }: ProjectNavBarProps) {
  return (
    <footer className="mt-12 w-full">
      <div aria-hidden="true" className="h-px bg-black w-full" />

      <div className="mt-5 flex items-center justify-end">
        <Link
          href="/proyectos"
          prefetch={false}
          onClick={(e) => {
            if (!isPlainLeftClick(e)) return;
            e.preventDefault();
            onBack();
          }}
          style={{ "--link-hover": theme.hoverAccent }}
          className="project-bar-link font-mono text-xs tracking-tight no-underline cursor-pointer whitespace-nowrap"
        >
          &lt; Volver a proyectos
        </Link>
      </div>
    </footer>
  );
}

const LIGHTBOX_CLOSE_FALLBACK_MS = 580;

// envoltorio comun con cabecera, pie y visor modal de laminas
export function ProjectPageShell({
  project,
  theme,
  onBack,
  animateEnter = false,
  children,
}: {
  project: ProjectItem;
  theme: CategoryTheme;
  onBack: () => void;
  animateEnter?: boolean;
  children: (onZoom: (item: ProjectMediaItem) => void) => React.ReactNode;
}) {
  const [lightboxState, setLightboxState] = useState<{
    item: ProjectMediaItem;
    seq: number;
  } | null>(null);
  const zoomed = lightboxState?.item ?? null;
  const [loupeZoom, setLoupeZoom] = useState<number>(2.6);
  const [isTouchZoomed, setIsTouchZoomed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const backdropPointerDownRef = useRef(false);
  const closeTokenRef = useRef(0);
  const isClosingRef = useRef(false);

  // adelanta dns y tls hacia supabase storage antes de abrir la lupa en alta resolucion
  useEffect(() => {
    if (SUPABASE_ORIGIN) {
      preconnect(SUPABASE_ORIGIN);
    }
    return () => {
      closeTokenRef.current += 1;
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightboxState) {
      closeTokenRef.current += 1;
      isClosingRef.current = false;
      dialog.removeAttribute("data-closing");
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.removeAttribute("data-closing");
      dialog.close();
    }
  }, [lightboxState]);

  const openLightbox = useCallback((item: ProjectMediaItem) => {
    setIsTouchZoomed(false);
    setLightboxState((prev) => ({ item, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  // anima el cierre del dialog en top-layer con respaldo compatible en firefox y safari
  const closeLightbox = () => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) {
      setLightboxState(null);
      return;
    }
    if (isClosingRef.current) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      dialog.removeAttribute("data-closing");
      dialog.close();
      setLightboxState(null);
      return;
    }

    isClosingRef.current = true;
    const token = ++closeTokenRef.current;
    dialog.setAttribute("data-closing", "");

    const finalize = () => {
      if (closeTokenRef.current !== token) return;
      isClosingRef.current = false;
      if (dialog.hasAttribute("data-closing")) {
        dialog.removeAttribute("data-closing");
        if (dialog.open) {
          dialog.close();
        }
        setLightboxState(null);
      }
    };

    const animations =
      typeof dialog.getAnimations === "function"
        ? dialog.getAnimations({ subtree: true })
        : [];

    if (animations.length > 0) {
      void Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise<void>((resolve) =>
          setTimeout(resolve, LIGHTBOX_CLOSE_FALLBACK_MS)
        ),
      ]).then(finalize);
    } else {
      setTimeout(finalize, LIGHTBOX_CLOSE_FALLBACK_MS);
    }
  };

  return (
    <article
      aria-label={project.title}
      className={
        animateEnter
          ? "site-fade-enter w-full font-mono text-black"
          : "w-full font-mono text-black"
      }
    >
      <ProjectTopBar theme={theme} onBack={onBack} />

      {children(openLightbox)}

      <ProjectBackLink theme={theme} onBack={onBack} />

      {/* visor modal nativo para inspeccionar planos y fotografias */}
      <dialog
        ref={dialogRef}
        aria-label={zoomed?.alt || "Vista ampliada"}
        onCancel={(e) => {
          e.preventDefault();
          closeLightbox();
        }}
        onPointerDown={(e) => {
          backdropPointerDownRef.current = e.target === dialogRef.current;
        }}
        onClick={(e) => {
          if (
            backdropPointerDownRef.current &&
            e.target === dialogRef.current
          ) {
            closeLightbox();
          }
          backdropPointerDownRef.current = false;
        }}
        className="project-lightbox"
      >
        {zoomed && (
          <div className="bg-white border border-black p-4 md:p-6 max-w-[min(94vw,1280px)] max-h-[92dvh] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4 font-mono text-xs">
              <span className="text-[#737373] truncate">
                {zoomed.caption || zoomed.alt}
              </span>
              <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                <span className="hidden [@media(pointer:fine)]:sm:inline text-[11px] text-[#737373] tabular-nums">
                  Lupa {loupeZoom.toFixed(1)}×
                </span>
                <button
                  type="button"
                  aria-pressed={isTouchZoomed}
                  onClick={() => setIsTouchZoomed((prev) => !prev)}
                  className="hidden [@media(pointer:coarse)]:inline-flex site-inline-link font-mono text-xs cursor-pointer shrink-0 tabular-nums"
                >
                  {isTouchZoomed ? "Ajustar 1×" : "Ampliar 2.4×"}
                </button>
                <button
                  type="button"
                  onClick={closeLightbox}
                  className="site-inline-link font-mono text-xs cursor-pointer shrink-0"
                >
                  Cerrar ×
                </button>
              </div>
            </div>
            <div className="flex-1 flex items-center justify-center bg-white overflow-visible">
              <LightboxLoupe
                key={zoomed.path}
                item={zoomed}
                onZoomChange={setLoupeZoom}
                touchZoomed={isTouchZoomed}
                onTouchZoomChange={setIsTouchZoomed}
              />
            </div>
          </div>
        )}
      </dialog>
    </article>
  );
}

// franja vertical de tipologia
function ProjectVerticalTag({
  label,
  theme,
}: {
  label: string;
  theme: CategoryTheme;
}) {
  return (
    <span
      style={{
        backgroundColor: theme.highlightBg,
        color: theme.highlightText,
      }}
      className="site-vertical-tag font-mono font-normal whitespace-nowrap select-none shrink-0"
    >
      {label}
    </span>
  );
}

// caja numerica de proyecto
function ProjectCodeBadge({
  code,
  theme,
}: {
  code: string;
  theme: CategoryTheme;
}) {
  return (
    <div
      style={{
        borderColor: theme.boxBorder,
        color: theme.boxText,
      }}
      className="w-[56px] min-h-[48px] border bg-white flex flex-col items-center justify-center gap-[1px] text-center px-1.5 py-1.5 font-mono leading-[1.15] shrink-0"
    >
      <span className="text-[10px] tracking-[0.04em] font-normal uppercase">
        PROY
      </span>
      <span className="text-[12px] font-semibold tabular-nums">{code}</span>
    </div>
  );
}

// titulo de proyecto con prefijo regular, nombre en negrita cursiva y codigo lateral
export function ProjectTitle({
  project,
  className = "text-xl md:text-2xl",
}: {
  project: ProjectItem;
  className?: string;
}) {
  const theme = CATEGORY_THEMES[project.category];

  return (
    <div className="flex items-center gap-3.5 md:gap-4">
      <ProjectCodeBadge code={project.code} theme={theme} />
      <h1
        className={`min-w-0 flex-1 font-mono leading-[1.2] tracking-[-0.01em] text-black uppercase ${className}`}
      >
        {project.prefix ? (
          <>
            <span className="font-normal">{project.prefix} </span>
            <span className="font-bold italic">{project.name}</span>
          </>
        ) : (
          <span className="font-bold italic">{project.name}</span>
        )}
      </h1>
    </div>
  );
}

// ficha tecnica abierta
export function ProjectSpecsList({ specs }: { specs: ProjectSpec[] }) {
  return (
    <dl className="space-y-2 text-xs">
      {specs.map((spec) => (
        <div key={spec.label} className="flex justify-between gap-4">
          <dt className="text-[#737373] shrink-0">{spec.label}</dt>
          <dd className="text-right text-black tabular-nums">{spec.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// figura arquitectonica enmarcada con zoom opcional y etiqueta vertical
export function ProjectFigure({
  item,
  theme,
  verticalTag,
  priority = false,
  sizes = PROJECT_IMAGE_SIZES.FULL,
  aspectClass,
  cover = false,
  hideCaption = false,
  onZoom,
  className = "",
}: {
  item: ProjectMediaItem;
  theme?: CategoryTheme;
  verticalTag?: string;
  priority?: boolean;
  sizes?: string;
  aspectClass?: string;
  cover?: boolean;
  hideCaption?: boolean;
  onZoom: (item: ProjectMediaItem) => void;
  className?: string;
}) {
  const isDrawing = Boolean(item.isDrawing);
  const imgBox = (
    <button
      type="button"
      onClick={() => onZoom(item)}
      aria-label={`Ampliar: ${item.caption || item.alt}`}
      className={`group block w-full text-left border border-black overflow-hidden cursor-zoom-in focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-4 ${
        isDrawing ? "bg-white p-3 md:p-6" : "bg-neutral-100"
      }`}
    >
      <Image
        src={item.url}
        alt={item.alt}
        width={item.width}
        height={item.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        sizes={sizes}
        className={`block w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.015] ${
          aspectClass
            ? `${aspectClass} ${cover ? "object-cover" : "object-contain"}`
            : "h-auto object-contain"
        }`}
      />
    </button>
  );

  return (
    <figure className={className}>
      {verticalTag && theme ? (
        <div className="flex items-start gap-[7px]">
          <ProjectVerticalTag label={verticalTag} theme={theme} />
          <div className="flex-1 min-w-0">{imgBox}</div>
        </div>
      ) : (
        imgBox
      )}
      {!hideCaption && item.caption && (
        <figcaption
          className={`mt-2 text-[11px] leading-[1.4] text-[#737373] ${
            verticalTag ? "pl-[28px]" : ""
          }`}
        >
          {item.caption}
        </figcaption>
      )}
    </figure>
  );
}
