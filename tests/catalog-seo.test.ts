import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import sitemap from "@/app/sitemap";
import { CATEGORIES, CATEGORY_THEMES } from "@/data/project-categories";
import { PROJECTS_DATA } from "@/data/projects";
import {
  buildContactoPageSchema,
  buildCotizacionesPageSchema,
  buildGlobalStudioSchema,
  buildHomePageSchema,
  buildOficinaPageSchema,
  buildProjectMetadata,
  buildProjectSchema,
  buildProjectsIndexSchema,
  getSiteUrl,
  ROOT_METADATA,
  serializeJsonLd,
} from "@/lib/seo";
import { getStorageUrl } from "@/lib/storage";
import { ProjectLayoutVariant } from "@/types/domain";

const SUPPORTED_LAYOUTS: ReadonlySet<ProjectLayoutVariant> = new Set([
  "panoramic-essay",
  "asymmetric-dossier",
  "atelier-diptych",
  "split-monograph",
  "cinematic-walkthrough",
  "blueprint-atlas",
  "minimal-plate",
  "technical-blueprint",
  "modular-triptych",
]);

function assertValidHttpUrl(raw: string, context: string) {
  expect(raw, `${context} no debe estar vacia`).toBeTruthy();
  const parsed = new URL(raw);
  expect(["http:", "https:"]).toContain(parsed.protocol);
  expect(parsed.pathname, `${context} no debe tener barras dobles`).not.toMatch(
    /\/\//
  );
}

// verifica recursivamente ausencia de valores undefined o cadenas "undefined"
function assertNoUndefinedDeep(value: unknown, path = "root") {
  expect(value, `${path} no puede ser undefined`).not.toBeUndefined();
  if (typeof value === "string") {
    expect(value, `${path} no debe contener 'undefined'`).not.toContain(
      "undefined"
    );
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) =>
      assertNoUndefinedDeep(item, `${path}[${idx}]`)
    );
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      assertNoUndefinedDeep(nested, `${path}.${key}`);
    }
  }
}

