import { afterEach, describe, expect, it } from "vitest";
import robots from "@/app/robots";
import { getStudioContact } from "@/lib/site-contact";

describe("robots.ts y canales publicos de contacto", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("genera directivas de rastreo, sitemap y host coherentes segun entorno", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;

    const fallback = robots();
    expect(fallback).toEqual({
      rules: [
        {
          userAgent: "*",
          allow: "/",
          disallow: ["/api/"],
        },
      ],
      sitemap: "https://890arq.cl/sitemap.xml",
      host: "https://890arq.cl",
    });

    process.env.VERCEL_PROJECT_PRODUCTION_URL = "890arq-web.vercel.app";
    const vercel = robots();
    expect(vercel.sitemap).toBe("https://890arq-web.vercel.app/sitemap.xml");
    expect(vercel.host).toBe("https://890arq-web.vercel.app");

    process.env.NEXT_PUBLIC_SITE_URL = "https://www.890arq.cl/";
    const custom = robots();
    expect(custom.sitemap).toBe("https://www.890arq.cl/sitemap.xml");
    expect(custom.host).toBe("https://www.890arq.cl");
  });

  it("resuelve canales publicos desde env con degradacion limpia por defecto", () => {
    delete process.env.NEXT_PUBLIC_CONTACT_EMAIL;
    delete process.env.NEXT_PUBLIC_CONTACT_PHONE;
    delete process.env.NEXT_PUBLIC_INSTAGRAM_URL;

    const defaults = getStudioContact();
    expect(defaults.email).toBe("contacto@890arq.cl");
    expect(defaults.mailtoHref).toBe("mailto:contacto@890arq.cl");
    expect(defaults.telephone).toBe("+56935532319");
    expect(defaults.whatsappUrl).toBe(
      "https://api.whatsapp.com/send/?phone=56935532319"
    );
    expect(defaults.instagramUrl).toBe("https://www.instagram.com/890.arq");

    process.env.NEXT_PUBLIC_CONTACT_EMAIL = "hola@ejemplo.cl";
    process.env.NEXT_PUBLIC_CONTACT_PHONE = "+56 9 1111-2222";
    process.env.NEXT_PUBLIC_INSTAGRAM_URL = "url-invalida";

    const overridden = getStudioContact();
    expect(overridden.email).toBe("hola@ejemplo.cl");
    expect(overridden.mailtoHref).toBe("mailto:hola@ejemplo.cl");
    expect(overridden.whatsappUrl).toBe(
      "https://api.whatsapp.com/send/?phone=56911112222"
    );
    // ante una url invalida degrada al instagram por defecto
    expect(overridden.instagramUrl).toBe("https://www.instagram.com/890.arq");
  });
});
