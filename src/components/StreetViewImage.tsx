"use client";

import { useState } from "react";

interface StreetViewImageProps {
  panoId: string;
}

/**
 * Displays a Google Street View static image using the panorama ID.
 */
export function StreetViewImage({ panoId }: StreetViewImageProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const imageUrl = `https://maps.googleapis.com/maps/api/streetview?size=1200x800&pano=${panoId}&key=${apiKey}`;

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
        onError={() => setError(true)}
        draggable={false}
      />
      {/* Google attribution */}
      <div className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs text-white/70">
        © Google Street View
      </div>
    </div>
  );
}
