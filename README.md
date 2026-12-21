### 890 ARQ — Sitio Web Corporativo (v2.0)

Repositorio de la segunda versión (v2.0) del portal corporativo y portafolio de proyectos de 890 ARQ; oficina de arquitectura, construcción y gestión normativa municipal en la Región de Valparaíso, Chile.

Este proyecto corresponde a una reconstrucción integral desde cero de la plataforma web original (<a href="http://www.890arq.cl" target="_blank" rel="noopener noreferrer">www<span>.</span>890arq<span>.</span>cl <img src="public/images/external-link.svg" width="12" height="12" alt="" /></a>, dominio definitivo al que migrará esta versión), que operaba sobre un CMS monolítico en WordPress y PHP con Elementor y plugins de terceros.

Esta iteración v2.0 reemplaza esa base heredada por una arquitectura moderna orientada al rendimiento, tipado estático estricto, generación estática (SSG) y una interfaz concebida como un **lienzo espacial interactivo en cruz**. Desde el nodo central de inicio, la cámara se desplaza de forma fluida hacia los cuatro brazos cardinales sin recargas de página —manteniendo URLs indexables y sincronizadas con el historial del navegador— e integra una **sección unificada de Oficina y Servicios**, un **catálogo de 30 proyectos con 9 arquitecturas editoriales** servidos desde **Supabase Storage**, un módulo de contacto sobre **Server Actions** con respaldo en **PostgreSQL** y despacho vía **Resend**, **SEO técnico completo**, suite de pruebas automatizadas e integración continua en **GitHub Actions** con despliegue en **Vercel**.

---

### Enlaces:

* **Producción actual:** <a href="https://890arq-web.vercel.app/" target="_blank" rel="noopener noreferrer">https<span>://</span>890arq-web<span>.</span>vercel<span>.</span>app/ <img src="public/images/external-link.svg" width="12" height="12" alt="" /></a>
* **Dominio definitivo (sitio actual en migración):** <a href="http://www.890arq.cl" target="_blank" rel="noopener noreferrer">www<span>.</span>890arq<span>.</span>cl <img src="public/images/external-link.svg" width="12" height="12" alt="" /></a>

---

### Arquitectura Implementada (v2.0):

* **Lienzo Espacial en Cruz con Rutas SSG:** Navegación bidimensional gobernada por estado de cliente con transformaciones aceleradas por hardware entre el nodo central (`Home`) y los cuatro ejes cardinales: Norte (`/proyectos`), Oeste (`/contacto`), Este (`/oficina`) y Sur (`/cotizaciones`), además de rutas estáticas individuales (`/proyectos/[slug]`). Mantiene fijo el marco corporativo, sincroniza URLs y títulos con `pushState`/`popstate`, gestiona `inert` en paneles inactivos y respeta `prefers-reduced-motion`.
* **Sección Unificada de Oficina y Servicios:** Flujo editorial continuo que reúne la reseña institucional (`890 ARQ Ltda.` y `890 ARQ SpA`), cuadrícula de equipo con tarjetas giratorias 3D, declaración de visión, mapa conceptual interactivo en `<canvas>` + nodos GPU y el desglose técnico de los cinco pilares de servicios.
* **Catálogo de 30 Proyectos, 9 Layouts y Media en Supabase Storage:** Grilla filtrable por cinco tipologías cromáticas (*Arquitectura*, *Regularización*, *Construcción*, *Especialidades técnicas* y *Viviendas modulares*) con transiciones por difuminación (*fade*), fichas individuales prerenderizadas bajo 9 plantillas editoriales diferenciadas, visor modal `<dialog>` con lupa óptica de precisión y activos gráficos en WebP servidos desde `Supabase Storage`.
* **Contacto con Server Actions y Seguridad:** Formulario validado en servidor con Zod v4, persistencia de respaldo en PostgreSQL (`Supabase`) y notificación HTML en paralelo vía `Resend` tolerante a fallos parciales. Incorpora protección anti-spam (honeypot, tiempo mínimo de llenado, validación de origen y límite de tasa por IP), escape HTML contra XSS, sanitización de cabeceras de correo y cabeceras HTTP de seguridad (CSP, HSTS, CORP y `X-Frame-Options`).
* **SEO Técnico y Verificación Automatizada:** Generación dinámica de `sitemap.xml` y `robots.txt`, metadatos Open Graph y Twitter por sección y por proyecto, datos estructurados JSON-LD (Schema.org para el estudio y cada obra), pruebas unitarias y de componentes con Vitest + React Testing Library, cobertura V8, pruebas E2E y auditoría WCAG A/AA con Playwright + Axe, ejecutadas en GitHub Actions CI.

---

### Stack Tecnológico:

* **Framework Web:** Next.js 16 (App Router, Server Components, Server Actions y SSG)
* **Librería de Interfaz:** React 19
* **Lenguaje:** TypeScript 5 (modo estricto)
* **Estilos y Maquetación:** Tailwind CSS v4
* **Base de Datos y Almacenamiento Multimedia:** Supabase (PostgreSQL + Supabase Storage)
* **Validación de Esquemas:** Zod v4
* **Servicio de Correo Transaccional:** Resend
* **Pruebas y Calidad:** Vitest, React Testing Library (`happy-dom`), Cobertura V8, Playwright y Axe (`@axe-core/playwright`)
* **CI/CD e Infraestructura:** GitHub Actions y Vercel

---

### Créditos y Autoría:

* **Diseño UI:** Gabriela Zett (`zett.webdesign@gmail.com`)
* **Desarrollo Web:** Juan Pablo Oyanedel (<a href="https://github.com/juanpablo3705" target="_blank" rel="noopener noreferrer">github<span>.</span>com/juanpablo3705 <img src="public/images/external-link.svg" width="12" height="12" alt="" /></a>)
