"use client";

import { useRef, useEffect, useState, useCallback } from "react";

interface GuessMapProps {
  onGuess: (lat: number, lng: number) => void;
  disabled?: boolean;
  /** After a guess: show the actual location and a line to the guess */
  result?: {
    actualLat: number;
    actualLng: number;
    guessLat: number;
    guessLng: number;
  } | null;
}

/**
 * Interactive Google Map for placing guesses.
 * Starts collapsed in a corner, expands on hover/click.
 */
export function GuessMap({ onGuess, disabled, result }: GuessMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || !window.google) return;

    const map = new google.maps.Map(mapRef.current, {
      center: { lat: 20, lng: 0 },
      zoom: 2,
      minZoom: 2,
      streetViewControl: false,
      mapTypeControl: false,
      fullscreenControl: false,
      zoomControl: true,
      gestureHandling: "greedy",
      styles: [
        {
          featureType: "all",
          elementType: "labels",
          stylers: [{ visibility: "on" }],
        },
        {
          featureType: "administrative",
          elementType: "geometry",
          stylers: [{ visibility: "simplified" }],
        },
      ],
    });

    mapInstanceRef.current = map;

    if (!disabled) {
      map.addListener("click", (e: google.maps.MapMouseEvent) => {
        if (!e.latLng) return;
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        setSelectedPosition({ lat, lng });

        // Update or create marker
        if (markerRef.current) {
          markerRef.current.setPosition(e.latLng);
        } else {
          markerRef.current = new google.maps.Marker({
            position: e.latLng,
            map,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 10,
              fillColor: "#6c63ff",
              fillOpacity: 1,
              strokeColor: "#fff",
              strokeWeight: 3,
            },
          });
        }
      });
    }

    return () => {
      google.maps.event.clearInstanceListeners(map);
    };
  }, [disabled]);

  // Show result overlay (actual location + line)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !result) return;

    // Clear old marker
    if (markerRef.current) {
      markerRef.current.setMap(null);
      markerRef.current = null;
    }

    // Guess marker (purple)
    new google.maps.Marker({
      position: { lat: result.guessLat, lng: result.guessLng },
      map,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 10,
        fillColor: "#6c63ff",
        fillOpacity: 1,
        strokeColor: "#fff",
        strokeWeight: 3,
      },
      title: "Your guess",
    });

    // Actual marker (green)
    new google.maps.Marker({
      position: { lat: result.actualLat, lng: result.actualLng },
      map,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 10,
        fillColor: "#22c55e",
        fillOpacity: 1,
        strokeColor: "#fff",
        strokeWeight: 3,
      },
      title: "Actual location",
    });

    // Line between guess and actual
    new google.maps.Polyline({
      path: [
        { lat: result.guessLat, lng: result.guessLng },
        { lat: result.actualLat, lng: result.actualLng },
      ],
      map,
      strokeColor: "#f59e0b",
      strokeWeight: 2,
      strokeOpacity: 0.8,
      geodesic: true,
    });

    // Fit bounds to show both markers
    const bounds = new google.maps.LatLngBounds();
    bounds.extend({ lat: result.guessLat, lng: result.guessLng });
    bounds.extend({ lat: result.actualLat, lng: result.actualLng });
    map.fitBounds(bounds, 60);
    setExpanded(true);
  }, [result]);

  const handleGuess = useCallback(() => {
    if (selectedPosition && !disabled) {
      onGuess(selectedPosition.lat, selectedPosition.lng);
    }
  }, [selectedPosition, disabled, onGuess]);

  return (
    <div
      className={`absolute bottom-4 right-4 z-10 transition-all duration-300 ease-out ${
        expanded
          ? "h-[60%] w-[45%] rounded-xl"
          : "h-[200px] w-[280px] rounded-lg hover:h-[50%] hover:w-[40%]"
      }`}
      onMouseEnter={() => !result && setExpanded(true)}
      onMouseLeave={() => !result && !selectedPosition && setExpanded(false)}
      style={{
        boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
        border: "2px solid var(--color-border)",
      }}
    >
      <div ref={mapRef} className="h-full w-full rounded-inherit" />

      {/* Guess button */}
      {!disabled && selectedPosition && !result && (
        <button
          onClick={handleGuess}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg px-8 py-3 font-bold text-white transition-colors"
          style={{
            background: "var(--color-primary)",
          }}
          onMouseOver={(e) =>
            (e.currentTarget.style.background = "var(--color-primary-hover)")
          }
          onMouseOut={(e) =>
            (e.currentTarget.style.background = "var(--color-primary)")
          }
        >
          GUESS
        </button>
      )}
    </div>
  );
}
