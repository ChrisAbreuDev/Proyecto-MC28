import React from 'react';
import { ArrowUpRight, Users, UserCheck, Target } from 'lucide-react';
import { AppConfig, Dirigente, UserRole } from '../types/campaign';
import { DirigentesByTerritoryChart } from './Charts';

interface DashboardViewProps {
  userRole: UserRole;
  loggedInDirigenteName: string | null;
  dirigentes: Dirigente[];
  config: AppConfig;
  onNavigateToStructure: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  userRole,
  loggedInDirigenteName,
  dirigentes,
  config,
  onNavigateToStructure,
}) => {
  const totalSimpatizantes = dirigentes.reduce((sum, d) => sum + d.simpatizantesCount, 0);
  const totalDirigentes = dirigentes.length;
  const metaProgress = Math.min(
    100,
    Math.round((totalSimpatizantes / Math.max(1, config.metaSimpatizantes)) * 100)
  );

  const top10 = [...dirigentes]
    .sort((a, b) => b.simpatizantesCount - a.simpatizantesCount)
    .slice(0, 10);

  const topScore = Math.max(1, top10[0]?.simpatizantesCount ?? 1);

  const loggedDirigenteRecord = loggedInDirigenteName
    ? dirigentes.find((d) => d.nombre === loggedInDirigenteName)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Resumen de la Estructura y Avance</h2>
          <p className="text-sm text-slate-500">
            Seguimiento consolidado de simpatizantes y dirigentes registrados por territorio.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateToStructure}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0056B3] bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>{userRole === 'admin' ? 'Ver Dirigentes' : 'Gestionar Simpatizantes'}</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">
              {userRole === 'dirigente' && loggedDirigenteRecord
                ? 'Mis Simpatizantes'
                : 'Simpatizantes Totales'}
            </span>
            <Users className="w-4 h-4 text-[#0056B3]" />
          </div>
          <div className="text-3xl font-bold font-mono text-slate-900 tabular-nums">
            {(userRole === 'dirigente' && loggedDirigenteRecord
              ? loggedDirigenteRecord.simpatizantesCount
              : totalSimpatizantes
            ).toLocaleString('es-DO')}
          </div>
          <p className="text-xs text-emerald-700 font-medium mt-2">
            {userRole === 'dirigente' && loggedDirigenteRecord
              ? `Territorio asignado: ${loggedDirigenteRecord.municipio}`
              : 'Estructura activa en 5 territorios'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Dirigentes Registrados</span>
            <UserCheck className="w-4 h-4 text-[#0056B3]" />
          </div>
          <div className="text-3xl font-bold font-mono text-slate-900 tabular-nums">
            {totalDirigentes}
          </div>
          <p className="text-xs text-slate-500 font-medium mt-2">
            En la estructura provincial
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-500">Meta de Estructura</span>
            <Target className="w-4 h-4 text-[#0056B3]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-slate-900 tabular-nums">
              {metaProgress}%
            </span>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              / {config.metaSimpatizantes.toLocaleString('es-DO')}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-3">
            <div
              className="h-full bg-[#0056B3] rounded-full transition-all duration-300"
              style={{ width: `${metaProgress}%` }}
            />
          </div>
        </div>
      </div>

      {userRole === 'admin' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-5">
            <h3 className="text-base font-bold text-slate-900">
              Distribución de Dirigentes por Territorio
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cantidad de dirigentes activos asignados a cada municipio o distrito municipal
            </p>
          </div>
          <DirigentesByTerritoryChart dirigentes={dirigentes} />
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Top 10 Ranking de Eficacia</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Dirigentes ordenados por cantidad total de simpatizantes inscritos
            </p>
          </div>
        </div>

        {top10.length === 0 ? (
          <div className="py-10 px-6 text-center text-sm text-slate-500">
            Aún no hay dirigentes registrados en la plataforma.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-14 text-center">#</th>
                  <th className="py-3 px-4">Dirigente</th>
                  <th className="py-3 px-4">Municipio / D.M.</th>
                  <th className="py-3 px-4 text-right w-28">Inscritos</th>
                  <th className="py-3 px-4 w-56">Progreso Relativo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {top10.map((dirigente, idx) => {
                  const progressPct = Math.round((dirigente.simpatizantesCount / topScore) * 100);
                  const isLoggedUser = loggedInDirigenteName === dirigente.nombre;

                  return (
                    <tr
                      key={dirigente.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isLoggedUser ? 'bg-[#0056B3]/[0.04]' : ''
                      }`}
                    >
                      <td className="py-3 px-4 text-center font-mono font-semibold text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {dirigente.nombre}
                        {isLoggedUser && (
                          <span className="ml-2 text-xs font-normal text-[#0056B3]">(Tú)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{dirigente.municipio}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {dirigente.simpatizantesCount}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#0056B3] rounded-full transition-all duration-300"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono text-slate-500 w-9 text-right tabular-nums">
                            {progressPct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
