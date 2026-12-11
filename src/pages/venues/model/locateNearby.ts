const permissionDenied = 1;

export function locationErrorCode(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined;
  return typeof error.code === 'number' ? error.code : undefined;
}

function readPosition(geolocation: Geolocation, options: PositionOptions) {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    geolocation.getCurrentPosition(resolve, reject, options);
  });
}

export async function locateNearby(geolocation: Geolocation): Promise<GeolocationPosition> {
  try {
    return await readPosition(geolocation, { timeout: 12_000, maximumAge: 60_000 });
  } catch (error) {
    if (locationErrorCode(error) === permissionDenied) throw error;
    return readPosition(geolocation, { timeout: 25_000, maximumAge: 300_000, enableHighAccuracy: true });
  }
}
