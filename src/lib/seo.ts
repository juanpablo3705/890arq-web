import type { Metadata } from "next";
import { STUDIO_CONTACT } from "@/lib/site-contact";
import { ProjectItem, SectionId } from "@/types/domain";

export { STUDIO_CONTACT };

export const SITE_NAME = "890 ARQ";
export const ICON_VERSION = "890";
export const DEFAULT_SITE_URL = "https://890arq.cl";
export const DEFAULT_OG_IMAGE_PATH = "/images/OFI.D-1024x683.jpeg";
export const DEFAULT_OG_IMAGE_ALT =
  "Estudio de arquitectura y construcción 890 ARQ en la Región de Valparaíso, Chile";

// resuelve la url canonica del sitio priorizando configuracion explicita de entorno
export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    DEFAULT_SITE_URL,
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // ignora valores malformados y continua con el respaldo
    }
  }

  return DEFAULT_SITE_URL;
}

export function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const base = getSiteUrl();
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${normalized}`;
}

// serializa json-ld escapando caracteres que podrian cerrar el bloque script
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function getStudioDefaultOgImage() {
  return {
    url: toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH),
    width: 1024,
    height: 683,
    alt: DEFAULT_OG_IMAGE_ALT,
  };
}

function buildPageMetadata({
  title,
  absoluteTitle,
  description,
  path,
  ogType = "website",
  images,
  keywords,
}: {
  title: string;
  absoluteTitle?: string;
  description: string;
  path: string;
  ogType?: "website" | "article";
  images?: Array<{ url: string; width: number; height: number; alt: string }>;
  keywords?: string[];
}): Metadata {
  const resolvedImages =
    images && images.length > 0 ? images : [getStudioDefaultOgImage()];
  const fullTitle = absoluteTitle ?? `${title} | ${SITE_NAME}`;

  return {
    title: absoluteTitle ? { absolute: absoluteTitle } : title,
    description,
    keywords,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: ogType,
      locale: "es_CL",
      url: toAbsoluteUrl(path),
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      images: resolvedImages,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: resolvedImages.map((img) => ({
        url: img.url,
        alt: img.alt,
      })),
    },
  };
}

// metadatos globales compartidos en el root layout
export const ROOT_METADATA: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  applicationName: SITE_NAME,
  title: {
    default:
      "890 ARQ — Arquitectura, Construcción y Gestión Normativa en la Región de Valparaíso",
    template: "%s | 890 ARQ",
  },
  description:
    "Estudio de arquitectura, construcción, regularización municipal, tasaciones, especialidades técnicas y viviendas modulares en la Región de Valparaíso, Chile.",
  keywords: [
    "890 ARQ",
    "estudio de arquitectura Valparaíso",
    "arquitectos Viña del Mar",
    "construcción Región de Valparaíso",
    "regularización municipal",
    "Ley 20.898",
    "permiso de edificación",
    "viviendas modulares Chile",
    "especialidades técnicas arquitectura",
    "tasaciones inmobiliarias Valparaíso",
  ],
  authors: [{ name: "890 ARQ", url: getSiteUrl() }],
  creator: "890 ARQ",
  publisher: "890 ARQ",
  category: "architecture",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      {
        url: `/favicon.ico?v=${ICON_VERSION}`,
        sizes: "any",
        type: "image/x-icon",
      },
      {
        url: `/favicon-16x16.png?v=${ICON_VERSION}`,
        sizes: "16x16",
        type: "image/png",
      },
      {
        url: `/favicon-32x32.png?v=${ICON_VERSION}`,
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: `/favicon-48x48.png?v=${ICON_VERSION}`,
        sizes: "48x48",
        type: "image/png",
      },
      {
        url: `/icon.svg?v=${ICON_VERSION}`,
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
    shortcut: [
      {
        url: `/favicon.ico?v=${ICON_VERSION}`,
        type: "image/x-icon",
      },
    ],
    apple: [
      {
        url: `/apple-icon.png?v=${ICON_VERSION}`,
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  openGraph: {
    type: "website",
    locale: "es_CL",
    url: toAbsoluteUrl("/"),
    siteName: SITE_NAME,
    title:
      "890 ARQ — Arquitectura, Construcción y Gestión Normativa en la Región de Valparaíso",
    description:
      "Estudio de arquitectura, construcción, regularización municipal, especialidades técnicas y viviendas modulares en la Región de Valparaíso, Chile.",
    images: [getStudioDefaultOgImage()],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "890 ARQ — Arquitectura, Construcción y Gestión Normativa en la Región de Valparaíso",
    description:
      "Estudio de arquitectura, construcción, regularización municipal, especialidades técnicas y viviendas modulares en la Región de Valparaíso, Chile.",
    images: [
      {
        url: toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH),
        alt: DEFAULT_OG_IMAGE_ALT,
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const HOME_METADATA: Metadata = buildPageMetadata({
  title: "Inicio",
  absoluteTitle:
    "890 ARQ — Arquitectura, Construcción y Gestión Normativa en la Región de Valparaíso",
  description:
    "Oficina de arquitectura, construcción y gestión normativa municipal en la Región de Valparaíso, Chile. Diseño residencial y comercial, regularizaciones, especialidades técnicas y viviendas modulares.",
  path: "/",
});

export const PROYECTOS_METADATA: Metadata = buildPageMetadata({
  title: "Proyectos",
  description:
    "Portafolio de obras y proyectos de 890 ARQ en la Región de Valparaíso y Chile: arquitectura, regularización municipal, construcción, especialidades técnicas y viviendas modulares.",
  path: "/proyectos",
  keywords: [
    "proyectos arquitectura Valparaíso",
    "portafolio 890 ARQ",
    "casas Región de Valparaíso",
    "regularizaciones DOM",
    "construcción obras Chile",
    "viviendas modulares",
  ],
});

export const OFICINA_METADATA: Metadata = buildPageMetadata({
  title: "Oficina y Servicios",
  description:
    "Conoce al equipo de 890 ARQ Ltda. y 890 ARQ SpA en la Región de Valparaíso: diseño arquitectónico, tramitación municipal, ejecución de obra, asesoría técnica ITO y remodelaciones.",
  path: "/oficina",
  keywords: [
    "890 ARQ Ltda",
    "890 ARQ SpA",
    "equipo arquitectos Valparaíso",
    "servicios arquitectura y construcción",
    "inspección técnica de obra ITO",
  ],
});

export const CONTACTO_METADATA: Metadata = buildPageMetadata({
  title: "Contacto",
  description:
    "Contáctate con el estudio de arquitectura y construcción 890 ARQ en la Región de Valparaíso para proyectos de diseño, ejecución de obra, regularización o tramitación municipal.",
  path: "/contacto",
});

export const COTIZACIONES_METADATA: Metadata = buildPageMetadata({
  title: "Cotizaciones",
  description:
    "Solicita una cotización de arquitectura, construcción, regularización municipal o viviendas modulares con 890 ARQ en la Región de Valparaíso, Chile.",
  path: "/cotizaciones",
});

export const SECTION_TITLES: Record<SectionId, string> = {
  home: "890 ARQ — Arquitectura, Construcción y Gestión Normativa en la Región de Valparaíso",
  proyectos: "Proyectos | 890 ARQ",
  oficina: "Oficina y Servicios | 890 ARQ",
  contacto: "Contacto | 890 ARQ",
  cotizaciones: "Cotizaciones | 890 ARQ",
};

function selectProjectOgImages(project: ProjectItem) {
  const images: Array<{
    url: string;
    width: number;
    height: number;
    alt: string;
  }> = [];

  const landscapeHero = project.gallery.find(
    (item) => !item.isDrawing && item.width >= item.height
  );
  const firstMedia = landscapeHero ?? project.gallery[0];

  if (firstMedia?.url) {
    images.push({
      url: toAbsoluteUrl(firstMedia.url),
      width: firstMedia.width,
      height: firstMedia.height,
      alt: firstMedia.alt || `${project.title} — ${project.category}`,
    });
  }

  if (project.thumbnail) {
    const thumbUrl = toAbsoluteUrl(project.thumbnail);
    if (!images.some((img) => img.url === thumbUrl)) {
      images.push({
        url: thumbUrl,
        width: 900,
        height: 900,
        alt: `${project.title} — ${project.category}, ${project.cardLocation}`,
      });
    }
  }

  return images.length > 0 ? images : [getStudioDefaultOgImage()];
}

function truncateDescription(text: string, maxLength = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trimEnd()}…`;
}

