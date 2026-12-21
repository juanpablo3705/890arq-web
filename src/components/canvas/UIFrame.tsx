"use client";

import React, { useEffect, useRef } from "react";
import {
  CANVAS_TRANSITION_MS,
  useCanvas,
  useSocialDock,
} from "./CanvasContext";
import { SocialChannelId } from "@/types/domain";
import {
  CONTACTO_CHANNEL_ORDER,
  SOCIAL_CHANNELS,
  SocialChannelIcon,
} from "./socialChannels";

const FLIGHT_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
const STAGGER_STEP_MS = 35;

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
      <button
        type="button"
        onClick={goHome}
        aria-label="Volver al inicio 890 ARQ"
        className="site-logo-anchor block cursor-pointer text-black transition-colors duration-200 hover:text-[#E60000] focus-visible:outline-2 focus-visible:outline-black focus-visible:outline-offset-4"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={76}
          height={76}
          viewBox="5 3 125 125"
          fill="none"
          className="block w-[56px] h-[56px] sm:w-[76px] sm:h-[76px]"
          aria-hidden="true"
        >
          <rect
            x="6.5"
            y="4.5"
            width="122"
            height="122"
            fill="white"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            d="M45.3281 44.0371C43.7461 44.0371 42.5215 44.4824 41.6543 45.373C40.7988 46.252 40.3711 47.5 40.3711 49.1172C40.3711 50.7344 40.8047 51.9941 41.6719 52.8965C42.5508 53.7871 43.7695 54.2324 45.3281 54.2324C46.9219 54.2324 48.1465 53.793 49.002 52.9141C49.8691 52.0234 50.3027 50.7578 50.3027 49.1172C50.3027 47.5117 49.8633 46.2637 48.9844 45.373C48.1172 44.4824 46.8984 44.0371 45.3281 44.0371ZM42.2344 42.5605C40.7227 42.1738 39.5391 41.4531 38.6836 40.3984C37.8398 39.3438 37.418 38.0723 37.418 36.584C37.418 34.498 38.127 32.8457 39.5449 31.627C40.9629 30.3965 42.8906 29.7812 45.3281 29.7812C47.7773 29.7812 49.7109 30.3965 51.1289 31.627C52.5469 32.8457 53.2559 34.498 53.2559 36.584C53.2559 38.0723 52.8281 39.3438 51.9727 40.3984C51.1289 41.4531 49.9512 42.1738 48.4395 42.5605C50.1973 42.9473 51.5391 43.7266 52.4648 44.8984C53.4023 46.0703 53.8711 47.5879 53.8711 49.4512C53.8711 51.8184 53.1152 53.6699 51.6035 55.0059C50.0918 56.3418 48 57.0098 45.3281 57.0098C42.6562 57.0098 40.5645 56.3477 39.0527 55.0234C37.5527 53.6875 36.8027 51.8418 36.8027 49.4863C36.8027 47.6113 37.2656 46.0879 38.1914 44.916C39.1289 43.7324 40.4766 42.9473 42.2344 42.5605ZM40.9512 36.918C40.9512 38.3242 41.3262 39.3965 42.0762 40.1348C42.8262 40.873 43.9102 41.2422 45.3281 41.2422C46.7578 41.2422 47.8477 40.873 48.5977 40.1348C49.3477 39.3965 49.7227 38.3242 49.7227 36.918C49.7227 35.4883 49.3477 34.3984 48.5977 33.6484C47.8594 32.8984 46.7695 32.5234 45.3281 32.5234C43.9102 32.5234 42.8262 32.9043 42.0762 33.666C41.3262 34.416 40.9512 35.5 40.9512 36.918Z"
            fill="currentColor"
          />
          <path
            d="M66.668 44.8633C68.1797 44.8633 69.3633 44.3184 70.2188 43.2285C71.0859 42.1387 71.5195 40.6328 71.5195 38.7109C71.5195 36.7891 71.0859 35.2832 70.2188 34.1934C69.3633 33.1035 68.1797 32.5586 66.668 32.5586C65.0977 32.5586 63.9141 33.0801 63.1172 34.123C62.3203 35.1543 61.9219 36.6836 61.9219 38.7109C61.9219 40.75 62.3145 42.2852 63.0996 43.3164C63.8965 44.3477 65.0859 44.8633 66.668 44.8633ZM60.3398 55.9551V52.6855C61.0781 53.1191 61.8633 53.4531 62.6953 53.6875C63.5273 53.9102 64.3945 54.0215 65.2969 54.0215C67.5469 54.0215 69.2461 53.1777 70.3945 51.4902C71.5547 49.791 72.1348 47.2949 72.1348 44.002C71.584 45.1738 70.8105 46.0762 69.8145 46.709C68.8184 47.3301 67.6758 47.6406 66.3867 47.6406C63.8555 47.6406 61.8926 46.8613 60.498 45.3027C59.1152 43.7441 58.4238 41.5352 58.4238 38.6758C58.4238 35.8516 59.1328 33.666 60.5508 32.1191C61.9805 30.5605 63.9961 29.7812 66.5977 29.7812C69.6445 29.7812 71.877 30.877 73.2949 33.0684C74.7129 35.2598 75.4219 38.7051 75.4219 43.4043C75.4219 47.8223 74.5664 51.1973 72.8555 53.5293C71.1562 55.8496 68.6836 57.0098 65.4375 57.0098C64.582 57.0098 63.7207 56.916 62.8535 56.7285C61.9863 56.5527 61.1484 56.2949 60.3398 55.9551Z"
            fill="currentColor"
          />
          <path
            d="M88.7109 29.8691C91.5117 29.8691 93.627 31.0117 95.0566 33.2969C96.498 35.582 97.2188 38.9629 97.2188 43.4395C97.2188 47.916 96.498 51.2969 95.0566 53.582C93.627 55.8672 91.5117 57.0098 88.7109 57.0098C85.9102 57.0098 83.7949 55.8672 82.3652 53.582C80.9355 51.2969 80.2207 47.916 80.2207 43.4395C80.2207 38.9629 80.9355 35.582 82.3652 33.2969C83.7949 31.0117 85.9102 29.8691 88.7109 29.8691ZM88.7109 54.1973C90.375 54.1973 91.6113 53.3125 92.4199 51.543C93.2402 49.7734 93.6504 47.0723 93.6504 43.4395C93.6504 41.5059 93.5332 39.7598 93.2988 38.2012L84.9316 51.2969C85.8105 53.2305 87.0703 54.1973 88.7109 54.1973ZM88.7109 32.6816C87.0586 32.6816 85.8223 33.5664 85.002 35.3359C84.1934 37.1055 83.7891 39.8066 83.7891 43.4395C83.7891 45.0918 83.9004 46.6387 84.123 48.0801L92.3145 35.0195C91.4238 33.4609 90.2227 32.6816 88.7109 32.6816Z"
            fill="currentColor"
          />
          <path
            d="M45.3281 75.3848L41.584 88.8145H49.0723L45.3281 75.3848ZM43.1836 72.2559H47.4902L55.5234 98.5H51.8496L49.916 91.6621H40.7227L38.8242 98.5H35.1504L43.1836 72.2559Z"
            fill="currentColor"
          />
          <path
            d="M69.5508 86.1074C70.4648 86.3418 71.2441 86.7871 71.8887 87.4434C72.5332 88.0879 73.3359 89.3828 74.2969 91.3281L77.8652 98.5H74.0508L70.9219 91.873C70.0195 89.9863 69.2051 88.7734 68.4785 88.2344C67.7637 87.6836 66.8262 87.4082 65.666 87.4082H62.2734V98.5H58.7051V72.2559H66.0176C68.9004 72.2559 71.1094 72.9062 72.6445 74.207C74.1797 75.5078 74.9473 77.3887 74.9473 79.8496C74.9473 81.584 74.4727 83.002 73.5234 84.1035C72.5859 85.1934 71.2617 85.8613 69.5508 86.1074ZM62.2734 75.1738V84.4902H66.1582C67.8574 84.4902 69.123 84.1094 69.9551 83.3477C70.7871 82.5859 71.2031 81.4199 71.2031 79.8496C71.2031 78.3379 70.7578 77.1836 69.8672 76.3867C68.9883 75.5781 67.7051 75.1738 66.0176 75.1738H62.2734Z"
            fill="currentColor"
          />
          <path
            d="M89.3965 98.9746C89.3145 98.9746 89.1973 98.9805 89.0449 98.9922C88.8926 99.0039 88.7695 99.0098 88.6758 99.0098C85.7461 99.0098 83.5547 97.8848 82.1016 95.6348C80.6602 93.3848 79.9395 89.9746 79.9395 85.4043C79.9395 80.8223 80.6602 77.4062 82.1016 75.1562C83.5547 72.9062 85.7578 71.7812 88.7109 71.7812C91.6758 71.7812 93.8789 72.9062 95.3203 75.1562C96.7734 77.4062 97.5 80.8223 97.5 85.4043C97.5 88.8496 97.0957 91.627 96.2871 93.7363C95.4902 95.834 94.2773 97.3047 92.6484 98.1484L96.1641 101.488L93.5098 103.246L89.3965 98.9746ZM93.791 85.4043C93.791 81.5488 93.3926 78.7949 92.5957 77.1426C91.8105 75.4902 90.5156 74.6641 88.7109 74.6641C86.918 74.6641 85.623 75.4902 84.8262 77.1426C84.041 78.7949 83.6484 81.5488 83.6484 85.4043C83.6484 89.248 84.041 91.9961 84.8262 93.6484C85.623 95.3008 86.918 96.127 88.7109 96.127C90.5156 96.127 91.8105 95.3066 92.5957 93.666C93.3926 92.0137 93.791 89.2598 93.791 85.4043Z"
            fill="currentColor"
          />
          <line
            x1="27.4482"
            y1="63.5"
            x2="107.552"
            y2="63.5"
            stroke="currentColor"
            strokeWidth="4"
          />
        </svg>
      </button>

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
