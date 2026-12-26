// @vitest-environment happy-dom
import React from "react";
import Link from "next/link";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CanvasProvider } from "@/components/canvas/CanvasContext";
import { ProyectosSection } from "@/components/sections/ProyectosSection";
import { CATEGORIES } from "@/data/project-categories";
import { PROJECTS_DATA } from "@/data/projects";
import { ProjectCardItem } from "@/types/domain";

vi.mock("next/image", () => ({
  default: ({
    alt,
    src,
    className,
  }: {
    alt: string;
    src: string;
    className?: string;
  }) => React.createElement("img", { alt, src, className }),
}));

vi.mock("@/components/projects/ProjectDetailRenderer", () => ({
  ProjectDetailRenderer: ({
    slug,
    onBack,
  }: {
    slug: string;
    onBack: () => void;
  }) => (
    <div data-testid="mock-project-detail">
      <span>{slug}</span>
      <Link
        href="/proyectos"
        prefetch={false}
        onClick={(e) => {
          e.preventDefault();
          onBack();
        }}
      >
        Volver a proyectos
      </Link>
    </div>
  ),
}));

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

function setReducedMotion(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? matches : false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

function renderProyectos() {
  return render(
    <CanvasProvider initialSection="proyectos">
      <ProyectosSection projects={PROJECT_CARDS} />
    </CanvasProvider>
  );
}

describe("ProyectosSection", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/proyectos");
    document.title = "Proyectos | 890 ARQ";
    setReducedMotion(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    setReducedMotion(false);
  });

  it("renderiza los 5 filtros desmarcados y todas las tarjetas del catalogo", () => {
    renderProyectos();

    for (const category of CATEGORIES) {
      const btn = screen.getByRole("button", { name: category });
      expect(btn).toHaveAttribute("aria-pressed", "false");
    }

    expect(screen.getAllByRole("listitem")).toHaveLength(PROJECT_CARDS.length);
  });

  it("filtra por tipologia con anuncio accesible y deselecciona al segundo click", () => {
    vi.useFakeTimers();
    renderProyectos();

    const total = PROJECT_CARDS.length;
    const archCount = PROJECT_CARDS.filter(
      (p) => p.category === "Arquitectura"
    ).length;
    const archBtn = screen.getByRole("button", { name: "Arquitectura" });

    fireEvent.click(archBtn);
    expect(archBtn).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByText(
        `Filtrado por Arquitectura: ${archCount} ${
          archCount === 1 ? "proyecto" : "proyectos"
        }`
      )
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.getAllByRole("listitem")).toHaveLength(archCount);

    // segundo click limpia el filtro y devuelve todas las obras del catalogo
    fireEvent.click(archBtn);
    expect(archBtn).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByText(`Mostrando todos los proyectos (${total})`)
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(screen.getAllByRole("listitem")).toHaveLength(total);
  });

  it("abre y cierra una ficha de proyecto con enlaces rastreables y restaura el foco", async () => {
    setReducedMotion(true);
    renderProyectos();

    const firstProject = PROJECT_CARDS[0];
    const cardLink = screen.getAllByRole("link", {
      name: new RegExp(firstProject.name, "i"),
    })[0];

    expect(cardLink).toHaveAttribute("href", `/proyectos/${firstProject.slug}`);
    fireEvent.click(cardLink);

    expect(window.location.pathname).toBe(`/proyectos/${firstProject.slug}`);
    expect(document.title).toBe(
      `${firstProject.title} — ${firstProject.category} | 890 ARQ`
    );

    const detail = await screen.findByTestId("mock-project-detail");
    expect(detail).toHaveTextContent(firstProject.slug);

    fireEvent.click(screen.getByRole("link", { name: /volver a proyectos/i }));
    expect(window.location.pathname).toBe("/proyectos");
    expect(document.title).toBe("Proyectos | 890 ARQ");
    expect(screen.getAllByRole("listitem")).toHaveLength(PROJECT_CARDS.length);

    await waitFor(() => {
      const restoredLink = screen.getAllByRole("link", {
        name: new RegExp(firstProject.name, "i"),
      })[0];
      expect(restoredLink).toHaveFocus();
    });
  });
});