// genera metadatos completos y open graph para cada proyecto individual
export function buildProjectMetadata(project: ProjectItem): Metadata {
  const description = truncateDescription(
    `${project.title} (${project.category}, ${project.cardLocation}, ${project.area}). ${project.caseDescription}`
  );
  const path = `/proyectos/${project.slug}`;

  return buildPageMetadata({
    title: `${project.title} — ${project.category}`,
    description,
    path,
    ogType: "article",
    images: selectProjectOgImages(project),
    keywords: [
      project.title,
      project.category,
      project.cardLocation,
      "890 ARQ",
      "arquitectura Chile",
    ],
  });
}

function resolveAddressRegion(location: string): string | undefined {
  if (/valpara[ií]so/i.test(location)) return "Región de Valparaíso";
  if (/araucan[ií]a/i.test(location)) return "Región de la Araucanía";
  if (/santiago/i.test(location)) return "Región Metropolitana de Santiago";
  return undefined;
}

function buildBreadcrumbList(
  pageUrl: string,
  items: Array<{ name: string; path: string }>
) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${pageUrl}#breadcrumb`,
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

// schema.org global del estudio de arquitectura y construccion en la region de valparaiso
export function buildGlobalStudioSchema(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const orgId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["ProfessionalService", "GeneralContractor"],
        "@id": orgId,
        name: SITE_NAME,
        alternateName: ["890 ARQ Ltda.", "890 ARQ SpA", "890ARQ"],
        legalName: "890 ARQ Ltda. / 890 ARQ SpA",
        url: siteUrl,
        logo: {
          "@type": "ImageObject",
          url: toAbsoluteUrl("/apple-icon.png"),
          width: 180,
          height: 180,
        },
        image: {
          "@type": "ImageObject",
          url: toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH),
          width: 1024,
          height: 683,
        },
        description:
          "Estudio de arquitectura y empresa constructora fundada en 2020 en la Región de Valparaíso, Chile. A través de 890 ARQ Ltda. y 890 ARQ SpA desarrollamos arquitectura, construcción, regularización municipal, especialidades técnicas, tasaciones inmobiliarias y viviendas modulares.",
        foundingDate: "2020",
        email: STUDIO_CONTACT.email,
        telephone: STUDIO_CONTACT.telephone,
        address: {
          "@type": "PostalAddress",
          addressRegion: "Región de Valparaíso",
          addressCountry: "CL",
        },
        areaServed: [
          {
            "@type": "AdministrativeArea",
            name: "Región de Valparaíso",
            containedInPlace: {
              "@type": "Country",
              name: "Chile",
            },
          },
          {
            "@type": "Country",
            name: "Chile",
          },
        ],
        founder: {
          "@type": "Person",
          name: "Victor Flores Aguilera",
          jobTitle: "CEO y Fundador 890ARQ",
          description: "Arquitecto PUCV, Tasador PUC",
        },
        employee: [
          {
            "@type": "Person",
            name: "Victor Flores Aguilera",
            jobTitle: "CEO y Fundador 890ARQ",
          },
          {
            "@type": "Person",
            name: "María Paz Zett",
            jobTitle: "Directora Área Construcción",
          },
          {
            "@type": "Person",
            name: "María José Espinosa",
            jobTitle: "Directora Área Arquitectura",
          },
          {
            "@type": "Person",
            name: "Juan Pablo Oyanedel",
            jobTitle: "Desarrollador web",
          },
        ],
        sameAs: [STUDIO_CONTACT.instagramUrl],
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "customer service",
            email: STUDIO_CONTACT.email,
            telephone: STUDIO_CONTACT.telephone,
            areaServed: "CL",
            availableLanguage: ["es"],
          },
        ],
        knowsAbout: [
          "Arquitectura residencial y comercial",
          "Construcción y ejecución de obras",
          "Regularización municipal y Ley 20.898",
          "Permisos de Edificación y Recepción Definitiva",
          "Subdivisión y fusión predial",
          "Especialidades técnicas sanitarias y estructurales",
          "Viviendas modulares",
          "Tasaciones inmobiliarias",
          "Inspección Técnica de Obra (ITO)",
        ],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Servicios de Arquitectura, Construcción y Gestión Normativa",
          itemListElement: [
            {
              "@type": "OfferCatalog",
              name: "Diseño y Gestión (Arquitectura)",
              itemListElement: [
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Diseño arquitectónico" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Paisajismo" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Gestión inmobiliaria" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Proyecto espacios públicos" } },
              ],
            },
            {
              "@type": "OfferCatalog",
              name: "Tramitación Municipal y Regularización",
              itemListElement: [
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Permiso de Edificación (obra mayor, menor y ampliación)" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Regularización Ley 20.898 (Ley del Mono)" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Recepción Municipal Definitiva" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Loteo, Subdivisión y Fusión predial" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Informe Favorable para la Construcción (IFE)" } },
              ],
            },
            {
              "@type": "OfferCatalog",
              name: "Ejecución de Obra y Remodelaciones",
              itemListElement: [
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Planificación y gestión de construcción" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Obra nueva residencial y comercial" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Remodelación parcial y total de obra" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Viviendas modulares" } },
              ],
            },
            {
              "@type": "OfferCatalog",
              name: "Especialidades Técnicas y Asesoría de Obra",
              itemListElement: [
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Supervisión e Inspección Técnica de Obra (ITO)" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Estudio de cabida e informe de habitabilidad" } },
                { "@type": "Offer", itemOffered: { "@type": "Service", name: "Proyectos de especialidades sanitarias, eléctricas y estructurales" } },
              ],
            },
          ],
        },
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: siteUrl,
        name: SITE_NAME,
        description:
          "Portal corporativo y portafolio de obras de 890 ARQ en la Región de Valparaíso, Chile.",
        inLanguage: "es-CL",
        publisher: {
          "@id": orgId,
        },
      },
    ],
  };
}

