"use client";

import { Children, MouseEvent, PointerEvent, ReactNode, useCallback, useEffect, useRef, useState } from "react";

type ScrollableFilterRailProps = {
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
};

type RailEdges = {
  left: boolean;
  right: boolean;
};

export function ScrollableFilterRail({ children, className = "", ariaLabel }: ScrollableFilterRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const hasPointerCaptureRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);
  const draggedRef = useRef(false);
  const [edges, setEdges] = useState<RailEdges>({ left: false, right: false });
  const [isDragging, setIsDragging] = useState(false);

  const updateEdges = useCallback(() => {
    const rail = railRef.current;
    if (!rail) {
      return;
    }
    const maxScrollLeft = rail.scrollWidth - rail.clientWidth;
    setEdges({
      left: rail.scrollLeft > 2,
      right: maxScrollLeft - rail.scrollLeft > 2
    });
  }, []);

  useEffect(() => {
    updateEdges();
    const rail = railRef.current;
    if (!rail) {
      return;
    }
    const activeItem = rail.querySelector<HTMLElement>('[data-active="true"]');
    activeItem?.scrollIntoView({ block: "nearest", inline: "nearest" });
    updateEdges();

    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const resizeObserver = new ResizeObserver(updateEdges);
    resizeObserver.observe(rail);
    return () => resizeObserver.disconnect();
  }, [children, updateEdges]);

  const scrollByPage = (direction: "left" | "right") => {
    const rail = railRef.current;
    if (!rail) {
      return;
    }
    rail.scrollBy({
      left: direction === "left" ? -rail.clientWidth * 0.72 : rail.clientWidth * 0.72,
      behavior: "smooth"
    });
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const rail = railRef.current;
    if (!rail || event.button !== 0 || rail.scrollWidth <= rail.clientWidth) {
      return;
    }
    pointerIdRef.current = event.pointerId;
    startXRef.current = event.clientX;
    startScrollLeftRef.current = rail.scrollLeft;
    draggedRef.current = false;
    hasPointerCaptureRef.current = false;
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rail = railRef.current;
    if (!rail || pointerIdRef.current !== event.pointerId) {
      return;
    }
    const deltaX = event.clientX - startXRef.current;
    if (Math.abs(deltaX) <= 4 && !draggedRef.current) {
      return;
    }
    if (!draggedRef.current) {
      draggedRef.current = true;
      hasPointerCaptureRef.current = true;
      setIsDragging(true);
      rail.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    rail.scrollLeft = startScrollLeftRef.current - deltaX;
    updateEdges();
  };

  const stopDragging = (event: PointerEvent<HTMLDivElement>) => {
    const rail = railRef.current;
    if (rail && pointerIdRef.current === event.pointerId && hasPointerCaptureRef.current) {
      rail.releasePointerCapture(event.pointerId);
    }
    pointerIdRef.current = null;
    hasPointerCaptureRef.current = false;
    setIsDragging(false);
  };

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!draggedRef.current) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    draggedRef.current = false;
  };

  const itemCount = Children.count(children);

  return (
    <div className={`group/filter-rail relative min-w-0 ${className}`}>
      <div
        ref={railRef}
        aria-label={ariaLabel}
        className={`scrollbar-none flex min-w-0 gap-2 overflow-x-auto whitespace-nowrap py-1 ${isDragging ? "cursor-grabbing select-none" : "cursor-grab"}`}
        onClickCapture={handleClickCapture}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onScroll={updateEdges}
        role={ariaLabel ? "group" : undefined}
      >
        {children}
      </div>
      {edges.left ? <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#0b1120] to-transparent" /> : null}
      {edges.right ? <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#0b1120] to-transparent" /> : null}
      {itemCount > 1 && edges.left ? (
        <button
          type="button"
          aria-label="向左查看更多筛选"
          className="absolute left-0 top-1/2 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#101827]/92 text-sm text-slate-100 opacity-0 shadow-lg transition group-hover/filter-rail:flex group-hover/filter-rail:opacity-100"
          onClick={() => scrollByPage("left")}
        >
          {"<"}
        </button>
      ) : null}
      {itemCount > 1 && edges.right ? (
        <button
          type="button"
          aria-label="向右查看更多筛选"
          className="absolute right-0 top-1/2 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#101827]/92 text-sm text-slate-100 opacity-0 shadow-lg transition group-hover/filter-rail:flex group-hover/filter-rail:opacity-100"
          onClick={() => scrollByPage("right")}
        >
          {">"}
        </button>
      ) : null}
    </div>
  );
}
