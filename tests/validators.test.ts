import { describe, expect, it } from "vitest";
import { contactSchema } from "@/lib/validators";
import { CONTACT_SUBJECTS, isContactField } from "@/types/domain";

const VALID_PAYLOAD = {
  nombre: "Camila Rojas",
  correo: "camila.rojas@correo.cl",
  asunto: CONTACT_SUBJECTS[0],
  telefono: "+56 9 3553 2319",
  comuna: "Viña del Mar",
  mensaje:
    "Hola, necesito asesoría para regularización y ampliación de vivienda en Reñaca.",
};

describe("contactSchema", () => {
  it("acepta un payload valido completo y recorta espacios laterales", () => {
    const result = contactSchema.safeParse({
      nombre: "  Camila Rojas  ",
      correo: "  camila.rojas@correo.cl  ",
      asunto: CONTACT_SUBJECTS[1],
      telefono: "  +56 9 3553 2319  ",
      comuna: "  Concón  ",
      mensaje: "  Necesitamos cotizar construcción en parcela de 140 m2.  ",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        nombre: "Camila Rojas",
        correo: "camila.rojas@correo.cl",
        asunto: CONTACT_SUBJECTS[1],
        telefono: "+56 9 3553 2319",
        comuna: "Concón",
        mensaje: "Necesitamos cotizar construcción en parcela de 140 m2.",
      });
    }
  });

  it("acepta cada uno de los asuntos oficiales en CONTACT_SUBJECTS", () => {
    for (const asunto of CONTACT_SUBJECTS) {
      const result = contactSchema.safeParse({ ...VALID_PAYLOAD, asunto });
      expect(result.success).toBe(true);
    }
  });

  it("rechaza correos invalidos o sobre el limite de 254 caracteres", () => {
    const invalidEmails = [
      "",
      "   ",
      "sin-arroba.cl",
      "usuario@",
      "@dominio.cl",
      "usuario@localhost",
      "nombre apellido@correo.cl",
      "doble@@correo.cl",
      `${"a".repeat(245)}@correo.cl`,
    ];

    for (const correo of invalidEmails) {
      const result = contactSchema.safeParse({ ...VALID_PAYLOAD, correo });
      expect(result.success, `correo debia fallar: ${correo}`).toBe(false);
    }
  });

  it("acepta telefonos chilenos en formatos habituales", () => {
    const validPhones = [
      "+56 9 3553 2319",
      "+56935532319",
      "9 8765 4321",
      "(32) 245-6789",
      "+56 (32) 245.6789",
      "91234567",
      "+56 9 1234-5678",
    ];

    for (const telefono of validPhones) {
      const result = contactSchema.safeParse({ ...VALID_PAYLOAD, telefono });
      expect(result.success, `telefono debia pasar: ${telefono}`).toBe(true);
    }
  });

  it("rechaza telefonos invalidos por longitud o caracteres prohibidos", () => {
    const invalidPhones = [
      "",
      "        ",
      "1234567",
      "1".repeat(31),
      "+56 9 ABCD 1234",
      "tel:+56935532319",
      "+56 9 3553 #2319",
      "+56 9 3553 / 2319",
    ];

    for (const telefono of invalidPhones) {
      const result = contactSchema.safeParse({ ...VALID_PAYLOAD, telefono });
      expect(result.success, `telefono debia fallar: ${telefono}`).toBe(false);
    }
  });

  it("rechaza asuntos fuera de CONTACT_SUBJECTS", () => {
    const invalidSubjects = [
      "",
      "otro",
      "Cotización urgente",
      "Proyecto de Arquitectura",
    ];

    for (const asunto of invalidSubjects) {
      const result = contactSchema.safeParse({ ...VALID_PAYLOAD, asunto });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe(
          "Selecciona un asunto válido."
        );
      }
    }
  });

  it("respeta limites minimos y maximos exactos de caracteres", () => {
    const exactMin = contactSchema.safeParse({
      nombre: "AB",
      correo: "a@b.cl",
      asunto: CONTACT_SUBJECTS[0],
      telefono: "12345678",
      comuna: "VI",
      mensaje: "1234567890",
    });
    expect(exactMin.success).toBe(true);

    const exactMax = contactSchema.safeParse({
      nombre: "N".repeat(120),
      correo: `${"u".repeat(64)}@${"d".repeat(60)}.${"c".repeat(60)}.cl`,
      asunto: CONTACT_SUBJECTS[3],
      telefono: "9".repeat(30),
      comuna: "C".repeat(100),
      mensaje: "M".repeat(3000),
    });
    expect(exactMax.success).toBe(true);

    expect(
      contactSchema.safeParse({ ...VALID_PAYLOAD, nombre: "A" }).success
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...VALID_PAYLOAD, nombre: "N".repeat(121) })
        .success
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...VALID_PAYLOAD, comuna: "V" }).success
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...VALID_PAYLOAD, comuna: "C".repeat(101) })
        .success
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...VALID_PAYLOAD, mensaje: "123456789" })
        .success
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...VALID_PAYLOAD, mensaje: "M".repeat(3001) })
        .success
    ).toBe(false);
  });

  it("identifica correctamente campos validos del formulario", () => {
    expect(isContactField("nombre")).toBe(true);
    expect(isContactField("mensaje")).toBe(true);
    expect(isContactField("website")).toBe(false);
    expect(isContactField(123)).toBe(false);
  });
});