export function buildHomePageSchema(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const pageUrl = toAbsoluteUrl("/");

  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: SECTION_TITLES.home,
    description:
      "Oficina de arquitectura, construcción y gestión normativa municipal en la Región de Valparaíso, Chile.",
    inLanguage: "es-CL",
    isPartOf: { "@id": `${siteUrl}/#website` },
    about: { "@id": `${siteUrl}/#organization` },
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH),
      width: 1024,
      height: 683,
    },
  };
}

// schema.org de coleccion e indice del catalogo de proyectos
export function buildProjectsIndexSchema(
  projects: ProjectItem[]
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const pageUrl = toAbsoluteUrl("/proyectos");

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: SECTION_TITLES.proyectos,
        description:
          "Catálogo completo de proyectos de arquitectura, regularización, construcción, especialidades técnicas y viviendas modulares de 890 ARQ.",
        inLanguage: "es-CL",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${siteUrl}/#organization` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        mainEntity: { "@id": `${pageUrl}#itemlist` },
      },
      {
        "@type": "ItemList",
        "@id": `${pageUrl}#itemlist`,
        name: "Portafolio de Proyectos 890 ARQ",
        numberOfItems: projects.length,
        itemListElement: projects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: toAbsoluteUrl(`/proyectos/${project.slug}`),
          name: project.title,
          item: {
            "@type": "CreativeWork",
            "@id": `${toAbsoluteUrl(`/proyectos/${project.slug}`)}#project`,
            name: project.title,
            url: toAbsoluteUrl(`/proyectos/${project.slug}`),
            genre: project.category,
            image: toAbsoluteUrl(project.thumbnail),
            creator: { "@id": `${siteUrl}/#organization` },
          },
        })),
      },
      buildBreadcrumbList(pageUrl, [
        { name: "Inicio", path: "/" },
        { name: "Proyectos", path: "/proyectos" },
      ]),
    ],
  };
}

