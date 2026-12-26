"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ProjectMediaItem } from "@/types/domain";

const LOUPE_SIZE = 328;
const LOUPE_RADIUS = LOUPE_SIZE / 2;
const MIN_ZOOM = 1.8;
const MAX_ZOOM = 5;
const TOUCH_ZOOM = 2.4;

interface LightboxLoupeProps {
  item: ProjectMediaItem;
  onZoomChange?: (zoom: number) => void;
  touchZoomed?: boolean;
  onTouchZoomChange?: (zoomed: boolean) => void;
}

// visor con lupa optica en gpu para raton y ampliacion desplazable en pantallas tactiles
export function LightboxLoupe({
  item,
  onZoomChange,
  touchZoomed = false,
  onTouchZoomChange,
}: LightboxLoupeProps) {
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const loupeRef = useRef<HTMLDivElement>(null);
  const zoomImgRef = useRef<HTMLImageElement>(null);

  const rectRef = useRef<DOMRect | null>(null);
  const pointerRef = useRef<{ rx: number; ry: number } | null>(null);
  const touchTapRef = useRef<{
    x: number;
    y: number;
    ratioX: number;
    ratioY: number;
    time: number;
  } | null>(null);
  const pendingTapFocusRef = useRef<{ ratioX: number; ratioY: number } | null>(
    null
  );
  const zoomRef = useRef<number>(2.6);
  const rafRef = useRef<number | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [baseSize, setBaseSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const computeBaseZoom = useCallback(
    (rect: DOMRect) => {
      const natW = imgRef.current?.naturalWidth || item.width;
      const nativeScale = rect.width > 0 ? natW / rect.width : 2.6;
      return Math.min(
        MAX_ZOOM,
        Math.max(2.6, Number((nativeScale * 1.45).toFixed(2)))
      );
    },
    [item.width]
  );

  // actualiza dimensiones de la imagen ampliada solo cuando cambia escala o tamano
  const syncZoomSize = useCallback((zoom: number) => {
    const rect = rectRef.current;
    const zoomImg = zoomImgRef.current;
    if (!rect || !zoomImg) return;

    zoomImg.style.width = `${(rect.width * zoom).toFixed(1)}px`;
    zoomImg.style.height = `${(rect.height * zoom).toFixed(1)}px`;
  }, []);

  // actualiza solo transformaciones gpu al desplazar el puntero
  const syncPositions = useCallback((rx: number, ry: number, zoom: number) => {
    const loupe = loupeRef.current;
    const zoomImg = zoomImgRef.current;
    if (!loupe || !zoomImg) return;

    loupe.style.transform = `translate3d(${(rx - LOUPE_RADIUS).toFixed(1)}px, ${(ry - LOUPE_RADIUS).toFixed(1)}px, 0)`;
    zoomImg.style.transform = `translate3d(${(LOUPE_RADIUS - rx * zoom).toFixed(1)}px, ${(LOUPE_RADIUS - ry * zoom).toFixed(1)}px, 0)`;
  }, []);

  const measure = useCallback(() => {
    const img = imgRef.current;
    if (!img) return;
    const rect = img.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    if (!touchZoomed) {
      setBaseSize({ width: rect.width, height: rect.height });
    }
    rectRef.current = rect;
    const nextZoom = computeBaseZoom(rect);
    zoomRef.current = nextZoom;
    onZoomChange?.(nextZoom);
    syncZoomSize(nextZoom);
    if (pointerRef.current) {
      syncPositions(pointerRef.current.rx, pointerRef.current.ry, nextZoom);
    }
  }, [computeBaseZoom, onZoomChange, syncPositions, syncZoomSize, touchZoomed]);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    const ro = new ResizeObserver(measure);
    ro.observe(img);
    measure();
    return () => {
      ro.disconnect();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [item.url, measure]);

  // centra el contenedor desplazable sobre el punto tocado al activar el zoom tactil
  useEffect(() => {
    if (!touchZoomed) {
      pendingTapFocusRef.current = null;
      return;
    }
    const scroller = scrollWrapRef.current;
    if (!scroller) return;

    const focusPoint = pendingTapFocusRef.current ?? {
      ratioX: 0.5,
      ratioY: 0.5,
    };
    pendingTapFocusRef.current = null;

    const raf = requestAnimationFrame(() => {
      const targetLeft =
        scroller.scrollWidth * focusPoint.ratioX - scroller.clientWidth / 2;
      const targetTop =
        scroller.scrollHeight * focusPoint.ratioY - scroller.clientHeight / 2;
      scroller.scrollTo({
        left: Math.max(0, targetLeft),
        top: Math.max(0, targetTop),
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [touchZoomed, baseSize]);

  // ajusta el nivel de aumento con la rueda del mouse mientras la lupa esta activa
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const handleWheel = (e: WheelEvent) => {
      if (!pointerRef.current || !rectRef.current) return;
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.35 : -0.35;
      const clamped = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, Number((zoomRef.current + step).toFixed(2)))
      );
      if (clamped === zoomRef.current) return;
      zoomRef.current = clamped;
      onZoomChange?.(clamped);
      syncZoomSize(clamped);
      syncPositions(pointerRef.current.rx, pointerRef.current.ry, clamped);
    };

    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      stage.removeEventListener("wheel", handleWheel);
    };
  }, [onZoomChange, syncPositions, syncZoomSize]);

  const schedulePositionSync = () => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (!pointerRef.current) return;
      syncPositions(
        pointerRef.current.rx,
        pointerRef.current.ry,
        zoomRef.current
      );
    });
  };

  const updateFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || touchZoomed) return;
    const img = imgRef.current;
    if (!img) return;
    const hadRect = Boolean(rectRef.current);
    const rect = rectRef.current ?? img.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    if (!hadRect) {
      rectRef.current = rect;
      const baseZoom = computeBaseZoom(rect);
      zoomRef.current = baseZoom;
      onZoomChange?.(baseZoom);
      syncZoomSize(baseZoom);
    }
    const rx = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const ry = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    pointerRef.current = { rx, ry };
    schedulePositionSync();
    if (!isActive) setIsActive(true);
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    // refresca dimensiones por si el modal cambio de posicion al abrirse
    rectRef.current = null;
    updateFromPointer(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updateFromPointer(e);
  };

  const handlePointerLeave = () => {
    pointerRef.current = null;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsActive(false);
  };

  const handleTouchPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || !onTouchZoomChange) return;
    const img = imgRef.current;
    if (!img) return;
    const rect = img.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    if (!touchZoomed) {
      setBaseSize({ width: rect.width, height: rect.height });
    }
    const ratioX = Math.max(
      0,
      Math.min(1, (e.clientX - rect.left) / rect.width)
    );
    const ratioY = Math.max(
      0,
      Math.min(1, (e.clientY - rect.top) / rect.height)
    );
    touchTapRef.current = {
      x: e.clientX,
      y: e.clientY,
      ratioX,
      ratioY,
      time: Date.now(),
    };
  };

  const handleTouchPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || !onTouchZoomChange) return;
    const start = touchTapRef.current;
    touchTapRef.current = null;
    if (!start) return;
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (moved > 10 || Date.now() - start.time > 350) return;

    const next = !touchZoomed;
    if (next) {
      pendingTapFocusRef.current = {
        ratioX: start.ratioX,
        ratioY: start.ratioY,
      };
    }
    onTouchZoomChange(next);
  };

  const zoomedStyle: React.CSSProperties | undefined =
    touchZoomed && baseSize
      ? {
          width: `${Math.round(baseSize.width * TOUCH_ZOOM)}px`,
          height: `${Math.round(baseSize.height * TOUCH_ZOOM)}px`,
        }
      : undefined;

  return (
    <div
      ref={scrollWrapRef}
      className={
        touchZoomed
          ? "max-w-[calc(94vw-2rem)] md:max-w-[calc(min(94vw,1280px)-3rem)] max-h-[78dvh] overflow-auto overscroll-contain touch-pan-x touch-pan-y"
          : "max-w-full overflow-visible"
      }
    >
      <div
        ref={stageRef}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handleTouchPointerDown}
        onPointerUp={handleTouchPointerUp}
        className={`site-fade-enter relative inline-block select-none ${
          touchZoomed
            ? "max-w-none cursor-zoom-out"
            : isActive
              ? "max-w-full cursor-none"
              : "max-w-full cursor-crosshair"
        }`}
      >
        <Image
          ref={imgRef}
          src={item.url}
          alt={item.alt}
          width={item.width}
          height={item.height}
          unoptimized
          onLoad={measure}
          draggable={false}
          style={zoomedStyle}
          className={
            touchZoomed && zoomedStyle
              ? "block max-w-none max-h-none object-contain"
              : "block max-w-full max-h-[78dvh] w-auto h-auto object-contain"
          }
        />

        {/* lente circular con imagen a resolucion nativa sincronizada al puntero */}
        <div
          ref={loupeRef}
          aria-hidden="true"
          data-active={isActive && !touchZoomed ? "true" : "false"}
          style={{ width: LOUPE_SIZE, height: LOUPE_SIZE }}
          className="loupe-lens"
        >
          <Image
            ref={zoomImgRef}
            src={item.url}
            alt=""
            width={item.width}
            height={item.height}
            unoptimized
            draggable={false}
            className="loupe-zoom-img"
          />

          {/* reticula optica al centro de la lupa */}
          <span className="loupe-reticle" />
        </div>
      </div>
    </div>
  );
}
