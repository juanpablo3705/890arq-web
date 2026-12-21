import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("navegacion espacial, filtros y accesibilidad", () => {
  test("navega desde el home hacia proyectos, filtra tipologias y vuelve al inicio", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/890 ARQ/);

    await page.getByRole("button", { name: "Proyectos >" }).click();
    await expect(page).toHaveURL(/\/proyectos$/);
    await expect(page).toHaveTitle("Proyectos | 890 ARQ");

    const architectureBtn = page.getByRole("button", {
      name: "Arquitectura",
      exact: true,
    });
    await expect(architectureBtn).toHaveAttribute("aria-pressed", "false");

    await architectureBtn.click();
    await expect(architectureBtn).toHaveAttribute("aria-pressed", "true");

    // segundo click deselecciona el filtro
    await architectureBtn.click();
    await expect(architectureBtn).toHaveAttribute("aria-pressed", "false");

    await page.getByRole("button", { name: "Volver al inicio 890 ARQ" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("sincroniza url y titulo en entrada directa ssr a proyecto y boton atras", async ({
    page,
  }) => {
    await page.goto("/proyectos/proyecto-12");
    const initialTitle = await page.title();
    expect(initialTitle).toContain("| 890 ARQ");

    // abre y cierra el visor modal con animacion de entrada y salida en top-layer
    const zoomTrigger = page.getByRole("button", { name: /^ampliar:/i }).first();
    await zoomTrigger.click();
    const lightbox = page.locator("dialog.project-lightbox");
    await expect(lightbox).toBeVisible();
    await lightbox.getByRole("button", { name: /cerrar/i }).click();
    await expect(lightbox).toBeHidden();

    await page
      .getByRole("button", { name: /volver a proyectos/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/proyectos$/);
    await expect(page).toHaveTitle("Proyectos | 890 ARQ");

    await page.goBack();
    await expect(page).toHaveURL(/\/proyectos\/proyecto-12$/);
    await expect(page).toHaveTitle(initialTitle);
  });

  test("acopla los canales directos y expone el formulario en contacto", async ({
    page,
  }) => {
    await page.goto("/contacto");
    await expect(page).toHaveTitle("Contacto | 890 ARQ");

    await expect(
      page.getByRole("combobox", { name: /asunto/i })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Enviar correo electrónico" })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Enviar mensaje por Whatsapp" })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Visitar Instagram @890.arq" })
    ).toBeVisible();
  });

  test("devuelve 404 para slugs de proyectos inexistentes", async ({ page }) => {
    const response = await page.goto("/proyectos/slug-inexistente");
    expect(response?.status()).toBe(404);
  });

  test("mantiene cero errores de consola, csp, permissions-policy y preloads sin uso", async ({
    page,
  }) => {
    const issues: string[] = [];

    page.on("pageerror", (error) => {
      issues.push(`[pageerror] ${error.message}`);
    });

    page.on("console", (msg) => {
      const type = msg.type();
      if (type !== "error" && type !== "warning") return;
      const text = msg.text();

      // en ci sin supabase configurado, omite solo fallos de red hacia el host placeholder
      if (
        type === "error" &&
        /failed to load resource/i.test(text) &&
        msg.location().url.includes("placeholder.supabase.co")
      ) {
        return;
      }

      issues.push(`[console.${type}] ${text}`);
    });

    const routes = [
      "/",
      "/proyectos",
      "/proyectos/proyecto-12",
      "/oficina",
      "/contacto",
      "/cotizaciones",
    ];

    for (const route of routes) {
      const response = await page.goto(route, { waitUntil: "networkidle" });
      expect(response?.status(), `status inesperado en ${route}`).toBe(200);
      await page.waitForTimeout(400);
    }

    expect(
      issues,
      `incidencias de consola/csp/preload detectadas:\n${issues.join("\n")}`
    ).toEqual([]);
  });

  test("respeta prefers-reduced-motion sin animaciones bloqueantes ni secuestro de scroll", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });

    const metrics = await page.evaluate(() => {
      const fadeEl = document.querySelector(".site-initial-fade");
      const canvasEl = document.querySelector(".site-initial-fade > div > div");
      return {
        initialFadeAnim: fadeEl ? getComputedStyle(fadeEl).animationName : null,
        canvasTransitionDur: canvasEl
          ? getComputedStyle(canvasEl).transitionDuration
          : null,
      };
    });

    expect(metrics.initialFadeAnim).toBe("none");
    expect(metrics.canvasTransitionDur).toBe("0s");

    await page.getByRole("button", { name: "Proyectos >" }).click();
    await expect(page).toHaveURL(/\/proyectos$/);

    await page.getByRole("button", { name: "Volver al inicio 890 ARQ" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("auditoria axe wcag a/aa sin violaciones criticas o serias en vistas principales", async ({
    page,
  }) => {
    const routes = [
      { path: "/", landmark: 'section[aria-label="Inicio 890 ARQ"]' },
      {
        path: "/proyectos",
        landmark: 'section[aria-label="Proyectos 890 ARQ"]',
      },
      { path: "/oficina", landmark: 'section[aria-label="Oficina 890 ARQ"]' },
      {
        path: "/contacto",
        landmark: 'section[aria-label="Contacto 890 ARQ"]',
      },
    ];

    for (const route of routes) {
      await page.goto(route.path);
      await page.locator(route.landmark).waitFor({ state: "visible" });

      const results = await new AxeBuilder({ page })
        .include(route.landmark)
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      const blocking = results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious"
      );

      expect(
        blocking,
        `violaciones a11y en ${route.path}: ${blocking
          .map((v) => `${v.id} (${v.impact}): ${v.help}`)
          .join("; ")}`
      ).toEqual([]);
    }
  });
});
