import { buildElevationUrl, buildGeocodingUrl, fetchElevations, mapPlace, searchPlaces } from "./openMeteo";

const jsonResponse = (body: unknown, ok = true, status = 200) => ({ ok, status, json: async () => body }) as unknown as Response;

describe("openMeteo service", () => {
  it("monta a URL de geocodificação em português", () => {
    const url = buildGeocodingUrl("Campos do Jordão");
    expect(url).toContain("name=Campos+do+Jord%C3%A3o");
    expect(url).toContain("count=8");
    expect(url).toContain("language=pt");
  });

  it("monta a URL de altitude com listas separadas por vírgula", () => {
    const url = buildElevationUrl([
      { latitude: -23.5475, longitude: -46.63611 },
      { latitude: -22.73944, longitude: -45.59139 },
    ]);
    expect(url).toContain("latitude=-23.54750%2C-22.73944");
    expect(url).toContain("longitude=-46.63611%2C-45.59139");
  });

  it("mapeia locais e ignora entradas inválidas", () => {
    expect(mapPlace({ id: 1, name: "Cusco", latitude: -13.53, longitude: -71.97, elevation: 3312, country: "Peru", admin1: "Cusco", feature_code: "PPLA" })).toMatchObject({
      name: "Cusco",
      elevation: 3312,
      featureCode: "PPLA",
    });
    expect(mapPlace({ name: "Sem coordenadas" })).toBeNull();
    expect(mapPlace(null)).toBeNull();
  });

  it("busca locais", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ results: [{ id: 5, name: "Petrópolis", latitude: -22.5, longitude: -43.17 }] })));
    const places = await searchPlaces("Petrópolis");
    expect(places).toHaveLength(1);
    expect(places[0].elevation).toBeNull();
  });

  it("não consulta a API com menos de 2 caracteres", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await searchPlaces("a")).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("retorna lista vazia quando não há resultados", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ generationtime_ms: 0.1 })));
    expect(await searchPlaces("xyzxyz")).toEqual([]);
  });

  it("busca altitudes", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ elevation: [737, 1621] })));
    expect(await fetchElevations([{ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 1 }])).toEqual([737, 1621]);
  });

  it("falha quando faltam altitudes", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ elevation: [737] })));
    await expect(fetchElevations([{ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 1 }])).rejects.toThrow("todos os pontos");
  });

  it("mostra o motivo informado pela API", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ error: true, reason: "Latitude inválida" }, false, 400)));
    await expect(fetchElevations([{ latitude: 0, longitude: 0 }])).rejects.toThrow("Latitude inválida");
  });
});
