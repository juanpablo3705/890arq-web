import type { MetadataRoute } from "next";
import { PROJECTS_DATA } from "@/data/projects";
import { DEFAULT_OG_IMAGE_PATH, toAbsoluteUrl } from "@/lib/seo";

// mapa dinamico del sitio con las secciones principales y los 30 proyectos del catalogo
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const studioImage = toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: toAbsoluteUrl("/"),
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
      images: [studioImage],
    },
    {
      url: toAbsoluteUrl("/proyectos"),
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
      images: [studioImage],
    },
    {
      url: toAbsoluteUrl("/oficina"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
      images: [studioImage],
    },
    {
      url: toAbsoluteUrl("/contacto"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: toAbsoluteUrl("/cotizaciones"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  const projectRoutes: MetadataRoute.Sitemap = PROJECTS_DATA.map((project) => {
    const uniqueImages = Array.from(
      new Set(
        [project.thumbnail, ...project.gallery.map((item) => item.url)]
          .filter(Boolean)
          .map((img) => toAbsoluteUrl(img))
      )
    );

    return {
      url: toAbsoluteUrl(`/proyectos/${project.slug}`),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.75,
      images: uniqueImages,
    };
  });

  return [...staticRoutes, ...projectRoutes];
}
