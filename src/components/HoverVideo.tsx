"use client";
import { useEffect, useRef } from "react";

// Plays muted when on screen (mobile) or on hover (desktop); keeps the page light by loading metadata only.
export function HoverVideo({ src, className = "" }: { src: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const touch = window.matchMedia("(hover: none)").matches;
    if (!touch) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.6 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      src={`${src}#t=2`}
      muted
      loop
      playsInline
      preload="metadata"
      className={className}
      onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
      onMouseLeave={(e) => e.currentTarget.pause()}
    />
  );
}
