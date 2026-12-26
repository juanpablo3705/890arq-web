import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONTACT_SUBJECTS, ContactSubmissionPayload } from "@/types/domain";

const {
  mockHeaders,
  mockSupabaseInsert,
  mockSupabaseFrom,
  mockEmailsSend,
  mockResendConstructor,
} = vi.hoisted(() => {
  const insert = vi.fn();
  const from = vi.fn(() => ({ insert }));
  const send = vi.fn();
  const ctor = vi.fn();
  return {
    mockHeaders: vi.fn<() => Promise<Headers>>(),
    mockSupabaseInsert: insert,
    mockSupabaseFrom: from,
    mockEmailsSend: send,
    mockResendConstructor: ctor,
  };
});

vi.mock("next/headers", () => ({
  headers: mockHeaders,
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: mockSupabaseFrom,
  },
}));

vi.mock("resend", () => ({
  Resend: class MockResend {
    emails = {
      send: mockEmailsSend,
    };

    constructor(apiKey: string) {
      mockResendConstructor(apiKey);
    }
  },
}));

const BASE_TIME_MS = 1_800_000_000_000;

function makeHeaders(overrides: Record<string, string> = {}): Headers {
  const h = new Headers({
    "sec-fetch-site": "same-origin",
    origin: "https://890arq.cl",
    host: "890arq.cl",
    "x-vercel-forwarded-for": "203.0.113.10",
    ...overrides,
  });
  return h;
}

function makePayload(
  overrides: Partial<ContactSubmissionPayload> = {}
): ContactSubmissionPayload {
  return {
    nombre: "Javiera Muñoz",
    correo: "javiera@ejemplo.cl",
    asunto: CONTACT_SUBJECTS[0],
    telefono: "+56 9 8765 4321",
    comuna: "Valparaíso",
    mensaje:
      "Necesito cotizar un proyecto residencial en terreno con pendiente.",
    website: "",
    startedAt: BASE_TIME_MS - 5000,
    ...overrides,
  };
}

// recarga el modulo en cada test para aislar rateLimitStore y cache de resend
async function loadAction() {
  const mod = await import("@/actions/send-contact");
  return mod.sendContactAction;
}

