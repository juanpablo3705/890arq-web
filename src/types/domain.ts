// tipos base del dominio
export type SectionId =
  | "home"
  | "proyectos"
  | "oficina"
  | "contacto"
  | "cotizaciones";

export type CategoryId =
  | "Arquitectura"
  | "Regularización"
  | "Construcción"
  | "Especialidades técnicas"
  | "Viviendas modulares";

export interface CategoryTheme {
  highlightBg: string;
  highlightText: string;
  boxBorder: string;
  boxText: string;
  hoverAccent: string;
}

export type ProjectLayoutVariant =
  | "panoramic-essay"
  | "asymmetric-dossier"
  | "atelier-diptych"
  | "split-monograph"
  | "cinematic-walkthrough"
  | "blueprint-atlas"
  | "minimal-plate"
  | "technical-blueprint"
  | "modular-triptych";

export interface ProjectMediaItem {
  path: string;
  url: string;
  alt: string;
  caption?: string;
  width: number;
  height: number;
  isDrawing?: boolean;
}

export interface ProjectSpec {
  label: string;
  value: string;
}

export interface ProjectItem {
  id: string;
  slug: string;
  code: string;
  prefix: string;
  name: string;
  title: string;
  location: string;
  cardLocation: string;
  area: string;
  category: CategoryId;
  thumbnail: string;
  caseDescription: string;
  architectureRationale?: string;
  specs: ProjectSpec[];
  layout: ProjectLayoutVariant;
  gallery: ProjectMediaItem[];
}

export type ProjectCardItem = Pick<
  ProjectItem,
  | "id"
  | "slug"
  | "code"
  | "prefix"
  | "name"
  | "title"
  | "cardLocation"
  | "area"
  | "category"
  | "thumbnail"
>;

export type SocialChannelId = "mail" | "whatsapp" | "instagram";

export interface SocialChannel {
  id: SocialChannelId;
  href: string;
  external: boolean;
  cornerAriaLabel: string;
  contactoLabel: string;
}

export type SocialDockPhase =
  | "corner"
  | "flying-to-contacto"
  | "docked"
  | "flying-to-corner";

export interface TeamMember {
  id: string;
  src: string;
  alt: string;
  name: string;
  credentials: string[];
  role: string;
}

export interface ContactFormPayload {
  nombre: string;
  correo: string;
  asunto: string;
  telefono: string;
  comuna: string;
  mensaje: string;
}

export interface ContactSubmissionPayload extends ContactFormPayload {
  website?: string;
  startedAt?: number;
}

export const CONTACT_SUBJECTS = [
  "Proyecto de Arquitectura / Diseño",
  "Construcción / Ejecución de Obra",
  "Tramitación Municipal",
  "Otro",
] as const;

export const CONTACT_FIELD_ORDER: ReadonlyArray<keyof ContactFormPayload> = [
  "nombre",
  "correo",
  "asunto",
  "telefono",
  "comuna",
  "mensaje",
];

const CONTACT_FIELD_SET = new Set<string>(CONTACT_FIELD_ORDER);

export function isContactField(
  value: unknown
): value is keyof ContactFormPayload {
  return typeof value === "string" && CONTACT_FIELD_SET.has(value);
}

declare module "react" {
  interface CSSProperties {
    "--cat-bg"?: string;
    "--cat-fg"?: string;
    "--cat-hover"?: string;
    "--cat-box-border"?: string;
    "--cat-box-text"?: string;
    "--card-delay"?: string;
    "--link-hover"?: string;
  }
}
