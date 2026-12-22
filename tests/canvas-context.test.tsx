// @vitest-environment happy-dom
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  CANVAS_TRANSITION_MS,
  CanvasProvider,
  useCanvas,
  useProjectsView,
} from "@/components/canvas/CanvasContext";
import { SectionId } from "@/types/domain";

function CanvasProbe() {
  const { activeSection, navigateTo, goHome } = useCanvas();
  const { activeProjectSlug, openProject, closeProject } = useProjectsView();

  return (
    <div>
      <output data-testid="section">{activeSection}</output>
      <output data-testid="slug">{activeProjectSlug ?? "none"}</output>
      <button type="button" onClick={() => navigateTo("proyectos")}>
        ir-proyectos
      </button>
      <button type="button" onClick={() => navigateTo("oficina")}>
        ir-oficina
      </button>
      <button type="button" onClick={goHome}>
        ir-home
      </button>
      <button
        type="button"
        onClick={() =>
          openProject("proyecto-05", "Casa Ejemplo — Arquitectura | 890 ARQ")
        }
      >
        abrir-05
      </button>
      <button type="button" onClick={closeProject}>
        cerrar-proyecto
      </button>
    </div>
  );
}

function renderWithInitial(
  initialSection: SectionId,
  initialProjectSlug: string | null = null
) {
  return render(
    <CanvasProvider
      initialSection={initialSection}
      initialProjectSlug={initialProjectSlug}
    >
      <CanvasProbe />
    </CanvasProvider>
  );
}

describe("CanvasContext routing e historial", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/");
    document.title = "890 ARQ — Inicio";
  });

  it("mantiene la duracion maestra del lienzo espacial en 1000ms", () => {
    expect(CANVAS_TRANSITION_MS).toBe(1000);
  });

  it("limpia el proyecto activo si el usuario vuelve al home y reingresa a proyectos antes de 1000ms", () => {
    renderWithInitial("home");

    fireEvent.click(screen.getByText("ir-proyectos"));
    expect(window.location.pathname).toBe("/proyectos");

    fireEvent.click(screen.getByText("abrir-05"));
    expect(window.location.pathname).toBe("/proyectos/proyecto-05");
    expect(screen.getByTestId("slug")).toHaveTextContent("proyecto-05");
    expect(document.title).toBe("Casa Ejemplo — Arquitectura | 890 ARQ");

    // vuelve al home y reingresa de inmediato sin esperar el temporizador de 1000ms
    fireEvent.click(screen.getByText("ir-home"));
    expect(window.location.pathname).toBe("/");

    fireEvent.click(screen.getByText("ir-proyectos"));
    expect(window.location.pathname).toBe("/proyectos");
    expect(screen.getByTestId("slug")).toHaveTextContent("none");
    expect(document.title).toBe("Proyectos | 890 ARQ");
  });

  it("impide que openProject o closeProject secuestren la url fuera de proyectos", () => {
    renderWithInitial("oficina");
    window.history.replaceState({}, "", "/oficina");

    fireEvent.click(screen.getByText("abrir-05"));
    expect(window.location.pathname).toBe("/oficina");
    expect(screen.getByTestId("slug")).toHaveTextContent("none");

    fireEvent.click(screen.getByText("cerrar-proyecto"));
    expect(window.location.pathname).toBe("/oficina");
  });

  it("restaura seccion, slug y document.title al recibir popstate hacia un proyecto ssr", () => {
    const ssrTitle = "Proyecto 12 — Regularización | 890 ARQ";
    window.history.replaceState({}, "", "/proyectos/proyecto-12");
    document.title = ssrTitle;

    renderWithInitial("proyectos", "proyecto-12");

    // navega a home y luego simula retroceso del navegador hacia /proyectos/proyecto-12
    fireEvent.click(screen.getByText("ir-home"));
    expect(window.location.pathname).toBe("/");

    act(() => {
      window.history.replaceState(
        { __title890: ssrTitle },
        "",
        "/proyectos/proyecto-12"
      );
      window.dispatchEvent(
        new PopStateEvent("popstate", { state: { __title890: ssrTitle } })
      );
    });

    expect(screen.getByTestId("section")).toHaveTextContent("proyectos");
    expect(screen.getByTestId("slug")).toHaveTextContent("proyecto-12");
    expect(document.title).toBe(ssrTitle);
  });
});
