import { z } from "zod";
import { CONTACT_SUBJECTS } from "@/types/domain";

// esquema exclusivo de servidor para validar el formulario de contacto
export const contactSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(120, "El nombre no puede superar los 120 caracteres."),
  correo: z
    .string()
    .trim()
    .max(254, "El correo es demasiado largo.")
    .pipe(z.email("Ingresa un correo electrónico válido.")),
  asunto: z.enum(CONTACT_SUBJECTS, {
    error: "Selecciona un asunto válido.",
  }),
  telefono: z
    .string()
    .trim()
    .min(8, "El teléfono debe tener al menos 8 caracteres.")
    .max(30, "El teléfono no puede superar los 30 caracteres.")
    .regex(/^[+\d\s().-]+$/, "Ingresa un teléfono válido."),
  comuna: z
    .string()
    .trim()
    .min(2, "La comuna debe tener al menos 2 caracteres.")
    .max(100, "La comuna no puede superar los 100 caracteres."),
  mensaje: z
    .string()
    .trim()
    .min(10, "El mensaje debe tener al menos 10 caracteres.")
    .max(3000, "El mensaje no puede superar los 3000 caracteres."),
});
