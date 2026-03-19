/**
 * Mapillary API integration
 * Fetches random street-level images from around the world.
 */

const MAPILLARY_API = "https://graph.mapillary.com";

export interface MapillaryImage {
  id: string;
  lat: number;
  lng: number;
  thumbUrl: string;
  fullUrl: string;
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
 * Search for Mapillary images near a random point.
 * Retries with different regions if no images found.
 */
export async function getRandomMapillaryImage(
  clientToken: string,
  maxRetries = 10
): Promise<MapillaryImage | null> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const region = WORLD_REGIONS[Math.floor(Math.random() * WORLD_REGIONS.length)];
    const lng = randomInRange(region[0], region[2]);
    const lat = randomInRange(region[1], region[3]);

    // Search within ~50km radius
    const bbox = `${lng - 0.5},${lat - 0.5},${lng + 0.5},${lat + 0.5}`;

    try {
      const response = await fetch(
        `${MAPILLARY_API}/images?access_token=${clientToken}&fields=id,geometry,thumb_1024_url,thumb_2048_url&bbox=${bbox}&limit=20&is_pano=false`,
        { next: { revalidate: 0 } }
      );

      if (!response.ok) continue;

      const data = await response.json();
      if (!data.data || data.data.length === 0) continue;

      // Pick a random image from results
      const img = data.data[Math.floor(Math.random() * data.data.length)];

      return {
        id: img.id,
        lat: img.geometry.coordinates[1],
        lng: img.geometry.coordinates[0],
        thumbUrl: img.thumb_1024_url,
        fullUrl: img.thumb_2048_url || img.thumb_1024_url,
      };
    } catch {
      continue;
    }
  }

  return null;
}

/**
 * Get a batch of random images for a full game (5 rounds).
 */
export async function getGameImages(
  clientToken: string,
  count = 5
): Promise<MapillaryImage[]> {
  const images: MapillaryImage[] = [];
  const usedRegionIndices = new Set<number>();

  for (let i = 0; i < count; i++) {
    // Try to use different regions for variety
    let image: MapillaryImage | null = null;
    let attempts = 0;

    while (!image && attempts < 15) {
      image = await getRandomMapillaryImage(clientToken);
      attempts++;
    }

    if (image) {
      images.push(image);
    }
  }

  return images;
}
