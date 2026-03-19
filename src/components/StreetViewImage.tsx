"use client";

import { useState } from "react";

interface StreetViewImageProps {
  mapillaryImageId: string;
}

/**
 * Displays a Mapillary street view image.
 * Shows the 2048px version from Mapillary's CDN.
 */
export function StreetViewImage({ mapillaryImageId }: StreetViewImageProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Mapillary CDN image URL pattern
  const imageUrl = `https://scontent.mapillary.com/thumbs/2048/${mapillaryImageId}`;
  const fallbackUrl = `https://scontent.mapillary.com/thumbs/1024/${mapillaryImageId}`;

  if (error) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[var(--color-surface)]">
        <p className="text-[var(--color-text-muted)]">Failed to load image</p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-primary)] border-t-transparent" />
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt="Street view - guess the location!"
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          loading ? "opacity-0" : "opacity-100"
        }`}
        onLoad={() => setLoading(false)}
        onError={() => {
          // Try fallback URL
          const img = document.querySelector(
            `img[src="${imageUrl}"]`
          ) as HTMLImageElement;
          if (img && img.src !== fallbackUrl) {
            img.src = fallbackUrl;
          } else {
            setError(true);
          }
        }}
        draggable={false}
      />
      {/* Mapillary attribution */}
      <div className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs text-white/70">
        © Mapillary
      </div>
    </div>
  );
}