describe("sendContactAction", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.setSystemTime(BASE_TIME_MS);

    process.env.RESEND_API_KEY = "re_test_key_123";
    process.env.CONTACT_RECEIVER_EMAIL = "destino@890arq.cl";
    process.env.CONTACT_FROM_EMAIL = "890 ARQ Web <noreply@890arq.cl>";

    mockHeaders.mockResolvedValue(makeHeaders());
    mockSupabaseInsert.mockResolvedValue({ data: null, error: null });
    mockEmailsSend.mockResolvedValue({
      data: { id: "email_ok_1" },
      error: null,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    process.env = { ...originalEnv };
  });

  it("rechaza solicitudes cross-site por cabecera sec-fetch-site", async () => {
    mockHeaders.mockResolvedValue(
      makeHeaders({ "sec-fetch-site": "cross-site" })
    );
    const sendContactAction = await loadAction();

    const res = await sendContactAction(makePayload());

    expect(res.success).toBe(false);
    expect(res.message).toContain("origen");
    expect(mockSupabaseFrom).not.toHaveBeenCalled();
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("rechaza solicitudes con origin distinto al host o malformado", async () => {
    const sendContactAction = await loadAction();

    mockHeaders.mockResolvedValue(
      makeHeaders({
        origin: "https://atacante.example",
        host: "890arq.cl",
      })
    );
    const mismatch = await sendContactAction(makePayload());
    expect(mismatch.success).toBe(false);

    mockHeaders.mockResolvedValue(
      makeHeaders({
        origin: "not-a-valid-url",
        host: "890arq.cl",
      })
    );
    const malformed = await sendContactAction(makePayload());
    expect(malformed.success).toBe(false);

    expect(mockSupabaseFrom).not.toHaveBeenCalled();
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("retorna exito silencioso en honeypot sin invocar resend ni supabase", async () => {
    const sendContactAction = await loadAction();

    const res = await sendContactAction(
      makePayload({ website: "https://spam-bot.example" })
    );

    expect(res.success).toBe(true);
    expect(mockSupabaseFrom).not.toHaveBeenCalled();
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("rechaza envios demasiado rapidos, con startedAt futuro o invalido", async () => {
    const sendContactAction = await loadAction();

    const invalidTimestamps: Array<number | undefined> = [
      BASE_TIME_MS - 1199,
      BASE_TIME_MS - 100,
      BASE_TIME_MS + 5000,
      BASE_TIME_MS + 120_000,
      undefined,
      0,
      -5000,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ];

    for (const startedAt of invalidTimestamps) {
      const res = await sendContactAction(makePayload({ startedAt }));
      expect(res.success, `startedAt=${String(startedAt)} debia fallar`).toBe(
        false
      );
      expect(res.message).toContain("Espera un momento");
    }

    expect(mockSupabaseFrom).not.toHaveBeenCalled();
    expect(mockEmailsSend).not.toHaveBeenCalled();
  });

  it("bloquea el sexto intento por ip dentro de la ventana de 15 minutos", async () => {
    const sendContactAction = await loadAction();
    mockHeaders.mockImplementation(async () =>
      makeHeaders({
        "x-vercel-forwarded-for": "198.51.100.25",
        "cf-connecting-ip": `198.51.100.${Math.floor(Math.random() * 200)}`,
      })
    );

    for (let i = 0; i < 5; i += 1) {
      const res = await sendContactAction(makePayload());
      expect(res.success, `intento ${i + 1} debia pasar`).toBe(true);
    }

    const sixth = await sendContactAction(makePayload());
    expect(sixth.success).toBe(false);
    expect(sixth.message).toContain("demasiados mensajes");
    expect(mockEmailsSend).toHaveBeenCalledTimes(5);
    expect(mockSupabaseInsert).toHaveBeenCalledTimes(5);

    // otra ip no se ve afectada por el limite de la primera
    mockHeaders.mockResolvedValue(
      makeHeaders({ "x-vercel-forwarded-for": "198.51.100.99" })
    );
    const otherIp = await sendContactAction(makePayload());
    expect(otherIp.success).toBe(true);

    // transcurridos 15 minutos, la primera ip recupera su cuota
    vi.advanceTimersByTime(15 * 60 * 1000 + 1);
    mockHeaders.mockResolvedValue(
      makeHeaders({ "x-vercel-forwarded-for": "198.51.100.25" })
    );
    const afterWindow = await sendContactAction(
      makePayload({ startedAt: Date.now() - 5000 })
    );
    expect(afterWindow.success).toBe(true);
  });

  it("escapa html contra xss en el cuerpo y elimina saltos de linea en el asunto", async () => {
    const sendContactAction = await loadAction();

    const res = await sendContactAction(
      makePayload({
        nombre: "Ana\r\nBcc: atac@evil.test\n<script>alert('x')</script>",
        comuna: 'Viña & "Reñaca"',
        mensaje:
          'Consulta con <img src=x onerror="alert(1)"> & comillas \'simples\'.',
      })
    );

    expect(res.success).toBe(true);
    expect(mockEmailsSend).toHaveBeenCalledTimes(1);

    const sentArgs = mockEmailsSend.mock.calls[0]?.[0] as {
      from: string;
      to: string[];
      replyTo: string;
      subject: string;
      html: string;
    };

    expect(sentArgs.from).toBe("890 ARQ Web <noreply@890arq.cl>");
    expect(sentArgs.to).toEqual(["destino@890arq.cl"]);
    expect(sentArgs.replyTo).toBe("javiera@ejemplo.cl");

    // asunto sin saltos de linea cr/lf para evitar inyeccion de cabeceras
    expect(sentArgs.subject).not.toMatch(/[\r\n]/);
    expect(sentArgs.subject).toContain("Bcc: atac@evil.test");

    // cuerpo html con caracteres especiales escapados y sin etiquetas crudas
    expect(sentArgs.html).not.toContain("<script>");
    expect(sentArgs.html).not.toContain("<img ");
    expect(sentArgs.html).toContain(
      "&lt;script&gt;alert(&#039;x&#039;)&lt;/script&gt;"
    );
    expect(sentArgs.html).toContain("Viña &amp; &quot;Reñaca&quot;");
    expect(sentArgs.html).toContain(
      "&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; comillas &#039;simples&#039;."
    );
  });

  it("tolera fallo de supabase cuando resend envia correctamente y registra el error sin filtrar pii", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockSupabaseInsert.mockRejectedValueOnce(new Error("supabase down"));
    const sendContactAction = await loadAction();

    const res = await sendContactAction(makePayload());

    expect(res.success).toBe(true);
    expect(mockSupabaseFrom).toHaveBeenCalledWith("contact_messages");
    expect(mockSupabaseInsert).toHaveBeenCalledTimes(1);
    expect(mockEmailsSend).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining("[contact] fallo respaldo supabase: supabase down")
    );

    mockSupabaseInsert.mockResolvedValueOnce({
      data: null,
      error: { code: "42501", message: "rls denied" },
    });
    const rlsRes = await sendContactAction(makePayload());
    expect(rlsRes.success).toBe(true);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining("[contact] fallo respaldo supabase (42501): rls denied")
    );
    for (const call of errorSpy.mock.calls) {
      expect(call.join(" ")).not.toContain("javiera@ejemplo.cl");
    }
    errorSpy.mockRestore();
  });

  it("retorna error pero completa respaldo en supabase si resend falla", async () => {
    const sendContactAction = await loadAction();

    // caso 1: resend devuelve objeto error
    mockEmailsSend.mockResolvedValueOnce({
      data: null,
      error: { message: "provider error" },
    });
    const providerErr = await sendContactAction(makePayload());
    expect(providerErr.success).toBe(false);
    expect(mockSupabaseInsert).toHaveBeenCalledTimes(1);

    // caso 2: resend rechaza promesa por error de red
    mockEmailsSend.mockRejectedValueOnce(new Error("network timeout"));
    const networkErr = await sendContactAction(makePayload());
    expect(networkErr.success).toBe(false);
    expect(mockSupabaseInsert).toHaveBeenCalledTimes(2);
  });

  it("maneja fallo simultaneo de supabase y resend sin lanzar excepciones", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockSupabaseInsert.mockRejectedValue(new Error("db offline"));
    mockEmailsSend.mockRejectedValue(new Error("smtp offline"));
    const sendContactAction = await loadAction();

    const res = await sendContactAction(makePayload());

    expect(res.success).toBe(false);
    expect(mockSupabaseInsert).toHaveBeenCalledTimes(1);
    expect(mockEmailsSend).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("respalda en supabase si falta RESEND_API_KEY sin instanciar resend", async () => {
    delete process.env.RESEND_API_KEY;
    const sendContactAction = await loadAction();

    const res = await sendContactAction(makePayload());

    expect(res.success).toBe(false);
    expect(mockSupabaseInsert).toHaveBeenCalledTimes(1);
    expect(mockResendConstructor).not.toHaveBeenCalled();
  });
});
