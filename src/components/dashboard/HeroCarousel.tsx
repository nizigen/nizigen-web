"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type HeroItem = {
  id: string;
  title: string;
  coverUrl?: string;
};

export function HeroCarousel({ items }: { items: HeroItem[] }) {
  const safeItems = useMemo(() => (items.length ? items : [{ id: "empty", title: "暂无推荐" }]), [items]);
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const current = safeItems[index % safeItems.length];
  const length = safeItems.length;

  useEffect(() => {
    if (isPaused || length <= 1) {
      return;
    }
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isPaused, length]);

  function prev() {
    setIndex((prevIndex) => (prevIndex - 1 + length) % length);
  }

  function next() {
    setIndex((prevIndex) => (prevIndex + 1) % length);
  }

  function onTouchStart(clientX: number) {
    touchStartXRef.current = clientX;
  }

  function onTouchEnd(clientX: number) {
    if (touchStartXRef.current === null) {
      return;
    }
    const diff = clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(diff) < 40) {
      return;
    }
    if (diff > 0) {
      prev();
      return;
    }
    next();
  }

  return (
    <section
      className="surface-base overflow-hidden rounded-card"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div
        className="relative"
        onTouchStart={(event) => onTouchStart(event.changedTouches[0]?.clientX ?? 0)}
        onTouchEnd={(event) => onTouchEnd(event.changedTouches[0]?.clientX ?? 0)}
      >
        <div className="aspect-[16/7] bg-slate-900/60">
          {current.coverUrl ? <img src={current.coverUrl} alt={current.title} className="h-full w-full object-cover" /> : null}
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-4">
          <p className="text-sm font-semibold text-white">{current.title}</p>
        </div>
        <button
          type="button"
          aria-label="prev slide"
          className="focus-ring absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-black/35 px-2 py-1 text-xs text-white"
          onClick={prev}
        >
          ‹
        </button>
        <button
          type="button"
          aria-label="next slide"
          className="focus-ring absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-black/35 px-2 py-1 text-xs text-white"
          onClick={next}
        >
          ›
        </button>
      </div>
      <div className="flex items-center justify-center gap-2 p-3">
        {safeItems.map((item, i) => (
          <button
            key={item.id}
            type="button"
            aria-label={`slide ${i + 1}`}
            className={`focus-ring h-2.5 w-2.5 rounded-full ${i === index ? "bg-sky-300" : "bg-slate-500/60"}`}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
    </section>
  );
}
