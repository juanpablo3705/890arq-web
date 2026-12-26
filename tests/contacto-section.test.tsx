// @vitest-environment happy-dom
import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CanvasProvider } from "@/components/canvas/CanvasContext";
import { ContactoSection } from "@/components/sections/ContactoSection";
import { CONTACT_SUBJECTS } from "@/types/domain";

const { mockSendContactAction } = vi.hoisted(() => ({
  mockSendContactAction: vi.fn(),
}));

vi.mock("@/actions/send-contact", () => ({
  sendContactAction: mockSendContactAction,
}));

function renderContacto(initialSection: "contacto" | "home" = "contacto") {
  return render(
    <CanvasProvider initialSection={initialSection}>
      <ContactoSection />
    </CanvasProvider>
  );
}

describe("ContactoSection", () => {
  beforeEach(() => {
    mockSendContactAction.mockReset();
  });

  it("muestra el combobox de asunto y los tres canales acoplados al entrar en contacto", () => {
    renderContacto("contacto");

    const select = screen.getByLabelText(/asunto/i) as HTMLSelectElement;
    const options = Array.from(select.options).map((opt) => opt.value);
    expect(options).toEqual([...CONTACT_SUBJECTS]);

    expect(
      screen.getByRole("link", { name: "Enviar correo electrónico" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Enviar mensaje por WhatsApp" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Visitar Instagram @890.arq" })
    ).toBeInTheDocument();
  });

  it("sincroniza aria-invalid y mensaje de error al salir de un campo editado y limpia al corregir", async () => {
    const user = userEvent.setup();
    renderContacto("contacto");

    const emailInput = screen.getByLabelText(/correo/i);
    expect(emailInput).toHaveAttribute("aria-invalid", "false");

    await user.type(emailInput, "correo-invalido");
    await user.tab();

    expect(emailInput).toHaveAttribute("aria-invalid", "true");
    expect(
      screen.getByText(/error: ingresa un correo electrónico válido/i)
    ).toBeInTheDocument();

    await user.clear(emailInput);
    await user.type(emailInput, "cliente@890arq.cl");

    expect(emailInput).toHaveAttribute("aria-invalid", "false");
    expect(
      screen.queryByText(/error: ingresa un correo electrónico válido/i)
    ).not.toBeInTheDocument();
  });

  it("muestra errores inline y enfoca el primer campo invalido", async () => {
    const user = userEvent.setup();
    mockSendContactAction.mockResolvedValue({
      success: false,
      message: "El correo no es válido.",
      fieldErrors: {
        correo: "Ingresa un correo electrónico válido.",
        mensaje: "El mensaje debe tener al menos 10 caracteres.",
      },
    });

    renderContacto("contacto");

    await user.type(screen.getByLabelText(/nombre/i), "Diego Soto");
    await user.type(screen.getByLabelText(/correo/i), "mal-correo");
    await user.click(screen.getByRole("button", { name: /enviar mensaje/i }));

    expect(
      await screen.findByText(/error: ingresa un correo electrónico válido/i)
    ).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/correo/i);
    expect(emailInput).toHaveAttribute("aria-invalid", "true");
    expect(emailInput).toHaveAttribute(
      "aria-describedby",
      "contacto-correo-error"
    );

    await waitFor(() => {
      expect(emailInput).toHaveFocus();
    });
  });

  it("envia el formulario con startedAt numerico y limpia los campos tras exito", async () => {
    const user = userEvent.setup();
    mockSendContactAction.mockResolvedValue({
      success: true,
      message: "Mensaje enviado con éxito. Te responderemos a la brevedad.",
    });

    renderContacto("contacto");

    await user.type(screen.getByLabelText(/nombre/i), "Sofía Vera");
    await user.type(screen.getByLabelText(/correo/i), "sofia@correo.cl");
    await user.selectOptions(
      screen.getByLabelText(/asunto/i),
      CONTACT_SUBJECTS[2]
    );
    await user.type(screen.getByLabelText(/teléfono/i), "+56 9 1234 5678");
    await user.type(screen.getByLabelText(/comuna/i), "Viña del Mar");
    await user.type(
      screen.getByLabelText(/mensaje/i),
      "Necesito regularizar una ampliación de vivienda en Recreo."
    );

    await user.click(screen.getByRole("button", { name: /enviar mensaje/i }));

    expect(
      await screen.findByText(/mensaje enviado con éxito/i)
    ).toBeInTheDocument();

    expect(mockSendContactAction).toHaveBeenCalledTimes(1);
    const payload = mockSendContactAction.mock.calls[0]?.[0] as {
      nombre: string;
      correo: string;
      asunto: string;
      startedAt?: number;
      website?: string;
    };
    expect(payload.nombre).toBe("Sofía Vera");
    expect(payload.correo).toBe("sofia@correo.cl");
    expect(payload.asunto).toBe(CONTACT_SUBJECTS[2]);
    expect(payload.website).toBe("");
    expect(typeof payload.startedAt).toBe("number");
    expect(payload.startedAt).toBeGreaterThan(0);

    expect(screen.getByLabelText(/nombre/i)).toHaveValue("");
    expect(screen.getByLabelText(/correo/i)).toHaveValue("");
    expect(screen.getByLabelText(/mensaje/i)).toHaveValue("");
  });
});
