### 890 ARQ — Sitio Web Corporativo (v2.0)

Repositorio de la segunda versión (v2.0) del portal corporativo y portafolio de obras de **890 ARQ**, oficina de arquitectura, construcción y gestión normativa municipal en la Región de Valparaíso, Chile. El proyecto reconstruye desde cero la plataforma original ([www.890arq.cl](http://www.890arq.cl), dominio definitivo al que migrará esta versión, previamente basada en WordPress, PHP y Elementor) sobre una arquitectura moderna de generación estática (SSG) construida con Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Supabase y Resend.

---

### Enlace de Producción

* **Producción actual:** [https://890arq-web.vercel.app](https://890arq-web.vercel.app)
* **Dominio definitivo (sitio actual en migración):** [www.890arq.cl](http://www.890arq.cl)

---

### Estructura del Sitio

La interfaz está construida con HTML semántico y Tailwind CSS v4, sin librerías externas de componentes UI ni motores JavaScript de animación. Utiliza la tipografía monoespaciada `IBM Plex Mono` cargada mediante `next/font/google` (con precarga selectiva de pesos regulares y cursiva diferida para no competir en `<head>`), una paleta editorial monocromática de alto contraste (`#FFFFFF` / `#000000`) con acento corporativo `#E60000` y cinco claves cromáticas por tipología de proyecto, difuminación inicial pura de `500ms` al cargar el sitio y transiciones sincronizadas ejecutadas en CSS nativo.

El sitio se articula sobre un **lienzo espacial interactivo en cruz** acelerado por hardware (`1000ms cubic-bezier(0.22, 1, 0.36, 1)`) con un marco corporativo fijo (logotipo `890 / ARQ` superior izquierdo para volver al inicio y accesos directos en formación en "L") que conecta cinco secciones indexables:

* **Inicio (`/`):** Nodo central en cruz con los cuatro accesos cardinales y el emblema `890 / ARQ` con animación de vaivén en GPU (pausada automáticamente al abandonar la vista principal).
* **Proyectos (`/proyectos` y `/proyectos/[slug]`):** Catálogo escalable dinámicamente —actualmente con **30 obras y proyectos**— en grilla editorial de hasta 3 columnas con franja cromática vertical y ficha técnica resumida. Incluye filtrado interactivo (*toggle*) por cinco tipologías (*Arquitectura*, *Regularización*, *Construcción*, *Especialidades técnicas* y *Viviendas modulares*) con difuminación escalonada (`240ms` de salida / `500ms` de entrada), rutas estáticas individuales generadas automáticamente bajo **9 arquitecturas editoriales** con medios WebP alojados en Supabase Storage, visor modal nativo `<dialog>` en *top-layer* con fade puro de `500ms` (`@starting-style`) y **lupa óptica circular en GPU** ajustable con la rueda del ratón (`1.8×` a `5.0×`).
* **Oficina y Servicios (`/oficina`):** Sección unificada en flujo vertical continuo que reúne la reseña institucional (`890 ARQ Ltda.` y `890 ARQ SpA`), cuadrícula de equipo con tarjetas giratorias 3D accesibles, declaración de visión, mapa conceptual interactivo en `<canvas>` 2D + nodos HTML acelerados por GPU y el desglose técnico de los cinco pilares de servicios.
* **Contacto (`/contacto`):** Formulario transaccional con selector *combobox* estilizado en CSS nativo (`appearance: base-select`), validación en servidor con foco automático al primer campo inválido y una coreografía GPU sincronizada (`1000ms`) que desplaza los tres accesos directos (correo electrónico, WhatsApp e Instagram) desde la esquina inferior derecha hacia la columna lateral de contacto.
* **Cotizaciones (`/cotizaciones`):** Brazo sur reservado y enlazado dentro de la estructura espacial y el SEO del sitio para el módulo de cotizaciones, actualmente en desarrollo.

Toda la navegación espacial mantiene sincronización bidireccional con el historial del navegador (`history.pushState` / `popstate`), actualizando URL, `document.title` y aplicando difuminación de `500ms` al avanzar o retroceder entre vistas de proyectos. Además, gestiona `inert` en los paneles fuera de pantalla, oculta visualmente las barras de scroll durante los desplazamientos del lienzo y degrada automáticamente las animaciones y transiciones cuando está activa la preferencia `prefers-reduced-motion`.

---

### Backend, Contacto y Seguridad

El formulario de contacto se procesa íntegramente mediante Server Actions de Next.js sin exponer credenciales ni rutas públicas de escritura directa a base de datos. Cada envío pasa por validación estricta de esquemas con **Zod v4** y ejecuta en paralelo (`Promise.allSettled`) el respaldo en PostgreSQL (**Supabase**) y el despacho de notificaciones HTML mediante **Resend**, garantizando tolerancia a fallos parciales.

En PostgreSQL, la tabla de respaldo opera con **Row Level Security (RLS)** habilitado y denegación por defecto (sin políticas públicas de lectura ni escritura desde cliente; las inserciones se realizan exclusivamente desde servidor), mientras que las portadas y galerías se sirven desde un bucket público dedicado de **Supabase Storage** con rutas estrictamente acotadas en la configuración de imágenes.

La capa defensiva incorpora verificación de origen en servidor (`sec-fetch-site` y coincidencia `origin`/`host`), campo *honeypot* invisible, tiempo mínimo de llenado, limitación de tasa por IP en ventana de 15 minutos, escape HTML contra XSS en el cuerpo del correo, sanitización de saltos de línea (`\r\n`) en cabeceras de asunto y cabeceras HTTP de seguridad estrictas (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy` con apertura acotada a imágenes públicas Open Graph, favicons/íconos y `/manifest.webmanifest`, `Permissions-Policy` limpia sin directivas obsoletas y `Referrer-Policy`, sin `X-Powered-By`). Los canales públicos del estudio están centralizados con degradación segura y la configuración se documenta mediante la plantilla `.env.example`.

---

### SEO Técnico, Rendimiento y Calidad (QA)

* **SEO técnico, íconos y datos estructurados:** Configuración de `metadataBase` resuelta dinámicamente según entorno, enlaces canónicos por ruta, metadatos Open Graph y Twitter Cards dedicados por sección y por proyecto, set completo de favicons e íconos oficiales (`favicon.ico` multi-resolución `16/32/48`, PNG `16×16` a `512×512`, `apple-icon.png`, `icon.svg`) y manifiesto web (`/manifest.webmanifest`) para navegadores, marcadores y accesos directos, archivos `robots.txt` y `sitemap.xml` generados dinámicamente (`35` rutas y `151` imágenes, 100% resilientes en CI sin dependencia de base de datos en compilación) y datos estructurados JSON-LD (`ProfessionalService`, `GeneralContractor`, `WebSite`, `CollectionPage`, `ItemList`, `CreativeWork`, `Place`, `AboutPage`, `ContactPage` y `BreadcrumbList` con serialización escapada frente a XSS).
* **Rendimiento y aislamiento de bundles:** Generación 100% estática y SSG (`40/40` rutas prerenderizadas, `0` rutas dinámicas en servidor), aislamiento del bundle inicial público (`~193 KB` gzip en `/`, con `0 KB` de fuga de clientes de servidor, renderizador de fichas individuales ni lupa modal cargados bajo demanda con `next/dynamic`), contextos React separados para minimizar re-renders y optimización de imágenes con `next/image` en AVIF/WebP (`loading="lazy"` fuera del primer pantallazo, `decoding="async"`, `fetchPriority="high"` acotado a la imagen LCP de cada ficha y al acceso directo a `/oficina`, y dimensiones explícitas para prevenir CLS).
* **Pruebas automatizadas e integración continua:** Ecosistema de verificación en 5 capas —escalable automáticamente con el catálogo— compuesto por pruebas unitarias y de servidor con Vitest (validadores, Server Action de contacto, storage, integridad del catálogo, favicons, `manifest.ts`, `robots.ts`, `sitemap.ts` y JSON-LD), pruebas de componentes React con Testing Library (`happy-dom` y `jest-dom` sobre `CanvasContext`, `ProyectosSection` y `ContactoSection`), reporte de cobertura V8 y pruebas E2E en escritorio (`1440×900`) y móvil (`Pixel 7`) con Playwright + `@axe-core/playwright` (navegación en cruz, filtros, visor modal `<dialog>`, historial `popstate`, revelación inicial `0→100%` en `500ms`, favicons y `manifest.webmanifest`, `404` en slugs inexistentes, `prefers-reduced-motion`, consola limpia con 0 errores, 0 advertencias de cabeceras/precarga y 0 violaciones de CSP, más auditoría WCAG 2.0/2.1 A/AA), automatizadas en un pipeline de GitHub Actions (`quality` y `e2e` con límites de tiempo y degradación limpia en CI).

---

### Stack Tecnológico

* **Framework Web:** Next.js 16 (App Router, Server Components, Server Actions, SSG y Turbopack)
* **Librería de Interfaz:** React 19
* **Lenguaje:** TypeScript 5 (modo estricto)
* **Estilos y Transiciones:** Tailwind CSS v4 y CSS nativo (`@starting-style`, `appearance: base-select`, transformaciones GPU y `prefers-reduced-motion`)
* **Base de Datos y Almacenamiento Multimedia:** Supabase (PostgreSQL con RLS de denegación por defecto y Supabase Storage en WebP)
* **Validación de Esquemas:** Zod v4
* **Correo Transaccional:** Resend
* **Tipografía:** `IBM Plex Mono` vía `next/font/google` con precarga selectiva
* **Pruebas y CI:** Vitest, React Testing Library (`happy-dom`), Cobertura V8, Playwright, `@axe-core/playwright` y GitHub Actions
* **Infraestructura y Despliegue:** Vercel

---

### Créditos y Autoría

* **Diseño y Desarrollo:** Juan Pablo Oyanedel ([jpjp.cl](https://jpjp.cl))
* **Diseño /home:** Gabriela Zett ([zett.webdesign@gmail.com](mailto:zett.webdesign@gmail.com))
