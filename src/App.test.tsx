import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App";

const jsonResponse = (body: unknown, ok = true, status = 200) => ({ ok, status, json: async () => body }) as unknown as Response;

const elevations = [737, 740, 738, 787, 822, 731, 690, 714, 675, 742, 836, 866, 789, 867, 988, 1621];

function mockApi(options: { failElevation?: boolean } = {}) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("geocoding-api")) {
      if (url.includes("name=Pico")) {
        return jsonResponse({ results: [{ id: 99, name: "Pico da Bandeira", latitude: -20.43, longitude: -41.79, elevation: 2892, country: "Brasil", admin1: "Minas Gerais", feature_code: "PK" }] });
      }
      if (url.includes("name=zzz")) return jsonResponse({ generationtime_ms: 0.1 });
      return jsonResponse({ results: [{ id: 77, name: "Ouro Preto", latitude: -20.38, longitude: -43.5, elevation: 1179, country: "Brasil", admin1: "Minas Gerais", feature_code: "PPL" }] });
    }
    if (options.failElevation) return jsonResponse({ error: true, reason: "Serviço indisponível" }, false, 503);
    if (url.includes("latitude=-22.90642")) return jsonResponse({ elevation: elevations.map((e) => Math.round(e / 2)) });
    return jsonResponse({ elevation: elevations });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("App laboratório de altitude", () => {
  it("mostra o perfil padrão São Paulo → Campos do Jordão com estatísticas", async () => {
    const fetchMock = mockApi();
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Perfil: São Paulo → Campos do Jordão" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /16 pontos/ })).toBeInTheDocument();
    const stats = screen.getByLabelText("Estatísticas do perfil");
    expect(within(stats).getByText("675 m")).toBeInTheDocument();
    expect(within(stats).getAllByText("1.621 m").length).toBeGreaterThan(0);
    const url = String((fetchMock.mock.calls[0] as unknown[])[0]);
    expect(url.split("latitude=")[1].split("&")[0].split("%2C")).toHaveLength(16);
  });

  it("calcula ganho e perda acumulados", async () => {
    mockApi();
    render(<App />);
    const stats = await screen.findByLabelText("Estatísticas do perfil");
    // ganhos somam 1.134 m e perdas somam 250 m
    expect(within(stats).getByText("↑ 1.134 m")).toBeInTheDocument();
    expect(within(stats).getByText("↓ 250 m")).toBeInTheDocument();
  });

  it("troca para uma rota pronta", async () => {
    const fetchMock = mockApi();
    render(<App />);
    await screen.findByLabelText("Estatísticas do perfil");
    await userEvent.click(screen.getByRole("button", { name: "Rio de Janeiro → Petrópolis" }));
    expect(await screen.findByRole("heading", { name: "Perfil: Rio de Janeiro → Petrópolis" })).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes("latitude=-22.90642"))).toBe(true);
  });

  it("inverte origem e destino", async () => {
    mockApi();
    render(<App />);
    await screen.findByLabelText("Estatísticas do perfil");
    await userEvent.click(screen.getByRole("button", { name: "Inverter origem e destino" }));
    expect(await screen.findByRole("heading", { name: "Perfil: Campos do Jordão → São Paulo" })).toBeInTheDocument();
  });

  it("busca um destino pelo nome", async () => {
    mockApi();
    render(<App />);
    await screen.findByLabelText("Estatísticas do perfil");
    await userEvent.type(screen.getByLabelText("Destino"), "Ouro");
    const results = await screen.findByRole("list", { name: "Resultados para Destino" });
    await userEvent.click(within(results).getByRole("button", { name: /Ouro Preto/ }));
    expect(await screen.findByRole("heading", { name: "Perfil: São Paulo → Ouro Preto" })).toBeInTheDocument();
  });

  it("busca picos e mostra o tipo do local", async () => {
    mockApi();
    render(<App />);
    await screen.findByLabelText("Estatísticas do perfil");
    await userEvent.type(screen.getByLabelText("Origem"), "Pico");
    const results = await screen.findByRole("list", { name: "Resultados para Origem" });
    expect(within(results).getByText(/Pico · 2.892 m/)).toBeInTheDocument();
  });

  it("informa quando a busca não encontra locais", async () => {
    mockApi();
    render(<App />);
    await screen.findByLabelText("Estatísticas do perfil");
    await userEvent.type(screen.getByLabelText("Origem"), "zzz");
    expect(await screen.findByText("Nenhum local encontrado.")).toBeInTheDocument();
  });

  it("mostra a tabela dos pontos", async () => {
    mockApi();
    render(<App />);
    await screen.findByLabelText("Estatísticas do perfil");
    await userEvent.click(screen.getByText("Ver tabela dos 16 pontos"));
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(17);
    expect(within(table).getByText("23,55° S")).toBeInTheDocument();
  });

  it("salva rotas favoritas no localStorage", async () => {
    mockApi();
    render(<App />);
    await screen.findByLabelText("Estatísticas do perfil");
    await userEvent.click(screen.getByRole("button", { name: "☆ Salvar rota" }));
    const saved = screen.getByRole("region", { name: "★ Salvos" });
    expect(within(saved).getByRole("button", { name: "São Paulo → Campos do Jordão" })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("elevation-lab:routes") ?? "[]")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Lima → Cusco" }));
    await screen.findByRole("heading", { name: "Perfil: Lima → Cusco" });
    await userEvent.click(within(saved).getByRole("button", { name: "São Paulo → Campos do Jordão" }));
    expect(await screen.findByRole("heading", { name: "Perfil: São Paulo → Campos do Jordão" })).toBeInTheDocument();
    await userEvent.click(within(saved).getByRole("button", { name: "Remover rota São Paulo → Campos do Jordão" }));
    expect(within(saved).getByText(/Nenhuma rota salva/)).toBeInTheDocument();
  });

  it("salva pontos favoritos e usa como destino", async () => {
    mockApi();
    render(<App />);
    await screen.findByLabelText("Estatísticas do perfil");
    const buttons = screen.getAllByRole("button", { name: "☆ Salvar ponto" });
    await userEvent.click(buttons[1]);
    const saved = screen.getByRole("region", { name: "★ Salvos" });
    expect(within(saved).getByRole("button", { name: "Usar Campos do Jordão como destino" })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("elevation-lab:places") ?? "[]")).toHaveLength(1);
    await userEvent.click(within(saved).getByRole("button", { name: "Remover ponto Campos do Jordão" }));
    expect(within(saved).getByText(/Nenhum ponto salvo/)).toBeInTheDocument();
  });

  it("mostra erro e permite tentar novamente", async () => {
    mockApi({ failElevation: true });
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Serviço indisponível");
    mockApi();
    await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByLabelText("Estatísticas do perfil")).toBeInTheDocument();
  });
});
