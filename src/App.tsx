import { useMemo, useState } from "react";
import { ElevationChart } from "./components/ElevationChart";
import { PlaceSearch } from "./components/PlaceSearch";
import { SavedPanel } from "./components/SavedPanel";
import { StatsGrid } from "./components/StatsGrid";
import { ErrorState, LoadingState } from "./components/StatusViews";
import { useAsync } from "./hooks/useAsync";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { fetchElevations } from "./services/openMeteo";
import type { Place, SavedRoute } from "./types/elevation";
import {
  PRESETS,
  PROFILE_POINTS,
  buildProfile,
  formatCoord,
  formatMeters,
  interpolateRoute,
  isPlaceList,
  isRouteList,
  placeLabel,
  profileStats,
  routeId,
  toggleSavedRoute,
} from "./utils/elevation";

export function App() {
  const [from, setFrom] = useState<Place>(PRESETS[0].from);
  const [to, setTo] = useState<Place>(PRESETS[0].to);
  const [savedRoutes, setSavedRoutes] = useLocalStorage<SavedRoute[]>("elevation-lab:routes", [], isRouteList);
  const [savedPlaces, setSavedPlaces] = useLocalStorage<Place[]>("elevation-lab:places", [], isPlaceList);

  const profileState = useAsync(
    async (signal) => {
      const points = interpolateRoute(from, to, PROFILE_POINTS);
      const elevations = await fetchElevations(points, signal);
      return buildProfile(points, elevations);
    },
    `profile:${from.latitude},${from.longitude}->${to.latitude},${to.longitude}`,
    "Erro ao carregar as altitudes.",
  );
  const profile = useMemo(() => (profileState.state.status === "ready" ? profileState.state.data : []), [profileState.state]);
  const stats = useMemo(() => profileStats(profile), [profile]);

  const currentRouteId = routeId(from, to);
  const routeSaved = savedRoutes.some((r) => r.id === currentRouteId);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const togglePlace = (place: Place) =>
    setSavedPlaces((current) => (current.some((p) => p.id === place.id) ? current.filter((p) => p.id !== place.id) : [...current, place]));

  return (
    <div className="app">
      <header className="hero">
        <div>
          <p className="eyebrow">Portfólio · React + Open-Meteo</p>
          <h1>Laboratório de altitude e perfil topográfico</h1>
          <p className="lead">
            Busque cidades e picos no mundo, escolha uma rota e veja o perfil altimétrico com 16 pontos interpolados, altitudes mínima e máxima e ganho acumulado.
          </p>
        </div>
        <a className="hero-link" href="https://open-meteo.com/en/docs/elevation-api" target="_blank" rel="noreferrer">
          Dados: Open-Meteo ↗
        </a>
      </header>

      <section className="panel presets" aria-label="Rotas prontas">
        <span className="field-label">Rotas prontas:</span>
        {PRESETS.map((preset) => {
          const active = preset.from.id === from.id && preset.to.id === to.id;
          return (
            <button
              type="button"
              key={preset.label}
              className={`btn btn-small${active ? " btn-primary" : ""}`}
              aria-pressed={active}
              onClick={() => {
                setFrom(preset.from);
                setTo(preset.to);
              }}
            >
              {preset.label}
            </button>
          );
        })}
      </section>

      <div className="layout">
        <main className="main-col">
          <section className="panel route" aria-label="Origem e destino">
            <PlaceSearch label="Origem" value={from} onChange={setFrom} />
            <button type="button" className="btn swap" onClick={swap} aria-label="Inverter origem e destino">
              ⇄
            </button>
            <PlaceSearch label="Destino" value={to} onChange={setTo} />
          </section>

          <section className="panel profile" aria-labelledby="profile-title">
            <div className="panel-head section-head">
              <h2 id="profile-title">
                Perfil: {from.name} → {to.name}
              </h2>
              <div className="button-row">
                <button
                  type="button"
                  className={`btn btn-small${routeSaved ? " btn-primary" : ""}`}
                  aria-pressed={routeSaved}
                  onClick={() => setSavedRoutes((current) => toggleSavedRoute(current, from, to))}
                >
                  {routeSaved ? "★ Rota salva" : "☆ Salvar rota"}
                </button>
              </div>
            </div>
            {profileState.state.status === "loading" && <LoadingState label="Consultando altitudes na Open-Meteo…" />}
            {profileState.state.status === "error" && <ErrorState message={profileState.state.message} onRetry={profileState.retry} />}
            {profile.length > 0 && (
              <>
                <StatsGrid stats={stats} />
                <ElevationChart profile={profile} fromName={from.name} toName={to.name} />
                <details className="points-table">
                  <summary>Ver tabela dos {profile.length} pontos</summary>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">#</th>
                          <th scope="col">Distância</th>
                          <th scope="col">Latitude</th>
                          <th scope="col">Longitude</th>
                          <th scope="col">Altitude</th>
                        </tr>
                      </thead>
                      <tbody>
                        {profile.map((point, i) => (
                          <tr key={i}>
                            <td>{i + 1}</td>
                            <td>{new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(point.distanceKm)} km</td>
                            <td>{formatCoord(point.latitude, "N", "S")}</td>
                            <td>{formatCoord(point.longitude, "L", "O")}</td>
                            <td>{formatMeters(point.elevation)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </>
            )}
          </section>
        </main>

        <aside className="side">
          <section className="panel endpoints" aria-labelledby="endpoints-title">
            <h2 id="endpoints-title">Pontos da rota</h2>
            {[
              { label: "Origem", place: from },
              { label: "Destino", place: to },
            ].map(({ label, place }) => {
              const saved = savedPlaces.some((p) => p.id === place.id);
              return (
                <div key={label} className="endpoint">
                  <p className="muted small">{label}</p>
                  <p className="endpoint-name">{place.name}</p>
                  <p className="muted small">{placeLabel(place)}</p>
                  <p className="small">
                    {formatCoord(place.latitude, "N", "S")} · {formatCoord(place.longitude, "L", "O")}
                  </p>
                  <p className="endpoint-elevation">
                    Altitude no cadastro: <strong>{formatMeters(place.elevation)}</strong>
                  </p>
                  <button type="button" className={`btn btn-small${saved ? " btn-primary" : ""}`} aria-pressed={saved} onClick={() => togglePlace(place)}>
                    {saved ? "★ Ponto salvo" : "☆ Salvar ponto"}
                  </button>
                </div>
              );
            })}
          </section>
          <SavedPanel
            routes={savedRoutes}
            places={savedPlaces}
            onOpenRoute={(route) => {
              setFrom(route.from);
              setTo(route.to);
            }}
            onRemoveRoute={(route) => setSavedRoutes((current) => current.filter((r) => r.id !== route.id))}
            onUsePlace={(place) => setTo(place)}
            onRemovePlace={(place) => setSavedPlaces((current) => current.filter((p) => p.id !== place.id))}
          />
        </aside>
      </div>

      <footer className="footer muted small">
        Dados de geocodificação e altitude da <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0), com modelo digital de elevação Copernicus DEM.
      </footer>
    </div>
  );
}
