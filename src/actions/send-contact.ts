"use server";

import { headers } from "next/headers";
import { Resend } from "resend";
import { supabase } from "@/lib/supabase";
import { contactSchema } from "@/lib/validators";
import {
  ContactFormPayload,
  ContactSubmissionPayload,
  isContactField,
} from "@/types/domain";

export interface SendContactResponse {
  success: boolean;
  message: string;
  fieldErrors?: Partial<Record<keyof ContactFormPayload, string>>;
}

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const RATE_LIMIT_MAX_ENTRIES = 500;
const MIN_FILL_TIME_MS = 1200;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();
let cachedResend: { key: string; client: Resend } | null = null;

function getResendClient(apiKey: string): Resend {
  if (!cachedResend || cachedResend.key !== apiKey) {
    cachedResend = { key: apiKey, client: new Resend(apiKey) };
  }
  return cachedResend.client;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// evita inyeccion de saltos de linea en asunto de correo
function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}

// registra en servidor fallos del respaldo en supabase sin filtrar datos personales
function logSupabaseBackupFailure(
  outcome: PromiseSettledResult<{
    error: { code?: string; message?: string } | null;
  }>
) {
  if (outcome.status === "rejected") {
    const reason =
      outcome.reason instanceof Error
        ? outcome.reason.message
        : "error desconocido";
    console.error(`[contact] fallo respaldo supabase: ${reason}`);
    return;
  }
  if (outcome.value?.error) {
    const code = outcome.value.error.code || "postgrest_error";
    const msg = outcome.value.error.message || "insert rechazado";
    console.error(`[contact] fallo respaldo supabase (${code}): ${msg}`);
  }
}

function getClientIp(reqHeaders: Headers): string {
  const vercelForwarded = reqHeaders.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const first = vercelForwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = reqHeaders.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = reqHeaders.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return "unknown";
}

function isSameOriginRequest(reqHeaders: Headers): boolean {
  const fetchSite = reqHeaders.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  const origin = reqHeaders.get("origin");
  const host = (
    reqHeaders.get("x-forwarded-host") || reqHeaders.get("host")
  )?.toLowerCase();

  if (origin && host) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost !== host) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

