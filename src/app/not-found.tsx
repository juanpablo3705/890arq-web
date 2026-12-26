import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogoSvg } from "@/components/canvas/BrandLogoSvg";

export const metadata: Metadata = {
  title: "Página no encontrada (404)",
  description:
    "La dirección solicitada no existe o fue trasladada dentro del portal de 890 ARQ.",
  robots: {
    index: false,
    follow: true,
  },
};

// pagina 404 alineada con la identidad editorial monocromatica de 890 arq
export default function NotFound() {
  return (
    <main className="relative w-screen h-screen overflow-y-auto bg-white text-black font-mono">
      <Link
        href="/"
        aria-label="Volver al inicio 890 ARQ"
        className="site-logo-anchor block cursor-pointer text-black transition-colors duration-200 hover:text-[#E60000] focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-4"
      >
        <BrandLogoSvg />
      </Link>

      <section
        aria-labelledby="not-found-title"
        className="site-section flex items-center"
      >
        <div className="site-container">
          <div className="site-fade-enter max-w-[560px]">
            <div className="flex items-center gap-3.5 md:gap-4">
              <div className="w-[56px] min-h-[48px] border border-black bg-white flex flex-col items-center justify-center gap-[1px] text-center px-1.5 py-1.5 font-mono leading-[1.15] shrink-0">
                <span className="text-[10px] tracking-[0.04em] font-normal uppercase text-[#737373]">
                  ERR
                </span>
                <span className="text-[12px] font-semibold tabular-nums text-black">
                  404
                </span>
              </div>

              <h1
                id="not-found-title"
                className="min-w-0 flex-1 font-mono text-xl md:text-2xl leading-[1.2] tracking-[-0.01em] text-black uppercase"
              >
                <span className="font-normal">PÁGINA </span>
                <span className="font-bold italic">NO ENCONTRADA</span>
              </h1>
            </div>

            <div aria-hidden="true" className="h-px bg-black my-6 w-full" />

            <p className="text-xs leading-[1.7] text-black">
              La dirección solicitada no existe o fue trasladada dentro de la
              estructura actual del portal corporativo de{" "}
              <strong className="font-semibold">890 ARQ</strong>.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/"
                className="border border-black bg-black text-white px-6 min-h-[44px] inline-flex items-center font-mono text-xs font-bold uppercase tracking-[0.04em] no-underline transition-colors duration-200 hover:bg-[#E60000] hover:border-[#E60000] focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-3"
              >
                Ir al inicio &gt;
              </Link>
              <Link
                href="/proyectos"
                className="border border-black bg-white text-black px-6 min-h-[44px] inline-flex items-center font-mono text-xs font-bold uppercase tracking-[0.04em] no-underline transition-colors duration-200 hover:border-[#E60000] hover:text-[#E60000] focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-3"
              >
                Ver proyectos &gt;
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
