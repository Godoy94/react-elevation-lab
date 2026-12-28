# Laboratório de altitude e perfil topográfico

Laboratório de altitude e perfil topográfico com a **Open-Meteo**: busca de cidades e picos no mundo, rotas prontas (São Paulo → Campos do Jordão, Rio de Janeiro → Petrópolis, Lima → Cusco, La Paz → Copacabana), perfil altimétrico em SVG com 16 pontos interpolados ao longo da rota, altitude mínima, máxima e ganho acumulado, além de rotas e pontos favoritos salvos no navegador. As APIs são públicas e não exigem chave.

![Preview](docs/screenshot.png)

## Funcionalidades

- **Busca de origem e destino** com a API de geocodificação da Open-Meteo (em português), mostrando tipo do local (cidade, pico, montanha…) e altitude cadastrada.
- **Rotas prontas** com coordenadas reais e botão para inverter origem e destino.
- **Perfil altimétrico em SVG** com 16 pontos interpolados em linha reta entre origem e destino, área preenchida, eixos de altitude e distância, destaque do ponto mais alto e do mais baixo e valores ao passar o mouse.
- **Estatísticas**: distância em linha reta, altitudes inicial, final, mínima e máxima, ganho e perda acumulados e maior inclinação entre pontos.
- **Tabela dos 16 pontos** com distância, coordenadas e altitude.
- **Rotas e pontos favoritos** salvos no `localStorage`.
- **Estados completos**: carregamento, erro com nova tentativa e busca sem resultados.

## API Pública Consumida

- **Geocodificação (sem chave)**: `https://geocoding-api.open-meteo.com/v1/search?name=...&count=8&language=pt`
- **Altitude (sem chave)**: `https://api.open-meteo.com/v1/elevation?latitude=...&longitude=...` (aceita listas de coordenadas separadas por vírgula)

> Observações: o perfil segue uma linha reta entre os dois pontos, não uma estrada. A altitude da API de elevação (modelo Copernicus DEM de 90 m) pode diferir um pouco da altitude cadastrada na geocodificação; por exemplo, São Paulo aparece com 745 m no perfil e 760 m no cadastro.

## Stack

- **React 19.3.1** + **TypeScript (strict)**
- **Vite 8.4.6**
- **ESLint** + **typescript-eslint**
- **Vitest 5.1.2** + **Testing Library** + **jsdom** (29 testes com `fetch` mockado)
- **GitHub Actions CI** em Node.js 22

## Estrutura de Pastas

```text
src/
├── components/      # PlaceSearch, ElevationChart, StatsGrid, SavedPanel e estados
├── hooks/           # useAsync e useLocalStorage
├── services/        # Cliente HTTP da Open-Meteo (geocodificação e altitude)
├── types/           # Tipagens de locais, pontos do perfil e rotas salvas
├── utils/           # Interpolação, distâncias, estatísticas, geometria SVG e presets
├── test/            # Setup do Vitest
├── App.tsx          # Interface principal
└── main.tsx         # Ponto de entrada
```

## Como Executar

```bash
npm install
npm run dev      # ambiente de desenvolvimento
npm run lint     # análise estática com ESLint
npm test         # testes unitários e de componente (Vitest)
npm run build    # build de produção
npm run preview  # serve o build de produção
```

## Licença

Projeto de portfólio. Dados da [Open-Meteo](https://open-meteo.com/), sob licença CC BY 4.0.
