/**
 * Google Street View integration.
 * Finds random street-level panoramas from around the world.
 */

const METADATA_API = "https://maps.googleapis.com/maps/api/streetview/metadata";

export interface StreetViewLocation {
  panoId: string;
  lat: number;
  lng: number;
}

// Bounding boxes of interesting areas around the world
// [minLng, minLat, maxLng, maxLat]
const WORLD_REGIONS: [number, number, number, number][] = [
  // Western Europe
  [-10, 35, 20, 60],
  // Eastern Europe
  [20, 40, 45, 60],
  // North America (US + Canada)
  [-125, 25, -70, 50],
  // South America
  [-75, -35, -35, 5],
  // Southeast Asia
  [95, -10, 140, 25],
  // Japan & Korea
  [125, 30, 145, 45],
  // Australia
  [115, -40, 155, -10],
  // Southern Africa
  [15, -35, 35, -22],
  // Middle East
  [35, 25, 55, 40],
  // India
  [68, 8, 90, 35],
];

function randomInRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Check if Google Street View coverage exists near a random point.
 * Returns the pano ID and snapped coordinates if found.
 */
async function findRandomPanorama(
  apiKey: string,
  maxRetries = 15
): Promise<StreetViewLocation | null> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const region =
      WORLD_REGIONS[Math.floor(Math.random() * WORLD_REGIONS.length)];
    const lng = randomInRange(region[0], region[2]);
    const lat = randomInRange(region[1], region[3]);

    try {
      const res = await fetch(
        `${METADATA_API}?location=${lat},${lng}&radius=5000&source=outdoor&key=${apiKey}`
      );
      if (!res.ok) continue;

      const data = await res.json();
      if (data.status !== "OK" || !data.pano_id) continue;

      return {
        panoId: data.pano_id,
        lat: data.location.lat,
        lng: data.location.lng,
      };
    } catch {
      continue;
    }
  }

  return null;
}

/**
 * Get a batch of random Street View locations for a full game.
 */
export async function getGameLocations(
  apiKey: string,
  count = 5
): Promise<StreetViewLocation[]> {
  const locations: StreetViewLocation[] = [];

  for (let i = 0; i < count; i++) {
    const location = await findRandomPanorama(apiKey);
    if (location) {
      locations.push(location);
    }
  }

  return locations;
}
