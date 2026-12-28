import type { Place, ProfileStats, RoutePoint, SavedRoute } from "../types/elevation";

export const PROFILE_POINTS = 16;
const EARTH_RADIUS_KM = 6371;

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function haversineKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Interpola pontos igualmente espaçados em linha reta entre origem e destino. */
export function interpolateRoute(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
  count = PROFILE_POINTS,
): { latitude: number; longitude: number }[] {
  const steps = Math.max(2, count);
  return Array.from({ length: steps }, (_, i) => {
    const t = i / (steps - 1);
    return {
      latitude: from.latitude + (to.latitude - from.latitude) * t,
      longitude: from.longitude + (to.longitude - from.longitude) * t,
    };
  });
}

export function buildProfile(points: { latitude: number; longitude: number }[], elevations: number[]): RoutePoint[] {
  let distance = 0;
  return points.map((point, i) => {
    if (i > 0) distance += haversineKm(points[i - 1], point);
    return { ...point, elevation: elevations[i] ?? 0, distanceKm: distance };
  });
}

export function profileStats(profile: RoutePoint[]): ProfileStats {
  if (profile.length === 0) return { min: 0, max: 0, start: 0, end: 0, gain: 0, loss: 0, distanceKm: 0, maxGrade: 0 };
  let gain = 0;
  let loss = 0;
  let maxGrade = 0;
  for (let i = 1; i < profile.length; i += 1) {
    const diff = profile[i].elevation - profile[i - 1].elevation;
    if (diff > 0) gain += diff;
    else loss -= diff;
    const segmentKm = profile[i].distanceKm - profile[i - 1].distanceKm;
    if (segmentKm > 0) maxGrade = Math.max(maxGrade, Math.abs(diff) / (segmentKm * 1000));
  }
  const elevations = profile.map((p) => p.elevation);
  return {
    min: Math.min(...elevations),
    max: Math.max(...elevations),
    start: profile[0].elevation,
    end: profile[profile.length - 1].elevation,
    gain,
    loss,
    distanceKm: profile[profile.length - 1].distanceKm,
    maxGrade,
  };
}

export const formatMeters = (value: number | null) =>
  value === null ? "—" : `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(value)} m`;

export const formatKm = (value: number) => `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(value)} km`;

export const formatCoord = (value: number, positive: string, negative: string) =>
  `${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(value))}° ${value >= 0 ? positive : negative}`;

export function placeLabel(place: Place): string {
  return [place.name, place.admin1 && place.admin1 !== place.name ? place.admin1 : "", place.country].filter(Boolean).join(", ");
}

const FEATURE_PT: Record<string, string> = {
  PPLC: "Capital",
  PPLA: "Capital regional",
  PPLA2: "Sede municipal",
  PPL: "Cidade",
  PPLX: "Bairro",
  PK: "Pico",
  PKA: "Pico",
  PKS: "Cordilheira",
  MT: "Montanha",
  MTS: "Montanhas",
  HLL: "Morro",
  VLC: "Vulcão",
  ISL: "Ilha",
  AIRP: "Aeroporto",
};

export const featureLabel = (code: string) => FEATURE_PT[code] ?? (code.startsWith("PPL") ? "Localidade" : "Local");

export interface ChartGeometry {
  width: number;
  height: number;
  linePath: string;
  areaPath: string;
  points: { x: number; y: number; point: RoutePoint }[];
  yTicks: { y: number; value: number }[];
  xTicks: { x: number; value: number }[];
  plot: { left: number; right: number; top: number; bottom: number };
}

