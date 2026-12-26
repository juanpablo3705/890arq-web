"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import {
  CANVAS_TRANSITION_MS,
  isPlainLeftClick,
  useCanvas,
  useSocialDock,
} from "./CanvasContext";
import { BrandLogoSvg } from "./BrandLogoSvg";
import { SocialChannelId } from "@/types/domain";
import {
  CONTACTO_CHANNEL_ORDER,
  SOCIAL_CHANNELS,
  SocialChannelIcon,
} from "./socialChannels";

const FLIGHT_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
const STAGGER_STEP_MS = 45;

const ENTER_DELAYS: Record<SocialChannelId, number> = {
  mail: 0,
  whatsapp: STAGGER_STEP_MS,
  instagram: STAGGER_STEP_MS * 2,
};

const EXIT_DELAYS: Record<SocialChannelId, number> = {
  instagram: 0,
  whatsapp: STAGGER_STEP_MS,
  mail: STAGGER_STEP_MS * 2,
};

// cada icono ajusta su duracion al retraso escalonado para aterrizar en sincronia exacta con el lienzo
const ENTER_LANDING_MS = CANVAS_TRANSITION_MS;
const EXIT_LANDING_MS = CANVAS_TRANSITION_MS;

// marco fijo con logo superior y botones sociales coreografiados hacia contacto
export function UIFrame() {
  const {
    activeSection,
    goHome,
    getContactoPane,
    getSocialSlot,
  } = useCanvas();
  const { socialDockPhase, setSocialDockPhase } = useSocialDock();

  const prevSectionRef = useRef(activeSection);
  const phaseRef = useRef(socialDockPhase);

  const cornerSlotRefs = useRef<Record<SocialChannelId, HTMLDivElement | null>>({
    mail: null,
    whatsapp: null,
    instagram: null,
  });

  const floatingLinkRefs = useRef<
    Record<SocialChannelId, HTMLAnchorElement | null>
  >({
    mail: null,
    whatsapp: null,
    instagram: null,
  });

  useEffect(() => {
    phaseRef.current = socialDockPhase;
  }, [socialDockPhase]);

  // coreografia los 3 cuadros entre la esquina inferior derecha y la columna de contacto
  useEffect(() => {
    const prevSection = prevSectionRef.current;
    prevSectionRef.current = activeSection;

    if (prevSection === activeSection) return;
    if (activeSection !== "contacto" && prevSection !== "contacto") return;

    let raf1 = 0;
    let doneTimer: ReturnType<typeof setTimeout> | null = null;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const clearInlineTransforms = () => {
      for (const id of CONTACTO_CHANNEL_ORDER) {
        const el = floatingLinkRefs.current[id];
        if (!el) continue;
        el.style.willChange = "auto";
        el.style.transition = "";
        el.style.transform = "";
      }
    };

    if (activeSection === "contacto") {
      if (prefersReduced) {
        clearInlineTransforms();
        raf1 = requestAnimationFrame(() => {
          setSocialDockPhase("docked");
        });
      } else {
        const pane = getContactoPane();
        const paneRect = pane?.getBoundingClientRect();

        if (!paneRect) {
          clearInlineTransforms();
          raf1 = requestAnimationFrame(() => {
            setSocialDockPhase("docked");
          });
        } else {
          const deltas: Partial<
            Record<SocialChannelId, { dx: number; dy: number }>
          > = {};

          for (const id of CONTACTO_CHANNEL_ORDER) {
            const slotEl = getSocialSlot(id);
            const cornerEl = cornerSlotRefs.current[id];
            if (!slotEl || !cornerEl) continue;

            const slotRect = slotEl.getBoundingClientRect();
            const cornerRect = cornerEl.getBoundingClientRect();
            deltas[id] = {
              dx: slotRect.left - paneRect.left - cornerRect.left,
              dy: slotRect.top - paneRect.top - cornerRect.top,
            };
          }

          // inicia el vuelo gpu en el mismo frame del lienzo para evitar retrasos de aterrizaje
          for (const id of CONTACTO_CHANNEL_ORDER) {
            const el = floatingLinkRefs.current[id];
            const delta = deltas[id];
            if (!el || !delta) continue;

            const delay = ENTER_DELAYS[id];
            const duration = Math.max(120, ENTER_LANDING_MS - delay);
            el.style.willChange = "transform";
            el.style.transition = `transform ${duration}ms ${FLIGHT_EASING} ${delay}ms, background-color 200ms ease`;
            el.style.transform = `translate3d(${delta.dx}px, ${delta.dy}px, 0)`;
          }

          raf1 = requestAnimationFrame(() => {
            setSocialDockPhase("flying-to-contacto");
          });

          doneTimer = setTimeout(() => {
            for (const id of CONTACTO_CHANNEL_ORDER) {
              const el = floatingLinkRefs.current[id];
              if (el) el.style.willChange = "auto";
            }
            setSocialDockPhase("docked");
          }, ENTER_LANDING_MS);
        }
      }
    } else if (prevSection === "contacto") {
      if (prefersReduced) {
        clearInlineTransforms();
        raf1 = requestAnimationFrame(() => {
          setSocialDockPhase("corner");
        });
      } else {
        const pane = getContactoPane();
        const paneRect = pane?.getBoundingClientRect();

        // si estaban acoplados en contacto leemos coordenadas primero y escribimos despues
        if (phaseRef.current === "docked" && paneRect) {
          const startDeltas: Partial<
            Record<SocialChannelId, { dx: number; dy: number }>
          > = {};

          for (const id of CONTACTO_CHANNEL_ORDER) {
            const slotEl = getSocialSlot(id);
            const cornerEl = cornerSlotRefs.current[id];
            if (!slotEl || !cornerEl) continue;

            const slotRect = slotEl.getBoundingClientRect();
            const cornerRect = cornerEl.getBoundingClientRect();
            startDeltas[id] = {
              dx: slotRect.left - paneRect.left - cornerRect.left,
              dy: slotRect.top - paneRect.top - cornerRect.top,
            };
          }

          for (const id of CONTACTO_CHANNEL_ORDER) {
            const floatEl = floatingLinkRefs.current[id];
            const delta = startDeltas[id];
            if (!floatEl || !delta) continue;

            floatEl.style.transition = "none";
            floatEl.style.willChange = "transform";
            floatEl.style.transform = `translate3d(${delta.dx}px, ${delta.dy}px, 0)`;
          }

          // fuerza un unico reflow para fijar el origen antes de iniciar el regreso en este frame
          const firstEl = floatingLinkRefs.current[CONTACTO_CHANNEL_ORDER[0]];
          if (firstEl) {
            void firstEl.offsetWidth;
          }
        }

        for (const id of CONTACTO_CHANNEL_ORDER) {
          const el = floatingLinkRefs.current[id];
          if (!el) continue;

          const delay = EXIT_DELAYS[id];
          const duration = Math.max(120, EXIT_LANDING_MS - delay);
          el.style.willChange = "transform";
          el.style.transition = `transform ${duration}ms ${FLIGHT_EASING} ${delay}ms, background-color 200ms ease`;
          el.style.transform = "translate3d(0px, 0px, 0px)";
        }

        raf1 = requestAnimationFrame(() => {
          setSocialDockPhase("flying-to-corner");
        });

        doneTimer = setTimeout(() => {
          clearInlineTransforms();
          setSocialDockPhase("corner");
        }, EXIT_LANDING_MS);
      }
    }

    return () => {
      if (raf1) cancelAnimationFrame(raf1);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, [activeSection, getContactoPane, getSocialSlot, setSocialDockPhase]);

  const isDocked = socialDockPhase === "docked";
  const isInteractive = socialDockPhase === "corner";

  const renderCornerChannel = (id: SocialChannelId) => {
    const channel = SOCIAL_CHANNELS[id];
    return (
      <div
        ref={(el) => {
          cornerSlotRefs.current[id] = el;
        }}
        className="w-9 h-9 sm:w-10 sm:h-10"
      >
        <a
          ref={(el) => {
            floatingLinkRefs.current[id] = el;
          }}
          href={channel.href}
          target={channel.external ? "_blank" : undefined}
          rel={channel.external ? "noopener noreferrer" : undefined}
          aria-label={channel.cornerAriaLabel}
          aria-hidden={!isInteractive}
          tabIndex={isInteractive ? undefined : -1}
          className={`w-full h-full bg-black text-white flex items-center justify-center transition-colors duration-200 hover:bg-[#E60000] focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-2 ${
            isDocked
              ? "opacity-0 pointer-events-none"
              : isInteractive
                ? "opacity-100 pointer-events-auto"
                : "opacity-100 pointer-events-none"
          }`}
        >
          <SocialChannelIcon id={id} />
        </a>
      </div>
    );
  };

  return (
    <>
      {/* logo superior izquierdo fijo alineado al riel izquierdo del marco unificado */}
      <Link
        href="/"
        prefetch={false}
        onClick={(e) => {
          if (!isPlainLeftClick(e)) return;
          e.preventDefault();
          goHome();
        }}
        aria-label="Volver al inicio 890 ARQ"
        className="site-logo-anchor block cursor-pointer text-black transition-colors duration-200 hover:text-[#E60000] focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-4"
      >
        <BrandLogoSvg />
      </Link>

      {/* botones sociales en disposicion en l abajo a la derecha */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-[5px] pointer-events-none">
        {renderCornerChannel("mail")}
        <div className="flex items-center gap-[5px]">
          {renderCornerChannel("instagram")}
          {renderCornerChannel("whatsapp")}
        </div>
      </div>
    </>
  );
}
