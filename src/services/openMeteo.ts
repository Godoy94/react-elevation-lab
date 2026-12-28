import type { Place } from "../types/elevation";

export const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
export const ELEVATION_URL = "https://api.open-meteo.com/v1/elevation";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type Dict = Record<string, unknown>;

export const isDict = (v: unknown): v is Dict => typeof v === "object" && v !== null && !Array.isArray(v);
export const str = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
export const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const numOrNull = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal });
  let payload: unknown;
  try {
    payload = (await response.json()) as unknown;
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const reason = isDict(payload) ? str(payload.reason) : "";
    throw new ApiError(reason ? `A Open-Meteo respondeu: ${reason}` : `A Open-Meteo respondeu com o status ${response.status}.`, response.status);
  }
  return payload;
}

export function mapPlace(payload: unknown): Place | null {
  if (!isDict(payload)) return null;
  const latitude = numOrNull(payload.latitude);
  const longitude = numOrNull(payload.longitude);
  const name = str(payload.name);
  if (latitude === null || longitude === null || !name) return null;
  return {
    id: numOrNull(payload.id) ?? Math.round((latitude + 90) * 100000 + (longitude + 180) * 100),
    name,
    latitude,
    longitude,
    elevation: numOrNull(payload.elevation),
    country: str(payload.country),
    admin1: str(payload.admin1),
    featureCode: str(payload.feature_code),
  };
}

export function buildGeocodingUrl(name: string, count = 8): string {
  const params = new URLSearchParams({ name: name.trim(), count: String(count), language: "pt", format: "json" });
  return `${GEOCODING_URL}?${params.toString()}`;
}

export async function searchPlaces(name: string, signal?: AbortSignal): Promise<Place[]> {
  if (name.trim().length < 2) return [];
  const payload = await getJson(buildGeocodingUrl(name), signal);
  if (!isDict(payload)) return [];
  return arr(payload.results)
    .map(mapPlace)
    .filter((p): p is Place => p !== null);
}

export function buildElevationUrl(points: { latitude: number; longitude: number }[]): string {
  const params = new URLSearchParams({
    latitude: points.map((p) => p.latitude.toFixed(5)).join(","),
    longitude: points.map((p) => p.longitude.toFixed(5)).join(","),
  });
  return `${ELEVATION_URL}?${params.toString()}`;
}

export async function fetchElevations(points: { latitude: number; longitude: number }[], signal?: AbortSignal): Promise<number[]> {
  if (points.length === 0) return [];
  const payload = await getJson(buildElevationUrl(points), signal);
  const elevations = isDict(payload) ? arr(payload.elevation).map(numOrNull) : [];
  if (elevations.length !== points.length || elevations.some((e) => e === null)) {
    throw new ApiError("A Open-Meteo não devolveu a altitude de todos os pontos.", 0);
  }
  return elevations as number[];
}
