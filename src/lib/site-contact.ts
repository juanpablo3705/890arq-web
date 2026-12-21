const DEFAULT_CONTACT_EMAIL = "contacto@890arq.cl";
const DEFAULT_CONTACT_PHONE = "+56935532319";
const DEFAULT_INSTAGRAM_URL = "https://www.instagram.com/890.arq";

function cleanEnvValue(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback;
}

function cleanHttpUrl(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString().replace(/\/+$/, "");
    }
  } catch {
    // mantiene el respaldo si la url configurada no es valida
  }
  return fallback;
}

function buildWhatsappUrl(telephone: string): string {
  const digits = telephone.replace(/\D/g, "");
  return `https://api.whatsapp.com/send/?phone=${digits || "56935532319"}`;
}

// fuente unica de canales publicos parametrizable por variables de entorno
export function getStudioContact() {
  const email = cleanEnvValue(
    process.env.NEXT_PUBLIC_CONTACT_EMAIL,
    DEFAULT_CONTACT_EMAIL
  );
  const telephone = cleanEnvValue(
    process.env.NEXT_PUBLIC_CONTACT_PHONE,
    DEFAULT_CONTACT_PHONE
  );
  const instagramUrl = cleanHttpUrl(
    process.env.NEXT_PUBLIC_INSTAGRAM_URL,
    DEFAULT_INSTAGRAM_URL
  );

  return {
    email,
    mailtoHref: `mailto:${email}`,
    telephone,
    whatsappUrl: buildWhatsappUrl(telephone),
    instagramUrl,
  };
}

export const STUDIO_CONTACT = getStudioContact();
