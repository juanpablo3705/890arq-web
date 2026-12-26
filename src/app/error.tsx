"use client";

import React from "react";
import Link from "next/link";
import { BrandLogoSvg } from "@/components/canvas/BrandLogoSvg";

// frontera de error de ruta con opcion de reintento y retorno limpio al inicio
export default function ErrorBoundaryPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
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
        aria-labelledby="route-error-title"
        className="site-section flex items-center"
      >
        <div className="site-container">
          <div className="site-fade-enter max-w-[560px]">
            <div className="flex items-center gap-3.5 md:gap-4">
              <div className="w-[56px] min-h-[48px] border border-[#E60000] bg-white flex flex-col items-center justify-center gap-[1px] text-center px-1.5 py-1.5 font-mono leading-[1.15] shrink-0 text-[#E60000]">
                <span className="text-[10px] tracking-[0.04em] font-normal uppercase">
                  ERR
                </span>
                <span className="text-[12px] font-semibold tabular-nums">
                  500
                </span>
              </div>

              <h1
                id="route-error-title"
                className="min-w-0 flex-1 font-mono text-xl md:text-2xl leading-[1.2] tracking-[-0.01em] text-black uppercase"
              >
                <span className="font-normal">ERROR </span>
                <span className="font-bold italic">INESPERADO</span>
              </h1>
            </div>

            <div aria-hidden="true" className="h-px bg-black my-6 w-full" />

            <p className="text-xs leading-[1.7] text-black">
              Ocurrió un inconveniente temporal al cargar esta vista. Puedes
              intentar nuevamente o volver a la página principal de{" "}
              <strong className="font-semibold">890 ARQ</strong>.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => reset()}
                className="border border-black bg-black text-white px-6 min-h-[44px] inline-flex items-center font-mono text-xs font-bold uppercase tracking-[0.04em] cursor-pointer transition-colors duration-200 hover:bg-[#E60000] hover:border-[#E60000] focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-3"
              >
                Reintentar &gt;
              </button>
              <Link
                href="/"
                className="border border-black bg-white text-black px-6 min-h-[44px] inline-flex items-center font-mono text-xs font-bold uppercase tracking-[0.04em] no-underline transition-colors duration-200 hover:border-[#E60000] hover:text-[#E60000] focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-3"
              >
                Ir al inicio &gt;
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