// schema.org individual por proyecto con obra, imagenes, ubicacion y ficha tecnica
export function buildProjectSchema(
  project: ProjectItem
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const projectUrl = toAbsoluteUrl(`/proyectos/${project.slug}`);
  const addressRegion = resolveAddressRegion(project.location);
  const ogHero = selectProjectOgImages(project)[0];

  const imageObjects: Array<Record<string, unknown>> = [
    {
      "@type": "ImageObject",
      url: toAbsoluteUrl(project.thumbnail),
      width: 900,
      height: 900,
      caption: `${project.title} — ${project.category}`,
    },
    ...project.gallery.map((item) => ({
      "@type": "ImageObject",
      url: toAbsoluteUrl(item.url),
      width: item.width,
      height: item.height,
      caption: item.caption || item.alt,
      name: item.alt,
    })),
  ];

  const primaryImage = ogHero
    ? {
        "@type": "ImageObject",
        url: ogHero.url,
        width: ogHero.width,
        height: ogHero.height,
        caption: ogHero.alt,
      }
    : imageObjects[0];

  const fullText = project.architectureRationale
    ? `${project.caseDescription} ${project.architectureRationale}`
    : project.caseDescription;

  const address: Record<string, string> = {
    "@type": "PostalAddress",
    addressCountry: "CL",
  };
  if (addressRegion) {
    address.addressRegion = addressRegion;
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${projectUrl}#webpage`,
        url: projectUrl,
        name: `${project.title} — ${project.category} | ${SITE_NAME}`,
        description: truncateDescription(project.caseDescription),
        inLanguage: "es-CL",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${projectUrl}#project` },
        mainEntity: { "@id": `${projectUrl}#project` },
        primaryImageOfPage: primaryImage,
        breadcrumb: { "@id": `${projectUrl}#breadcrumb` },
      },
      {
        "@type": "CreativeWork",
        "@id": `${projectUrl}#project`,
        identifier: `PROY ${project.code}`,
        name: project.title,
        alternateName: project.prefix
          ? `${project.prefix} ${project.name}`
          : project.name,
        url: projectUrl,
        inLanguage: "es-CL",
        genre: project.category,
        description: project.caseDescription,
        ...(project.architectureRationale
          ? { abstract: project.architectureRationale }
          : {}),
        text: fullText,
        keywords: [
          project.category,
          project.cardLocation,
          project.area,
          "890 ARQ",
        ].join(", "),
        creator: { "@id": `${siteUrl}/#organization` },
        provider: { "@id": `${siteUrl}/#organization` },
        contentLocation: {
          "@type": "Place",
          name: project.location,
          address,
          additionalProperty: project.specs.map((spec) => ({
            "@type": "PropertyValue",
            name: spec.label,
            value: spec.value,
          })),
        },
        image: imageObjects,
      },
      buildBreadcrumbList(projectUrl, [
        { name: "Inicio", path: "/" },
        { name: "Proyectos", path: "/proyectos" },
        { name: project.title, path: `/proyectos/${project.slug}` },
      ]),
    ],
  };
}

