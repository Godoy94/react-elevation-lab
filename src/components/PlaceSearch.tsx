import { useEffect, useId, useState } from "react";
import { searchPlaces } from "../services/openMeteo";
import type { Place } from "../types/elevation";
import { featureLabel, formatMeters, placeLabel } from "../utils/elevation";

interface Props {
  label: string;
  value: Place | null;
  onChange: (place: Place) => void;
}

export function PlaceSearch({ label, value, onChange }: Props) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setStatus("loading");
      searchPlaces(term, controller.signal)
        .then((places) => {
          if (controller.signal.aborted) return;
          setResults(places);
          setStatus("idle");
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setStatus("error");
        });
    }, 350);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="place-search">
      <label htmlFor={id}>{label}</label>
      {value && (
        <p className="place-current">
          <strong>{value.name}</strong>
          <span className="muted small">
            {placeLabel(value)} · {formatMeters(value.elevation)}
          </span>
        </p>
      )}
      <input
        id={id}
        type="search"
        placeholder={`Buscar ${label.toLowerCase()} (cidade ou pico)…`}
        value={query}
        onChange={(event) => {
          const next = event.target.value;
          setQuery(next);
          if (next.trim().length < 2) {
            setResults([]);
            setStatus("idle");
          }
        }}
        autoComplete="off"
      />
      {status === "loading" && <p className="muted small">Buscando locais…</p>}
      {status === "error" && <p className="small error-text">Não foi possível buscar locais agora.</p>}
      {status === "idle" && query.trim().length >= 2 && results.length === 0 && <p className="muted small">Nenhum local encontrado.</p>}
      {results.length > 0 && (
        <ul className="place-results" aria-label={`Resultados para ${label}`}>
          {results.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(place);
                  setQuery("");
                  setResults([]);
                }}
              >
                <span>{placeLabel(place)}</span>
                <span className="muted small">
                  {featureLabel(place.featureCode)} · {formatMeters(place.elevation)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
