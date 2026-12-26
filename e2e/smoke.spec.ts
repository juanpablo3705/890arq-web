import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PROJECTS_DATA } from "../src/data/projects";

// toma un proyecto real con galeria desde el catalogo para no depender de un slug fijo
const SAMPLE_PROJECT =
  PROJECTS_DATA.find((item) => item.gallery.length > 0) ?? PROJECTS_DATA[0];
const SAMPLE_PROJECT_PATH = `/proyectos/${SAMPLE_PROJECT.slug}`;

test.describe("navegacion espacial, filtros y accesibilidad", () => {
  test("navega desde el home hacia proyectos, filtra tipologias y vuelve al inicio", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/890 ARQ/);

    await page.getByRole("link", { name: "Proyectos >" }).click();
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

    await page.getByRole("link", { name: "Volver al inicio 890 ARQ" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("sincroniza url y titulo en entrada directa ssr a proyecto y boton atras", async ({
    page,
  }) => {
    await page.goto(SAMPLE_PROJECT_PATH);
    const initialTitle = await page.title();
    expect(initialTitle).toContain("| 890 ARQ");

    // abre y cierra el visor modal con animacion de entrada y salida en top-layer
    const zoomTrigger = page.getByRole("button", { name: /^ampliar:/i }).first();
    await zoomTrigger.click();
    const lightbox = page.locator("dialog.project-lightbox");
    await expect(lightbox).toBeVisible();
    const openDuration = await lightbox.evaluate(
      (el) => getComputedStyle(el).transitionDuration
    );
    expect(openDuration).toBe("0.5s");
    await lightbox.getByRole("button", { name: /cerrar/i }).click();
    await expect(lightbox).toBeHidden();
    const closeDuration = await lightbox.evaluate(
      (el) => getComputedStyle(el).transitionDuration
    );
    expect(closeDuration).toBe("0.5s");

    await page
      .getByRole("link", { name: /volver a proyectos/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/proyectos$/);
    await expect(page).toHaveTitle("Proyectos | 890 ARQ");

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${SAMPLE_PROJECT_PATH}$`));
    await expect(page).toHaveTitle(initialTitle);
  });

  test("acopla los canales directos y expone el formulario en contacto", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Contacto >" }).click();
    await expect(page).toHaveURL(/\/contacto$/);
    await expect(page).toHaveTitle("Contacto | 890 ARQ");

    await expect(
      page.getByRole("combobox", { name: /asunto/i })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Enviar correo electrónico" })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Enviar mensaje por WhatsApp" })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Visitar Instagram @890.arq" })
    ).toBeVisible();

    // verifica que las etiquetas acopladas queden completamente visibles tras aterrizar (1000ms)
    await page.waitForFunction(() => {
      const labels = Array.from(
        document.querySelectorAll(".contacto-channel-label")
      );
      return (
        labels.length === 3 &&
        labels.every((el) => el.getAttribute("data-visible") === "true")
      );
    });
  });

  test("expone favicons oficiales y manifest validos sin conflicto en todas las rutas", async ({
    page,
    request,
  }) => {
    for (const route of ["/", "/proyectos"]) {
      await page.goto(route);

      const links = await page.evaluate(() => {
        return Array.from(
          document.head.querySelectorAll(
            'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"], link[rel="manifest"]'
          )
        ).map((el) => ({
          rel: el.getAttribute("rel"),
          href: el.getAttribute("href"),
          type: el.getAttribute("type"),
          sizes: el.getAttribute("sizes"),
        }));
      });

      expect(links.some((l) => l.rel === "shortcut icon")).toBe(true);
      expect(
        links.some((l) => l.rel === "icon" && l.type === "image/x-icon")
      ).toBe(true);
      expect(
        links.some(
          (l) =>
            l.rel === "icon" && l.type === "image/png" && l.sizes === "16x16"
        )
      ).toBe(true);
      expect(
        links.some(
          (l) =>
            l.rel === "icon" && l.type === "image/png" && l.sizes === "32x32"
        )
      ).toBe(true);
      expect(
        links.some((l) => l.rel === "icon" && l.type === "image/svg+xml")
      ).toBe(true);
      expect(links.some((l) => l.rel === "apple-touch-icon")).toBe(true);
      expect(links.some((l) => l.rel === "manifest")).toBe(true);

      // no debe existir inyeccion duplicada de hashes internos de nextjs
      for (const link of links) {
        expect(link.href).toBeTruthy();
        expect(link.href).not.toMatch(/\?(favicon|icon|apple-icon)\./);
      }
    }

    const assetPaths = [
      "/favicon.ico",
      "/favicon.ico?v=890",
      "/favicon-16x16.png?v=890",
      "/favicon-32x32.png?v=890",
      "/favicon-48x48.png?v=890",
      "/icon.svg?v=890",
      "/apple-icon.png?v=890",
      "/icon-192.png?v=890",
      "/icon-512.png?v=890",
      "/manifest.webmanifest",
    ];

    for (const path of assetPaths) {
      const res = await request.get(path);
      expect(res.status(), `status inesperado para ${path}`).toBe(200);
      expect(
        res.headers()["cross-origin-resource-policy"],
        `corp inesperado en ${path}`
      ).toBe("cross-origin");
    }

    const manifestRes = await request.get("/manifest.webmanifest");
    const manifestJson = (await manifestRes.json()) as {
      short_name?: string;
      icons?: Array<{ src: string }>;
    };
    expect(manifestJson.short_name).toBe("890 ARQ");
    expect(manifestJson.icons?.length).toBeGreaterThanOrEqual(3);
  });

  test("devuelve 404 de marca para slugs de proyectos inexistentes", async ({
    page,
  }) => {
    const response = await page.goto("/proyectos/slug-inexistente");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: /página no encontrada/i })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /ir al inicio/i })
    ).toBeVisible();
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
      SAMPLE_PROJECT_PATH,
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

  test("reproduce el fade inicial de 0 a 100 en 500ms al cargar el home", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const log: Array<{
        state: string | undefined;
        opacity: string | null;
        transitionDuration: string | null;
      }> = [];
      (window as unknown as { __revealLog: typeof log }).__revealLog = log;

      const record = () => {
        const root = document.documentElement;
        const el = document.querySelector(".site-initial-fade");
        const style = el ? getComputedStyle(el) : null;
        log.push({
          state: root?.dataset.siteReveal,
          opacity: style ? style.opacity : null,
          transitionDuration: style ? style.transitionDuration : null,
        });
      };

      const observer = new MutationObserver(() => record());
      observer.observe(document, {
        subtree: true,
        attributes: true,
        attributeFilter: ["data-site-reveal"],
      });
      document.addEventListener("DOMContentLoaded", record);
    });

    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForFunction(() => {
      const el = document.querySelector(".site-initial-fade");
      return (
        document.documentElement.dataset.siteReveal === "ready" &&
        el !== null &&
        getComputedStyle(el).opacity === "1"
      );
    });

    const log = await page.evaluate(
      () =>
        (
          window as unknown as {
            __revealLog: Array<{
              state: string | undefined;
              opacity: string | null;
              transitionDuration: string | null;
            }>;
          }
        ).__revealLog
    );

    const sawPendingZero = log.some(
      (entry) => entry.state === "pending" && entry.opacity === "0"
    );
    const sawReadyTransition = log.some(
      (entry) =>
        entry.state === "ready" && entry.transitionDuration === "0.5s"
    );
    const canvasTransitionDuration = await page.evaluate(() => {
      const canvasEl = document.querySelector("[data-spatial-canvas]");
      return canvasEl ? getComputedStyle(canvasEl).transitionDuration : null;
    });

    expect(sawPendingZero).toBe(true);
    expect(sawReadyTransition).toBe(true);
    expect(canvasTransitionDuration).toBe("1s");
  });

  test("respeta prefers-reduced-motion sin animaciones bloqueantes ni secuestro de scroll", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });

    const metrics = await page.evaluate(() => {
      const fadeEl = document.querySelector(".site-initial-fade");
      const canvasEl = document.querySelector("[data-spatial-canvas]");
      const fadeStyle = fadeEl ? getComputedStyle(fadeEl) : null;
      return {
        siteReveal: document.documentElement.dataset.siteReveal ?? null,
        initialFadeOpacity: fadeStyle ? fadeStyle.opacity : null,
        initialFadeAnim: fadeStyle ? fadeStyle.animationName : null,
        initialFadeTransitionDur: fadeStyle
          ? fadeStyle.transitionDuration
          : null,
        canvasTransitionDur: canvasEl
          ? getComputedStyle(canvasEl).transitionDuration
          : null,
      };
    });

    expect(metrics.siteReveal).toBeNull();
    expect(metrics.initialFadeOpacity).toBe("1");
    expect(metrics.initialFadeAnim).toBe("none");
    expect(metrics.initialFadeTransitionDur).toBe("0s");
    expect(metrics.canvasTransitionDur).toBe("0s");

    await page.getByRole("link", { name: "Proyectos >" }).click();
    await expect(page).toHaveURL(/\/proyectos$/);

    await page.getByRole("link", { name: "Volver al inicio 890 ARQ" }).click();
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
      {
        path: SAMPLE_PROJECT_PATH,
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
      await page.waitForFunction(() => {
        const el = document.querySelector(".site-initial-fade");
        return el !== null && getComputedStyle(el).opacity === "1";
      });

      const results = await new AxeBuilder({ page })
        .include(route.landmark)
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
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