export function buildOficinaPageSchema(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const pageUrl = toAbsoluteUrl("/oficina");

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: SECTION_TITLES.oficina,
        description:
          "Historia, equipo profesional, visión y pilares de servicios de 890 ARQ Ltda. y 890 ARQ SpA en la Región de Valparaíso.",
        inLanguage: "es-CL",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: { "@id": `${siteUrl}/#organization` },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH),
          width: 1024,
          height: 683,
        },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      buildBreadcrumbList(pageUrl, [
        { name: "Inicio", path: "/" },
        { name: "Oficina", path: "/oficina" },
      ]),
    ],
  };
}

export function buildContactoPageSchema(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const pageUrl = toAbsoluteUrl("/contacto");

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ContactPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: SECTION_TITLES.contacto,
        description:
          "Formulario de contacto y canales directos de 890 ARQ en la Región de Valparaíso: correo electrónico, WhatsApp e Instagram.",
        inLanguage: "es-CL",
        isPartOf: { "@id": `${siteUrl}/#website` },
        mainEntity: { "@id": `${siteUrl}/#organization` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      buildBreadcrumbList(pageUrl, [
        { name: "Inicio", path: "/" },
        { name: "Contacto", path: "/contacto" },
      ]),
    ],
  };
}

export function buildCotizacionesPageSchema(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const pageUrl = toAbsoluteUrl("/cotizaciones");

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: SECTION_TITLES.cotizaciones,
        description:
          "Cotizaciones de arquitectura, construcción, regularización municipal y viviendas modulares con 890 ARQ en la Región de Valparaíso.",
        inLanguage: "es-CL",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${siteUrl}/#organization` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      buildBreadcrumbList(pageUrl, [
        { name: "Inicio", path: "/" },
        { name: "Cotizaciones", path: "/cotizaciones" },
      ]),
    ],
  };
}
