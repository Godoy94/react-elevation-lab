import type { ProfileStats } from "../types/elevation";
import { formatKm, formatMeters } from "../utils/elevation";

export function StatsGrid({ stats }: { stats: ProfileStats }) {
  const items = [
    { label: "Distância em linha reta", value: formatKm(stats.distanceKm) },
    { label: "Altitude inicial", value: formatMeters(stats.start) },
    { label: "Altitude final", value: formatMeters(stats.end) },
    { label: "Altitude mínima", value: formatMeters(stats.min) },
    { label: "Altitude máxima", value: formatMeters(stats.max) },
    { label: "Ganho acumulado", value: `↑ ${formatMeters(stats.gain)}` },
    { label: "Perda acumulada", value: `↓ ${formatMeters(stats.loss)}` },
    { label: "Maior inclinação", value: `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(stats.maxGrade * 100)}%` },
  ];
  return (
    <dl className="stats-grid" aria-label="Estatísticas do perfil">
      {items.map((item) => (
        <div key={item.label} className="stat">
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
