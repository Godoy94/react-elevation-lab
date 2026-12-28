import type { Place } from "../types/elevation";
import {
  PRESETS,
  buildProfile,
  chartGeometry,
  featureLabel,
  formatCoord,
  formatKm,
  formatMeters,
  haversineKm,
  interpolateRoute,
  isPlaceList,
  isRouteList,
  placeLabel,
  profileStats,
  routeId,
  toggleSavedRoute,
} from "./elevation";

const sp = PRESETS[0].from;
const cj = PRESETS[0].to;

describe("utils de altitude", () => {
  it("calcula distância haversine", () => {
    expect(haversineKm(sp, sp)).toBe(0);
    expect(haversineKm(sp, cj)).toBeGreaterThan(130);
    expect(haversineKm(sp, cj)).toBeLessThan(150);
  });

  it("interpola 16 pontos incluindo origem e destino", () => {
    const points = interpolateRoute(sp, cj);
    expect(points).toHaveLength(16);
    expect(points[0]).toEqual({ latitude: sp.latitude, longitude: sp.longitude });
    expect(points[15].latitude).toBeCloseTo(cj.latitude, 6);
    expect(points[15].longitude).toBeCloseTo(cj.longitude, 6);
  });

  it("monta o perfil com distância acumulada", () => {
    const points = interpolateRoute(sp, cj, 3);
    const profile = buildProfile(points, [737, 800, 1621]);
    expect(profile[0].distanceKm).toBe(0);
    expect(profile[1].distanceKm).toBeGreaterThan(0);
    expect(profile[2].distanceKm).toBeCloseTo(haversineKm(sp, cj), 0);
    expect(profile[2].elevation).toBe(1621);
  });

  it("calcula estatísticas do perfil", () => {
    const points = interpolateRoute(sp, cj, 5);
    const stats = profileStats(buildProfile(points, [700, 650, 900, 850, 1600]));
    expect(stats).toMatchObject({ min: 650, max: 1600, start: 700, end: 1600, gain: 1000, loss: 100 });
    expect(stats.maxGrade).toBeGreaterThan(0);
    expect(profileStats([]).distanceKm).toBe(0);
  });

  it("gera geometria do gráfico SVG", () => {
    const profile = buildProfile(interpolateRoute(sp, cj), Array.from({ length: 16 }, (_, i) => 700 + i * 50));
    const geo = chartGeometry(profile);
    expect(geo.points).toHaveLength(16);
    expect(geo.linePath.startsWith("M")).toBe(true);
    expect(geo.areaPath.endsWith("Z")).toBe(true);
    expect(geo.yTicks).toHaveLength(5);
    expect(geo.xTicks).toHaveLength(5);
    expect(chartGeometry([]).linePath).toBe("");
  });

  it("formata valores em pt-BR", () => {
    expect(formatMeters(1621)).toBe("1.621 m");
    expect(formatMeters(null)).toBe("—");
    expect(formatKm(141.26)).toBe("141,3 km");
    expect(formatCoord(-23.5475, "N", "S")).toBe("23,55° S");
    expect(formatCoord(10, "L", "O")).toBe("10,00° L");
  });

  it("monta rótulos de locais e tipos", () => {
    expect(placeLabel(cj)).toBe("Campos do Jordão, São Paulo, Brasil");
    expect(featureLabel("PK")).toBe("Pico");
    expect(featureLabel("PPL")).toBe("Cidade");
    expect(featureLabel("PPLL")).toBe("Localidade");
    expect(featureLabel("XYZ")).toBe("Local");
  });

  it("alterna rotas salvas", () => {
    const routes = toggleSavedRoute([], sp, cj);
    expect(routes[0].id).toBe(routeId(sp, cj));
    expect(toggleSavedRoute(routes, sp, cj)).toEqual([]);
  });

  it("valida dados salvos", () => {
    const place: Place = sp;
    expect(isPlaceList([place])).toBe(true);
    expect(isPlaceList([{ name: "x" }])).toBe(false);
    expect(isRouteList([{ id: "a", from: sp, to: cj }])).toBe(true);
    expect(isRouteList([{ id: "a" }])).toBe(false);
  });
});
