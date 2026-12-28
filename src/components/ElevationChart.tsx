import { useState } from "react";
import type { RoutePoint } from "../types/elevation";
import { chartGeometry, formatKm, formatMeters } from "../utils/elevation";

interface Props {
  profile: RoutePoint[];
  fromName: string;
  toName: string;
}

export function ElevationChart({ profile, fromName, toName }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const geo = chartGeometry(profile);
  if (profile.length === 0) return null;
  const minIndex = profile.reduce((best, p, i) => (p.elevation < profile[best].elevation ? i : best), 0);
  const maxIndex = profile.reduce((best, p, i) => (p.elevation > profile[best].elevation ? i : best), 0);
  const active = hover !== null ? geo.points[hover] : null;

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${geo.width} ${geo.height}`} role="img" aria-label={`Perfil altimétrico de ${fromName} até ${toName} com ${profile.length} pontos`}>
        <defs>
          <linearGradient id="area-gradient" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        {geo.yTicks.map((tick) => (
          <g key={tick.value}>
            <line x1={geo.plot.left} x2={geo.plot.right} y1={tick.y} y2={tick.y} className="grid-line" />
            <text x={geo.plot.left - 8} y={tick.y + 4} textAnchor="end" className="axis-label">
              {formatMeters(tick.value)}
            </text>
          </g>
        ))}
        {geo.xTicks.map((tick) => (
          <text key={tick.value} x={tick.x} y={geo.plot.bottom + 20} textAnchor="middle" className="axis-label">
            {formatKm(tick.value)}
          </text>
        ))}
        <path d={geo.areaPath} fill="url(#area-gradient)" />
        <path d={geo.linePath} className="profile-line" />
        {geo.points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={i === minIndex || i === maxIndex || i === 0 || i === geo.points.length - 1 ? 5.5 : 3.5}
            className={`profile-point${i === maxIndex ? " is-max" : ""}${i === minIndex ? " is-min" : ""}`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <title>{`${formatKm(p.point.distanceKm)} · ${formatMeters(p.point.elevation)}`}</title>
          </circle>
        ))}
        <text x={geo.points[0].x} y={geo.points[0].y - 12} textAnchor="start" className="point-label">
          {fromName}
        </text>
        <text x={geo.points[geo.points.length - 1].x} y={geo.points[geo.points.length - 1].y - 12} textAnchor="end" className="point-label">
          {toName}
        </text>
        {active && (
          <g className="tooltip">
            <line x1={active.x} x2={active.x} y1={geo.plot.top} y2={geo.plot.bottom} className="hover-line" />
            <text x={Math.min(Math.max(active.x, geo.plot.left + 60), geo.plot.right - 60)} y={geo.plot.top + 12} textAnchor="middle" className="tooltip-text">
              {formatKm(active.point.distanceKm)} · {formatMeters(active.point.elevation)}
            </text>
          </g>
        )}
      </svg>
      <figcaption className="muted small">
        {profile.length} pontos interpolados em linha reta · altitude do modelo digital de terreno Copernicus (Open-Meteo) · passe o mouse nos pontos para ver os valores.
      </figcaption>
    </figure>
  );
}
