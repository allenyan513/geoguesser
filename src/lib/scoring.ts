/**
 * Scoring system for GeoGuesser.
 *
 * Uses a logarithmic decay: closer guesses get exponentially more points.
 * Max score per round: 5000
 * Perfect guess (<50m): 5000
 * Within 150km: ~4000+
 * Within 1000km: ~2000+
 * Within 5000km: ~500+
 * >10000km: ~0
 */

const MAX_SCORE = 5000;
const DECAY_RATE = 0.0005; // Controls how fast score drops with distance

/**
 * Calculate the distance between two points on Earth using the Haversine formula.
 * Returns distance in kilometers.
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Calculate score based on distance in km.
 */
export function calculateScore(distanceKm: number): number {
  if (distanceKm < 0.05) return MAX_SCORE; // Within 50m = perfect
  const score = Math.round(MAX_SCORE * Math.exp(-DECAY_RATE * distanceKm));
  return Math.max(0, score);
}

/**
 * Format distance for display.
 */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 100) return `${km.toFixed(1)} km`;
  return `${Math.round(km).toLocaleString()} km`;
}
