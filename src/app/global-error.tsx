"use client";

import React from "react";

// respaldo global autonomo en caso de fallo critico en el layout raiz
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          backgroundColor: "#ffffff",
          color: "#000000",
          fontFamily: "'IBM Plex Mono', 'Courier New', Courier, monospace",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <main style={{ width: "100%", maxWidth: "560px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "56px",
                minHeight: "48px",
                border: "1px solid #e60000",
                color: "#e60000",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                lineHeight: 1.15,
              }}
            >
              <span style={{ fontSize: "10px", letterSpacing: "0.04em" }}>
                ERR
              </span>
              <span style={{ fontSize: "12px", fontWeight: 600 }}>500</span>
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: "20px",
                lineHeight: 1.2,
                textTransform: "uppercase",
                fontWeight: 400,
              }}
            >
              ERROR{" "}
              <strong style={{ fontWeight: 700, fontStyle: "italic" }}>
                INESPERADO
              </strong>
            </h1>
          </div>

          <div
            aria-hidden="true"
            style={{
              height: "1px",
              backgroundColor: "#000000",
              margin: "24px 0",
              width: "100%",
            }}
          />

          <p style={{ fontSize: "12px", lineHeight: 1.7, margin: 0 }}>
            Ocurrió un inconveniente al cargar el portal de{" "}
            <strong>890 ARQ</strong>. Puedes reintentar la carga o regresar al
            inicio.
          </p>

          <div
            style={{
              marginTop: "32px",
              display: "flex",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <button
              type="button"
              onClick={() => reset()}
              style={{
                border: "1px solid #000000",
                backgroundColor: "#000000",
                color: "#ffffff",
                padding: "0 24px",
                minHeight: "44px",
                fontFamily: "inherit",
                fontSize: "12px",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                cursor: "pointer",
              }}
            >
              Reintentar &gt;
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                border: "1px solid #000000",
                backgroundColor: "#ffffff",
                color: "#000000",
                padding: "0 24px",
                minHeight: "44px",
                display: "inline-flex",
                alignItems: "center",
                fontFamily: "inherit",
                fontSize: "12px",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                textDecoration: "none",
              }}
            >
              Ir al inicio &gt;
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