function isRateLimited(ip: string, now: number): boolean {
  // poda entradas vencidas para evitar crecimiento indefinido en memoria
  if (rateLimitStore.size >= RATE_LIMIT_MAX_ENTRIES) {
    for (const [key, entry] of rateLimitStore) {
      if (entry.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    }
    if (rateLimitStore.size >= RATE_LIMIT_MAX_ENTRIES) {
      const oldestKey = rateLimitStore.keys().next().value;
      if (oldestKey) rateLimitStore.delete(oldestKey);
    }
  }

  const current = rateLimitStore.get(ip);
  if (!current || current.resetAt <= now) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  if (current.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  current.count += 1;
  return false;
}

// valida, filtra spam y ejecuta en paralelo el respaldo en supabase y el envio por resend
export async function sendContactAction(
  payload: ContactSubmissionPayload
): Promise<SendContactResponse> {
  if (!payload || typeof payload !== "object") {
    return {
      success: false,
      message: "Por favor completa todos los campos obligatorios correctamente.",
    };
  }

  const reqHeaders = await headers();
  if (!isSameOriginRequest(reqHeaders)) {
    return {
      success: false,
      message: "No se pudo validar el origen de la solicitud.",
    };
  }

  // trampa honeypot invisible para descartar bots sin gastar cuota
  if (typeof payload.website === "string" && payload.website.trim().length > 0) {
    return {
      success: true,
      message: "Mensaje enviado con éxito. Te responderemos a la brevedad.",
    };
  }

  const now = Date.now();
  if (
    typeof payload.startedAt !== "number" ||
    !Number.isFinite(payload.startedAt) ||
    payload.startedAt <= 0 ||
    now - payload.startedAt < MIN_FILL_TIME_MS
  ) {
    return {
      success: false,
      message: "Espera un momento antes de enviar el mensaje.",
    };
  }

  const parsed = contactSchema.safeParse({
    nombre: payload.nombre,
    correo: payload.correo,
    asunto: payload.asunto,
    telefono: payload.telefono,
    comuna: payload.comuna,
    mensaje: payload.mensaje,
  });

  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof ContactFormPayload, string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (isContactField(field) && !fieldErrors[field]) {
        fieldErrors[field] = issue.message;
      }
    }

    const firstError =
      parsed.error.issues[0]?.message ||
      "Por favor completa todos los campos obligatorios correctamente.";

    return {
      success: false,
      message: firstError,
      fieldErrors,
    };
  }

  const clientIp = getClientIp(reqHeaders);
  if (isRateLimited(clientIp, now)) {
    return {
      success: false,
      message:
        "Has enviado demasiados mensajes en poco tiempo. Intenta nuevamente en unos minutos.",
    };
  }

  const data = parsed.data;

  const backupTask = Promise.resolve(
    supabase.from("contact_messages").insert({
      nombre: data.nombre,
      correo: data.correo,
      asunto: data.asunto,
      telefono: data.telefono,
      comuna: data.comuna,
      mensaje: data.mensaje,
    })
  );

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    const [backupOutcome] = await Promise.allSettled([backupTask]);
    logSupabaseBackupFailure(backupOutcome);
    return {
      success: false,
      message:
        "El servicio de contacto no está disponible en este momento. Intenta por nuestros canales directos.",
    };
  }

  const receiverEmail =
    process.env.CONTACT_RECEIVER_EMAIL || "contacto@890arq.cl";
  const fromEmail =
    process.env.CONTACT_FROM_EMAIL || "890 ARQ Web <onboarding@resend.dev>";

  const htmlContent = `
    <div style="font-family: 'Courier New', Courier, monospace; color: #000000; background-color: #ffffff; padding: 24px; max-width: 640px;">
      <div style="border: 2px solid #000000; padding: 20px;">
        <h2 style="margin: 0 0 16px 0; font-size: 18px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase; border-bottom: 2px solid #000000; padding-bottom: 10px;">
          890 / ARQ — Nuevo Mensaje de Contacto
        </h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #000000;">
          <tbody>
            <tr>
              <td style="border: 1px solid #000000; padding: 10px 12px; font-weight: bold; width: 140px; background-color: #f5f5f5;">Nombre</td>
              <td style="border: 1px solid #000000; padding: 10px 12px;">${escapeHtml(data.nombre)}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #000000; padding: 10px 12px; font-weight: bold; background-color: #f5f5f5;">Correo</td>
              <td style="border: 1px solid #000000; padding: 10px 12px;">${escapeHtml(data.correo)}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #000000; padding: 10px 12px; font-weight: bold; background-color: #f5f5f5;">Asunto</td>
              <td style="border: 1px solid #000000; padding: 10px 12px;">${escapeHtml(data.asunto)}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #000000; padding: 10px 12px; font-weight: bold; background-color: #f5f5f5;">Teléfono</td>
              <td style="border: 1px solid #000000; padding: 10px 12px;">${escapeHtml(data.telefono)}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #000000; padding: 10px 12px; font-weight: bold; background-color: #f5f5f5;">Comuna</td>
              <td style="border: 1px solid #000000; padding: 10px 12px;">${escapeHtml(data.comuna)}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #000000; padding: 10px 12px; font-weight: bold; vertical-align: top; background-color: #f5f5f5;">Mensaje</td>
              <td style="border: 1px solid #000000; padding: 10px 12px; white-space: pre-wrap;">${escapeHtml(data.mensaje)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  const [backupOutcome, emailOutcome] = await Promise.allSettled([
    backupTask,
    getResendClient(apiKey).emails.send({
      from: fromEmail,
      to: [receiverEmail],
      replyTo: data.correo,
      subject: `[890 ARQ] ${sanitizeHeaderValue(data.asunto)} - ${sanitizeHeaderValue(data.nombre)}`,
      html: htmlContent,
    }),
  ]);

  logSupabaseBackupFailure(backupOutcome);

  if (emailOutcome.status === "rejected") {
    return {
      success: false,
      message: "Ocurrió un error al enviar el mensaje. Intenta nuevamente.",
    };
  }

  if (emailOutcome.value.error) {
    return {
      success: false,
      message:
        "No fue posible enviar el mensaje en este momento. Inténtalo de nuevo o escríbenos por nuestros canales directos.",
    };
  }

  return {
    success: true,
    message: "Mensaje enviado con éxito. Te responderemos a la brevedad.",
  };
}