export function chartGeometry(profile: RoutePoint[], width = 760, height = 270): ChartGeometry {
  const plot = { left: 58, right: width - 18, top: 18, bottom: height - 40 };
  if (profile.length === 0) return { width, height, linePath: "", areaPath: "", points: [], yTicks: [], xTicks: [], plot };
  const elevations = profile.map((p) => p.elevation);
  const rawMin = Math.min(...elevations);
  const rawMax = Math.max(...elevations);
  const padding = Math.max(20, (rawMax - rawMin) * 0.15);
  const minY = Math.floor((rawMin - padding) / 50) * 50;
  const maxY = Math.ceil((rawMax + padding) / 50) * 50;
  const totalKm = profile[profile.length - 1].distanceKm || 1;
  const x = (km: number) => plot.left + (km / totalKm) * (plot.right - plot.left);
  const y = (elevation: number) => plot.bottom - ((elevation - minY) / (maxY - minY || 1)) * (plot.bottom - plot.top);
  const points = profile.map((point) => ({ x: x(point.distanceKm), y: y(point.elevation), point }));
  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(1)},${plot.bottom} L${points[0].x.toFixed(1)},${plot.bottom} Z`;
  const tickCount = 4;
  const yTicks = Array.from({ length: tickCount + 1 }, (_, i) => {
    const value = minY + ((maxY - minY) * i) / tickCount;
    return { y: y(value), value };
  });
  const xTicks = Array.from({ length: 5 }, (_, i) => {
    const value = (totalKm * i) / 4;
    return { x: x(value), value };
  });
  return { width, height, linePath, areaPath, points, yTicks, xTicks, plot };
}

export const routeId = (from: Place, to: Place) => `${from.id}-${to.id}`;

export function toggleSavedRoute(routes: SavedRoute[], from: Place, to: Place): SavedRoute[] {
  const id = routeId(from, to);
  if (routes.some((r) => r.id === id)) return routes.filter((r) => r.id !== id);
  return [...routes, { id, from, to }];
}

const isPlace = (v: unknown): v is Place =>
  typeof v === "object" && v !== null && typeof (v as Place).name === "string" && typeof (v as Place).latitude === "number" && typeof (v as Place).longitude === "number";

export const isPlaceList = (v: unknown): v is Place[] => Array.isArray(v) && v.every(isPlace);

export const isRouteList = (v: unknown): v is SavedRoute[] =>
  Array.isArray(v) && v.every((r) => typeof r === "object" && r !== null && isPlace((r as SavedRoute).from) && isPlace((r as SavedRoute).to));

export interface Preset {
  label: string;
  from: Place;
  to: Place;
}

const presetPlace = (id: number, name: string, latitude: number, longitude: number, elevation: number, admin1: string, country: string): Place => ({
  id,
  name,
  latitude,
  longitude,
  elevation,
  admin1,
  country,
  featureCode: "PPL",
});

export const PRESETS: Preset[] = [
  {
    label: "São Paulo → Campos do Jordão",
    from: presetPlace(3448439, "São Paulo", -23.5475, -46.63611, 760, "São Paulo", "Brasil"),
    to: presetPlace(3467684, "Campos do Jordão", -22.73944, -45.59139, 1603, "São Paulo", "Brasil"),
  },
  {
    label: "Rio de Janeiro → Petrópolis",
    from: presetPlace(3451190, "Rio de Janeiro", -22.90642, -43.18223, 5, "Rio de Janeiro", "Brasil"),
    to: presetPlace(3454031, "Petrópolis", -22.505, -43.17861, 819, "Rio de Janeiro", "Brasil"),
  },
  {
    label: "Lima → Cusco",
    from: presetPlace(3936456, "Lima", -12.04318, -77.02824, 154, "Provincia de Lima", "Peru"),
    to: presetPlace(3941584, "Cusco", -13.53188, -71.96701, 3312, "Departamento de Cusco", "Peru"),
  },
  {
    label: "La Paz → Lago Titicaca (Copacabana)",
    from: presetPlace(3911925, "La Paz", -16.5, -68.15, 3640, "Departamento de La Paz", "Bolívia"),
    to: presetPlace(3919998, "Copacabana", -16.16667, -69.08333, 3841, "Departamento de La Paz", "Bolívia"),
  },
];
