/**
 * Coarse geolocation wrapper mirroring ApproxLocationProvider.kt.
 * Prompted once on opening After-Salah; falls back smoothly to IANA timezone coords.
 */
export function requestCoarseLocationOnce(prefs, onUpdate) {
  if (prefs.approxLocationPrompted) return;
  if (!('geolocation' in navigator)) {
    onUpdate({ approxLocationPrompted: true });
    return;
  }
  onUpdate({ approxLocationPrompted: true });
  try {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Math.round(pos.coords.latitude * 10) / 10;
        const lon = Math.round(pos.coords.longitude * 10) / 10;
        onUpdate({ approxLat: lat, approxLon: lon, approxLocationPrompted: true });
      },
      () => {
        // Denied or unavailable — timezone fallback handles prayer windows cleanly
      },
      { enableHighAccuracy: false, maximumAge: 86400000, timeout: 8000 }
    );
  } catch {
    // Ignore
  }
}