describe("integridad de storage, catalogo, sitemap y seo", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("storage.ts", () => {
    it("construye urls publicas validas y respeta urls absolutas", () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co/";
      expect(getStorageUrl("")).toBe("");
      expect(getStorageUrl("https://cdn.ejemplo.cl/foto.webp")).toBe(
        "https://cdn.ejemplo.cl/foto.webp"
      );
      expect(getStorageUrl("/portadas/01.webp")).toBe(
        "https://demo.supabase.co/storage/v1/object/public/proyectos-media/portadas/01.webp"
      );

      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      expect(getStorageUrl("portadas/02.webp")).toBe(
        "https://placeholder.supabase.co/storage/v1/object/public/proyectos-media/portadas/02.webp"
      );
    });
  });

  describe("catalogo de proyectos y categorias", () => {
    it("contiene proyectos con slugs, ids y codigos unicos en formato valido", () => {
      const total = PROJECTS_DATA.length;
      expect(total).toBeGreaterThan(0);

      const slugs = new Set(PROJECTS_DATA.map((p) => p.slug));
      const ids = new Set(PROJECTS_DATA.map((p) => p.id));
      const codes = new Set(PROJECTS_DATA.map((p) => p.code));

      expect(slugs.size).toBe(total);
      expect(ids.size).toBe(total);
      expect(codes.size).toBe(total);

      for (const project of PROJECTS_DATA) {
        // exige slugs kebab-case semanticos (no placeholders proyecto-XX)
        expect(project.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
        expect(project.slug).not.toMatch(/^proyecto-\d+$/);
        expect(project.code.trim().length).toBeGreaterThan(0);
      }
    });

    it("valida categorias, temas, los 9 layouts soportados y portadas/galerias", () => {
      const validCategories = new Set(CATEGORIES);
      expect(CATEGORIES).toHaveLength(5);

      for (const category of CATEGORIES) {
        const theme = CATEGORY_THEMES[category];
        expect(theme).toBeDefined();
        expect(theme.highlightBg).toMatch(/^#[0-9A-F]{6}$/i);
        expect(theme.highlightText).toMatch(/^#[0-9A-F]{6}$/i);
        expect(theme.boxBorder).toMatch(/^#[0-9A-F]{6}$/i);
        expect(theme.boxText).toMatch(/^#[0-9A-F]{6}$/i);
        expect(theme.hoverAccent).toMatch(/^#[0-9A-F]{6}$/i);
      }

      for (const project of PROJECTS_DATA) {
        expect(validCategories.has(project.category)).toBe(true);
        expect(SUPPORTED_LAYOUTS.has(project.layout)).toBe(true);
        assertValidHttpUrl(project.thumbnail, `${project.slug}.thumbnail`);

        expect(project.title.trim().length).toBeGreaterThan(0);
        expect(project.name.trim().length).toBeGreaterThan(0);
        expect(project.location.trim().length).toBeGreaterThan(0);
        expect(project.cardLocation.trim().length).toBeGreaterThan(0);
        expect(project.area.trim().length).toBeGreaterThan(0);
        expect(project.caseDescription.trim().length).toBeGreaterThan(20);
        expect(project.specs.length).toBeGreaterThan(0);

        for (const spec of project.specs) {
          expect(spec.label.trim().length).toBeGreaterThan(0);
          expect(spec.value.trim().length).toBeGreaterThan(0);
        }

        for (const media of project.gallery) {
          expect(media.path.trim().length).toBeGreaterThan(0);
          assertValidHttpUrl(media.url, `${project.slug}:${media.path}`);
          expect(media.alt.trim().length).toBeGreaterThan(0);
          expect(media.width).toBeGreaterThan(0);
          expect(media.height).toBeGreaterThan(0);
        }
      }
    });
  });

  describe("sitemap.ts", () => {
    it("genera todas las rutas esperadas sin duplicados ni urls malformadas", () => {
      process.env.NEXT_PUBLIC_SITE_URL = "https://890arq.cl";
      const entries = sitemap();

      expect(entries).toHaveLength(5 + PROJECTS_DATA.length);

      const urls = entries.map((entry) => entry.url);
      expect(new Set(urls).size).toBe(entries.length);

      const expectedStatic = [
        "https://890arq.cl/",
        "https://890arq.cl/proyectos",
        "https://890arq.cl/oficina",
        "https://890arq.cl/contacto",
        "https://890arq.cl/cotizaciones",
      ];
      for (const expected of expectedStatic) {
        expect(urls).toContain(expected);
      }

      for (const project of PROJECTS_DATA) {
        const expectedUrl = `https://890arq.cl/proyectos/${project.slug}`;
        const entry = entries.find((item) => item.url === expectedUrl);
        expect(entry, `falta ruta en sitemap: ${expectedUrl}`).toBeDefined();
        expect(entry?.images?.length).toBeGreaterThan(0);
        expect(entry?.images).toContain(project.thumbnail);
        expect(new Set(entry?.images).size).toBe(entry?.images?.length);
      }

      for (const entry of entries) {
        assertValidHttpUrl(entry.url, "sitemap.url");
        for (const img of entry.images ?? []) {
          assertValidHttpUrl(img, `sitemap.image:${entry.url}`);
        }
      }
    });
  });

  describe("seo.ts y generadores JSON-LD", () => {
    it("resuelve getSiteUrl con prioridad NEXT_PUBLIC_SITE_URL > VERCEL > fallback", () => {
      process.env.NEXT_PUBLIC_SITE_URL = "https://custom.890arq.cl/path";
      process.env.VERCEL_PROJECT_PRODUCTION_URL = "preview.vercel.app";
      expect(getSiteUrl()).toBe("https://custom.890arq.cl");

      process.env.NEXT_PUBLIC_SITE_URL = "url-invalida";
      expect(getSiteUrl()).toBe("https://preview.vercel.app");

      delete process.env.NEXT_PUBLIC_SITE_URL;
      delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
      expect(getSiteUrl()).toBe("https://890arq.cl");
    });

    it("serializa JSON-LD escapando etiquetas y separadores unicode", () => {
      const serialized = serializeJsonLd({
        name: "890 </script><script>alert(1)</script>\u2028\u2029",
      });
      expect(serialized).not.toContain("</script>");
      expect(serialized).not.toContain("\u2028");
      expect(serialized).not.toContain("\u2029");
      expect(serialized).toContain("\\u003c/script>");
      expect(() => JSON.parse(serialized)).not.toThrow();
    });

    it("genera esquemas globales y de secciones validos sin undefined", () => {
      process.env.NEXT_PUBLIC_SITE_URL = "https://890arq.cl";

      const schemas = [
        { name: "global", data: buildGlobalStudioSchema() },
        { name: "home", data: buildHomePageSchema() },
        {
          name: "proyectosIndex",
          data: buildProjectsIndexSchema(PROJECTS_DATA),
        },
        { name: "oficina", data: buildOficinaPageSchema() },
        { name: "contacto", data: buildContactoPageSchema() },
        { name: "cotizaciones", data: buildCotizacionesPageSchema() },
      ];

      for (const { name, data } of schemas) {
        assertNoUndefinedDeep(data, name);
        expect(data["@context"]).toBe("https://schema.org");

        const roundTripped = JSON.parse(serializeJsonLd(data));
        expect(roundTripped["@context"]).toBe("https://schema.org");
      }

      const globalSerialized = serializeJsonLd(buildGlobalStudioSchema());
      expect(globalSerialized).toContain(
        "Informe Favorable para la Construcción (IFC)"
      );
      expect(globalSerialized).not.toContain("(IFE)");

      const indexGraph = buildProjectsIndexSchema(PROJECTS_DATA)[
        "@graph"
      ] as Array<Record<string, unknown>>;
      const itemList = indexGraph.find((node) => node["@type"] === "ItemList");
      expect(itemList?.numberOfItems).toBe(PROJECTS_DATA.length);
    });

    it("genera JSON-LD y metadatos Open Graph consistentes para todo el catalogo", () => {
      process.env.NEXT_PUBLIC_SITE_URL = "https://890arq.cl";

      for (const project of PROJECTS_DATA) {
        const schema = buildProjectSchema(project);
        const metadata = buildProjectMetadata(project);

        assertNoUndefinedDeep(schema, `${project.slug}.schema`);
        expect(schema["@context"]).toBe("https://schema.org");

        const serialized = serializeJsonLd(schema);
        expect(serialized).not.toContain("ArchitecturalStructure");
        expect(() => JSON.parse(serialized)).not.toThrow();

        const graph = schema["@graph"] as Array<Record<string, unknown>>;
        const webPage = graph.find((node) => node["@type"] === "WebPage");
        const work = graph.find((node) => node["@type"] === "CreativeWork");
        const breadcrumb = graph.find(
          (node) => node["@type"] === "BreadcrumbList"
        );

        expect(webPage).toBeDefined();
        expect(work).toBeDefined();
        expect(breadcrumb).toBeDefined();

        expect("additionalProperty" in (work ?? {})).toBe(false);
        const place = work?.contentLocation as Record<string, unknown>;
        expect(place?.["@type"]).toBe("Place");
        expect(Array.isArray(place?.additionalProperty)).toBe(true);
        expect((place?.additionalProperty as unknown[]).length).toBe(
          project.specs.length
        );

        const ogImages = metadata.openGraph?.images;
        const firstOg = Array.isArray(ogImages) ? ogImages[0] : ogImages;
        const firstOgUrl =
          typeof firstOg === "string"
            ? firstOg
            : firstOg instanceof URL
              ? firstOg.toString()
              : firstOg?.url?.toString();

        const primaryImage = webPage?.primaryImageOfPage as { url?: string };
        expect(primaryImage?.url).toBe(firstOgUrl);
        expect(metadata.alternates?.canonical).toBe(
          `/proyectos/${project.slug}`
        );
      }
    });
  });

  describe("favicons y manifest.ts", () => {
    function publicAssetExists(urlWithQuery: string): boolean {
      const pathname = urlWithQuery.split("?")[0].replace(/^\/+/, "");
      return existsSync(resolve(process.cwd(), "public", pathname));
    }

    it("expone iconos explicitos sin duplicados en src/app y todos existen en public/", () => {
      const icons = ROOT_METADATA.icons;
      const isIconsObject =
        Boolean(icons) &&
        typeof icons === "object" &&
        !Array.isArray(icons) &&
        !(icons instanceof URL);
      expect(isIconsObject).toBe(true);
      if (
        !icons ||
        typeof icons !== "object" ||
        Array.isArray(icons) ||
        icons instanceof URL
      ) {
        return;
      }

      const toUrls = (
        value: typeof icons.icon | typeof icons.shortcut | typeof icons.apple
      ): string[] => {
        const list = Array.isArray(value) ? value : value ? [value] : [];
        return list.map((item) =>
          typeof item === "string"
            ? item
            : item instanceof URL
              ? item.toString()
              : item.url.toString()
        );
      };

      const iconUrls = toUrls(icons.icon);
      const shortcutUrls = toUrls(icons.shortcut);
      const appleUrls = toUrls(icons.apple);

      expect(iconUrls.some((u) => u.startsWith("/favicon.ico?"))).toBe(true);
      expect(iconUrls.some((u) => u.startsWith("/favicon-16x16.png?"))).toBe(
        true
      );
      expect(iconUrls.some((u) => u.startsWith("/favicon-32x32.png?"))).toBe(
        true
      );
      expect(iconUrls.some((u) => u.startsWith("/favicon-48x48.png?"))).toBe(
        true
      );
      expect(iconUrls.some((u) => u.startsWith("/icon.svg?"))).toBe(true);
      expect(shortcutUrls.some((u) => u.startsWith("/favicon.ico?"))).toBe(
        true
      );
      expect(appleUrls.some((u) => u.startsWith("/apple-icon.png?"))).toBe(
        true
      );

      for (const url of [...iconUrls, ...shortcutUrls, ...appleUrls]) {
        expect(publicAssetExists(url), `falta archivo en public/: ${url}`).toBe(
          true
        );
      }

      // evita colision con las convenciones automaticas de nextjs en src/app
      expect(existsSync(resolve(process.cwd(), "src/app/favicon.ico"))).toBe(
        false
      );
      expect(existsSync(resolve(process.cwd(), "src/app/icon.svg"))).toBe(
        false
      );
      expect(existsSync(resolve(process.cwd(), "src/app/apple-icon.png"))).toBe(
        false
      );
    });

    it("genera manifest.webmanifest valido con iconos existentes en public/", () => {
      const data = manifest();
      expect(data.short_name).toBe("890 ARQ");
      expect(data.start_url).toBe("/");
      expect(data.icons?.length).toBeGreaterThanOrEqual(3);

      for (const icon of data.icons ?? []) {
        expect(
          publicAssetExists(icon.src),
          `falta icono del manifest en public/: ${icon.src}`
        ).toBe(true);
      }
    });
  });
});
