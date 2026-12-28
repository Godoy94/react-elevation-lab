import type { Place, SavedRoute } from "../types/elevation";
import { formatMeters, placeLabel } from "../utils/elevation";

interface Props {
  routes: SavedRoute[];
  places: Place[];
  onOpenRoute: (route: SavedRoute) => void;
  onRemoveRoute: (route: SavedRoute) => void;
  onUsePlace: (place: Place) => void;
  onRemovePlace: (place: Place) => void;
}

export function SavedPanel({ routes, places, onOpenRoute, onRemoveRoute, onUsePlace, onRemovePlace }: Props) {
  return (
    <section className="panel saved" aria-labelledby="saved-title">
      <div className="panel-head">
        <h2 id="saved-title">★ Salvos</h2>
        <span className="pill">{routes.length + places.length}</span>
      </div>
      <h3>Rotas favoritas</h3>
      {routes.length === 0 ? (
        <p className="muted small">Nenhuma rota salva. Use “Salvar rota” para guardar um perfil.</p>
      ) : (
        <ul className="saved-list">
          {routes.map((route) => (
            <li key={route.id}>
              <button type="button" className="saved-button" onClick={() => onOpenRoute(route)}>
                {route.from.name} → {route.to.name}
              </button>
              <button type="button" className="btn btn-small btn-ghost" onClick={() => onRemoveRoute(route)} aria-label={`Remover rota ${route.from.name} → ${route.to.name}`}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <h3>Pontos favoritos</h3>
      {places.length === 0 ? (
        <p className="muted small">Nenhum ponto salvo. Use “Salvar ponto” na origem ou no destino.</p>
      ) : (
        <ul className="saved-list">
          {places.map((place) => (
            <li key={place.id}>
              <button type="button" className="saved-button" onClick={() => onUsePlace(place)} aria-label={`Usar ${place.name} como destino`}>
                {placeLabel(place)}
                <span className="muted small"> · {formatMeters(place.elevation)}</span>
              </button>
              <button type="button" className="btn btn-small btn-ghost" onClick={() => onRemovePlace(place)} aria-label={`Remover ponto ${place.name}`}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
