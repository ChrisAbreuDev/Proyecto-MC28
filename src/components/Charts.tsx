import React, { useState } from 'react';
import { Dirigente, Municipio, Simpatizante } from '../types/campaign';
import { MUNICIPIOS } from '../data/initialData';

const TERRITORY_COLORS: Record<Municipio, string> = {
  Salcedo: '#0056B3',
  Tenares: '#0EA5E9',
  'Villa Tapia': '#64748B',
  'D.M. Blanco Arriba': '#16A34A',
  'D.M. Jamao Afuera': '#D97706',
};

interface DirigentesByTerritoryChartProps {
  dirigentes: Dirigente[];
}

export const DirigentesByTerritoryChart: React.FC<DirigentesByTerritoryChartProps> = ({ dirigentes }) => {
  const counts = MUNICIPIOS.map((municipio) => ({
    municipio,
    count: dirigentes.filter((d) => d.municipio === municipio).length,
    color: TERRITORY_COLORS[municipio],
  })).sort((a, b) => b.count - a.count);

  const maxCount = Math.max(1, ...counts.map((c) => c.count));

  return (
    <div className="space-y-3.5">
      {counts.map((item) => {
        const pct = Math.round((item.count / maxCount) * 100);
        return (
          <div key={item.municipio} className="grid grid-cols-[140px_1fr_44px] sm:grid-cols-[170px_1fr_52px] items-center gap-3">
            <span className="text-sm font-medium text-slate-700 truncate" title={item.municipio}>
              {item.municipio}
            </span>
            <div className="h-7 bg-slate-100 rounded-md overflow-hidden relative">
              <div
                className="h-full rounded-md transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: item.color }}
              />
            </div>
            <span className="text-sm font-mono font-semibold text-slate-900 text-right tabular-nums">
              {item.count}
            </span>
          </div>
        );
      })}
    </div>
  );
};

interface SimpatizantesDonutChartProps {
  dirigentes: Dirigente[];
}

export const SimpatizantesDonutChart: React.FC<SimpatizantesDonutChartProps> = ({ dirigentes }) => {
  const [hovered, setHovered] = useState<Municipio | null>(null);

  const items = MUNICIPIOS.map((municipio) => {
    const count = dirigentes
      .filter((d) => d.municipio === municipio)
      .reduce((sum, d) => sum + d.simpatizantesCount, 0);
    return {
      municipio,
      count,
      color: TERRITORY_COLORS[municipio],
    };
  });

  const total = items.reduce((sum, item) => sum + item.count, 0);
  const radius = 72;
  const strokeWidth = 26;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-48 h-48 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            items.map((item) => {
              const fraction = item.count / total;
              const dashLength = fraction * circumference;
              const dashOffset = -cumulativeOffset;
              cumulativeOffset += dashLength;
              const isHovered = hovered === item.municipio;

              return (
                <circle
                  key={item.municipio}
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHovered(item.municipio)}
                  onMouseLeave={() => setHovered(null)}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-xs text-slate-500 font-medium truncate max-w-[110px]">
            {hovered ?? 'Total'}
          </span>
          <span className="text-xl font-bold font-mono text-slate-900 tabular-nums">
            {(hovered
              ? items.find((i) => i.municipio === hovered)?.count ?? 0
              : total
            ).toLocaleString('es-DO')}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {items.map((item) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          return (
            <div
              key={item.municipio}
              onMouseEnter={() => setHovered(item.municipio)}
              onMouseLeave={() => setHovered(null)}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors cursor-default ${
                hovered === item.municipio ? 'bg-slate-100' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-sm text-slate-700 font-medium truncate">{item.municipio}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                <span className="font-semibold text-slate-900">
                  {item.count.toLocaleString('es-DO')}
                </span>
                <span className="text-slate-500 w-9 text-right">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface MonthlyGrowthChartProps {
  simpatizantesByDirigente: Record<string, Simpatizante[]>;
}

const MONTH_NAMES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export const MonthlyGrowthChart: React.FC<MonthlyGrowthChartProps> = ({
  simpatizantesByDirigente,
}) => {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const allSimpatizantes = Object.values(simpatizantesByDirigente).flat();

  const now = new Date();
  const last6Months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return {
      key: yearMonth,
      label: MONTH_NAMES[d.getMonth()],
    };
  });

  const monthlyCounts = last6Months.map((m) => {
    const matching = allSimpatizantes.filter((s) => s.fecha?.startsWith(m.key)).length;
    return {
      ...m,
      count: matching,
    };
  });

  const maxVal = Math.max(1, ...monthlyCounts.map((m) => m.count));

  return (
    <div className="flex flex-col h-full justify-between">
      <div className="grid grid-cols-6 gap-3 items-end h-52 pt-6 pb-2 border-b border-slate-200">
        {monthlyCounts.map((item) => {
          const heightPct = item.count === 0 ? 0 : Math.max(8, Math.round((item.count / maxVal) * 100));
          const isHovered = hoveredMonth === item.key;

          return (
            <div
              key={item.key}
              className="flex flex-col items-center justify-end h-full group"
              onMouseEnter={() => setHoveredMonth(item.key)}
              onMouseLeave={() => setHoveredMonth(null)}
            >
              <span
                className={`text-xs font-mono font-semibold mb-1.5 tabular-nums transition-colors ${
                  isHovered ? 'text-[#0056B3]' : 'text-slate-600'
                }`}
              >
                {item.count}
              </span>
              <div
                className={`w-full max-w-[44px] rounded-t-md transition-all duration-200 ${
                  item.count === 0 ? 'min-h-[3px] bg-slate-200' : ''
                }`}
                style={
                  item.count > 0
                    ? {
                        height: `${heightPct}%`,
                        backgroundColor: isHovered ? '#003D80' : '#0056B3',
                      }
                    : undefined
                }
              />
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-6 gap-3 pt-2.5">
        {monthlyCounts.map((item) => (
          <div key={item.key} className="text-center text-xs font-medium text-slate-600">
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
};
