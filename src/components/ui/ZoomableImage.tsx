"use client";

import Image from "next/image";
import { useState, type MouseEvent } from "react";

export default function ZoomableImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  function followPointer(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setOrigin({
      x: Math.min(100, Math.max(0, x)),
      y: Math.min(100, Math.max(0, y)),
    });
  }

  return (
    <button
      type="button"
      aria-label={`${alt}. Perbesar gambar`}
      aria-pressed={zoomed}
      className={`relative block w-full overflow-hidden ${zoomed ? "cursor-zoom-out" : "cursor-zoom-in"} ${className}`}
      onDoubleClick={(event) => {
        followPointer(event);
        setZoomed((current) => !current);
      }}
      onClick={(event) => {
        if (event.detail === 0) {
          setOrigin({ x: 50, y: 50 });
          setZoomed((current) => !current);
        }
      }}
      onMouseMove={(event) => {
        if (zoomed) followPointer(event);
      }}
    >
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        draggable={false}
        className={`pointer-events-none select-none object-contain transition-transform duration-200 ${zoomed ? "scale-[1.8]" : "scale-100"}`}
        style={{ transformOrigin: `${origin.x}% ${origin.y}%` }}
      />
      <span className="pointer-events-none absolute bottom-4 left-1/2 w-max max-w-[90%] -translate-x-1/2 rounded-full bg-white/85 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
        {zoomed
          ? "Arahkan mouse untuk melihat detail. Klik dua kali untuk reset zoom."
          : "Klik dua kali untuk memperbesar."}
      </span>
    </button>
  );
}
