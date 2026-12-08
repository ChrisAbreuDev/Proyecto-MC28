import React, { useMemo, useState } from 'react';
import { ChevronRight, Download, FileSpreadsheet, Filter, MapPin, RotateCcw, Users, UserCheck } from 'lucide-react';
import { Dirigente, Municipio, Simpatizante } from '../types/campaign';
import { COMUNIDADES_DATA, MUNICIPIOS } from '../data/initialData';
import { MonthlyGrowthChart, SimpatizantesDonutChart } from './Charts';
import { exportRosterPdf } from '../lib/pdfExport';

type TerritorialRecordFilter = 'todo' | 'dirigentes' | 'simpatizantes';

interface StatsViewProps {
  dirigentes: Dirigente[];
  simpatizantesByDirigente: Record<string, Simpatizante[]>;
}

export const StatsView: React.FC<StatsViewProps> = ({
  dirigentes,
  simpatizantesByDirigente,
}) => {
  const [selectedMunicipio, setSelectedMunicipio] = useState<Municipio | ''>('');
  const [selectedComunidad, setSelectedComunidad] = useState<string>('');
  const [filterType, setFilterType] = useState<TerritorialRecordFilter>('todo');

  const allSimpatizantes = useMemo(
    () => Object.values(simpatizantesByDirigente).flat(),
    [simpatizantesByDirigente]
  );

  const totalSimpatizantes = dirigentes.reduce((sum, d) => sum + d.simpatizantesCount, 0);

  const availableComunidades = selectedMunicipio ? COMUNIDADES_DATA[selectedMunicipio] : [];

  const handleMunicipioChange = (value: string) => {
    setSelectedMunicipio(value as Municipio | '');
    setSelectedComunidad('');
  };

  const handleResetFilters = () => {
    setSelectedMunicipio('');
    setSelectedComunidad('');
    setFilterType('todo');
  };

  const showDirigentes = filterType === 'todo' || filterType === 'dirigentes';
  const showSimpatizantes = filterType === 'todo' || filterType === 'simpatizantes';

  // Filtered datasets for Municipio -> Comunidad -> Tipo flow
  const filteredDirigentes = useMemo(() => {
    if (!showDirigentes) return [];
    return dirigentes.filter((d) => {
      if (selectedMunicipio && d.municipio !== selectedMunicipio) return false;
      if (selectedComunidad && d.comunidad !== selectedComunidad) return false;
      return true;
    });
  }, [dirigentes, selectedMunicipio, selectedComunidad, showDirigentes]);

  const filteredSimpatizantes = useMemo(() => {
    if (!showSimpatizantes) return [];
    return allSimpatizantes.filter((s) => {
      if (selectedMunicipio && s.municipio !== selectedMunicipio) return false;
      if (selectedComunidad && s.comunidad !== selectedComunidad) return false;
      return true;
    });
  }, [allSimpatizantes, selectedMunicipio, selectedComunidad, showSimpatizantes]);

  // Community breakdown when a Municipio is selected
  const comunidadBreakdown = useMemo(() => {
    if (!selectedMunicipio) return [];
    const comunidades = COMUNIDADES_DATA[selectedMunicipio];

    return comunidades
      .map((comunidad) => {
        const simpCount = showSimpatizantes
          ? allSimpatizantes.filter(
              (s) => s.municipio === selectedMunicipio && s.comunidad === comunidad
            ).length
          : 0;
        const dirCount = showDirigentes
          ? dirigentes.filter(
              (d) => d.municipio === selectedMunicipio && d.comunidad === comunidad
            ).length
          : 0;
        const total = simpCount + dirCount;
        return { comunidad, simpCount, dirCount, total };
      })
      .filter((item) => item.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [selectedMunicipio, allSimpatizantes, dirigentes, showDirigentes, showSimpatizantes]);

  const activeComunidadesCount = useMemo(() => {
    const unique = new Set<string>();
    filteredSimpatizantes.forEach((s) => unique.add(`${s.municipio}::${s.comunidad}`));
    filteredDirigentes.forEach((d) => unique.add(`${d.municipio}::${d.comunidad}`));
    return unique.size;
  }, [filteredSimpatizantes, filteredDirigentes]);

  const maxComunidadMetric = Math.max(
    1,
    ...comunidadBreakdown.map((c) =>
      filterType === 'dirigentes'
        ? c.dirCount
        : filterType === 'simpatizantes'
          ? c.simpCount
          : c.total
    )
  );

  const selectionSimpShare =
    totalSimpatizantes > 0
      ? ((filteredSimpatizantes.length / totalSimpatizantes) * 100).toFixed(1)
      : '0.0';

  const selectionDirShare =
    dirigentes.length > 0
      ? ((filteredDirigentes.length / dirigentes.length) * 100).toFixed(1)
      : '0.0';

  const hasActiveFilter = Boolean(selectedMunicipio || selectedComunidad || filterType !== 'todo');

  const exportRows = useMemo(() => [
    ...filteredDirigentes.map((d) => [
      d.cedula, d.nombre, d.telefono || '—', d.municipio, d.comunidad || '—',
      d.rol === 'admin' ? 'Administrador' : 'Dirigente', '—',
    ]),
    ...filteredSimpatizantes.map((s) => [
      s.cedula, s.nombre, s.telefono || '—', s.municipio, s.comunidad || '—',
      'Simpatizante', s.fecha || '—',
    ]),
  ], [filteredDirigentes, filteredSimpatizantes]);

  const exportHeaders = ['Cédula', 'Nombre completo', 'Teléfono', 'Municipio', 'Comunidad', 'Tipo de registro', 'Fecha de registro'];
  const filterDescription = [
    selectedMunicipio || 'Todos los municipios',
    selectedComunidad || 'Todas las comunidades',
    filterType === 'todo' ? 'Dirigentes y simpatizantes' : filterType === 'dirigentes' ? 'Solo dirigentes' : 'Solo simpatizantes',
  ].join(' · ');

  const handleExportPdf = () => {
    if (!exportRows.length) {
      window.alert('No hay registros para exportar con los filtros seleccionados.');
      return;
    }
    exportRosterPdf('Registros por filtro territorial', filterDescription, exportHeaders, exportRows);
  };

  const handleExportCsv = () => {
    if (!exportRows.length) {
      window.alert('No hay registros para exportar con los filtros seleccionados.');
      return;
    }
    const escapeCsv = (value: unknown) => {
      const text = String(value ?? '');
      return '"' + text.replace(/"/g, '""') + '"';
    };
    const csv = '\uFEFF' + [exportHeaders, ...exportRows]
      .map((row) => row.map(escapeCsv).join(';'))
      .join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = ['MC28', selectedMunicipio || 'todos-los-municipios', selectedComunidad || 'todas-las-comunidades', filterType]
      .join('-').toLowerCase().replace(/[^a-z0-9áéíóúñ-]+/gi, '-');
    link.href = url;
    link.download = filename + '.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Estadísticas Clave — Distribución Geográfica y Crecimiento
        </h2>
        <p className="text-sm text-slate-500">
          Análisis territorial consolidado y consulta detallada por municipio, comunidad y tipo de registro.
        </p>
      </div>

      {/* Filtro Flujo: Municipio -> Comunidad -> Tipo */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#0056B3]/10 text-[#0056B3] flex items-center justify-center shrink-0">
              <Filter className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Estadística por Filtro Territorial
              </h3>
              <p className="text-xs text-slate-500">
                Selecciona el flujo Municipio → Comunidad y elige ver dirigentes, simpatizantes o todo
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exportRows.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0056B3] hover:bg-[#00458f] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
              title="Exportar los registros filtrados a PDF"
            >
              <Download className="w-3.5 h-3.5" />
              PDF
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exportRows.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0056B3] bg-[#0056B3]/10 hover:bg-[#0056B3]/15 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
              title="Descargar los registros filtrados en formato CSV compatible con Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel / CSV
            </button>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Limpiar filtro</span>
              </button>
            )}
          </div>
        </div>

        {/* Flow Selectors */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr_auto_1fr] items-end gap-3">
          <div>
            <label
              htmlFor="stats-municipio-filter"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              1. Municipio / Distrito Municipal
            </label>
            <select
              id="stats-municipio-filter"
              value={selectedMunicipio}
              onChange={(e) => handleMunicipioChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
            >
              <option value="">Todos los municipios</option>
              {MUNICIPIOS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden lg:flex items-center justify-center pb-2.5 text-slate-400">
            <ChevronRight className="w-5 h-5" />
          </div>

          <div>
            <label
              htmlFor="stats-comunidad-filter"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              2. Comunidad / Sección
            </label>
            <select
              id="stats-comunidad-filter"
              value={selectedComunidad}
              onChange={(e) => setSelectedComunidad(e.target.value)}
              disabled={!selectedMunicipio}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
            >
              <option value="">
                {selectedMunicipio
                  ? 'Todas las comunidades del municipio'
                  : 'Selecciona un municipio primero...'}
              </option>
              {availableComunidades.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden lg:flex items-center justify-center pb-2.5 text-slate-400">
            <ChevronRight className="w-5 h-5" />
          </div>

          <div>
            <label
              htmlFor="stats-tipo-filter"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              3. Registros a Mostrar
            </label>
            <select
              id="stats-tipo-filter"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as TerritorialRecordFilter)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
            >
              <option value="todo">Todo (Dirigentes y Simpatizantes)</option>
              <option value="dirigentes">Solo Dirigentes</option>
              <option value="simpatizantes">Solo Simpatizantes</option>
            </select>
          </div>
        </div>

        {/* Filtered KPI Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          {showSimpatizantes && (
            <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-1">
                <span>Simpatizantes en Selección</span>
                <Users className="w-3.5 h-3.5 text-[#0056B3]" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  {filteredSimpatizantes.length.toLocaleString('es-DO')}
                </span>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  ({selectionSimpShare}% del total)
                </span>
              </div>
            </div>
          )}

          {showDirigentes && (
            <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-1">
                <span>Dirigentes en Selección</span>
                <UserCheck className="w-3.5 h-3.5 text-[#0056B3]" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                  {filteredDirigentes.length}
                </span>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  ({selectionDirShare}% del total)
                </span>
              </div>
            </div>
          )}

          <div
            className={`bg-slate-50 border border-slate-200/80 rounded-lg p-4 ${
              filterType !== 'todo' ? 'sm:col-span-2' : ''
            }`}
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-1">
              <span>
                {selectedComunidad ? 'Territorio Seleccionado' : 'Comunidades Activas'}
              </span>
              <MapPin className="w-3.5 h-3.5 text-[#0056B3]" />
            </div>
            {selectedComunidad ? (
              <div className="text-sm font-bold text-[#0056B3] truncate pt-1">
                {selectedMunicipio} · {selectedComunidad}
              </div>
            ) : (
              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {activeComunidadesCount}
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Drill-Down Results */}
        {!selectedMunicipio ? (
          <div className="pt-2">
            <p className="text-xs font-semibold text-slate-600 mb-3">
              Haz clic en un municipio para explorar sus comunidades:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {MUNICIPIOS.map((municipio) => {
                const simpCount = showSimpatizantes
                  ? allSimpatizantes.filter((s) => s.municipio === municipio).length
                  : 0;
                const dirCount = showDirigentes
                  ? dirigentes.filter((d) => d.municipio === municipio).length
                  : 0;
                const displayCount =
                  filterType === 'dirigentes'
                    ? dirCount
                    : filterType === 'simpatizantes'
                      ? simpCount
                      : simpCount + dirCount;
                const displayUnit =
                  filterType === 'dirigentes'
                    ? 'dirigentes'
                    : filterType === 'simpatizantes'
                      ? 'simpatizantes'
                      : `${dirCount} dir · ${simpCount} simp`;

                return (
                  <button
                    key={municipio}
                    type="button"
                    onClick={() => handleMunicipioChange(municipio)}
                    className="text-left p-3 rounded-lg border border-slate-200 hover:border-[#0056B3] hover:bg-[#0056B3]/[0.03] transition-colors cursor-pointer"
                  >
                    <span className="block text-xs font-semibold text-slate-900 truncate">
                      {municipio}
                    </span>
                    <span className="block text-lg font-bold font-mono text-[#0056B3] mt-1 tabular-nums">
                      {displayCount.toLocaleString('es-DO')}
                    </span>
                    <span className="block text-[11px] text-slate-500">{displayUnit}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : !selectedComunidad ? (
          <div className="pt-2">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-slate-900">
                Comunidades con registros en {selectedMunicipio}
              </h4>
              <span className="text-xs text-slate-500">
                {comunidadBreakdown.length} comunidades con actividad
              </span>
            </div>

            {comunidadBreakdown.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
                No hay{' '}
                {filterType === 'dirigentes'
                  ? 'dirigentes'
                  : filterType === 'simpatizantes'
                    ? 'simpatizantes'
                    : 'registros'}{' '}
                en este municipio todavía.
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto pr-1 space-y-2.5">
                {comunidadBreakdown.map((item) => {
                  const metricValue =
                    filterType === 'dirigentes'
                      ? item.dirCount
                      : filterType === 'simpatizantes'
                        ? item.simpCount
                        : item.total;
                  const pct = Math.round((metricValue / maxComunidadMetric) * 100);

                  return (
                    <button
                      key={item.comunidad}
                      type="button"
                      onClick={() => setSelectedComunidad(item.comunidad)}
                      className="w-full grid grid-cols-[140px_1fr_110px] sm:grid-cols-[220px_1fr_130px] items-center gap-3 text-left hover:bg-slate-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      <span className="text-xs font-medium text-slate-800 truncate">
                        {item.comunidad}
                      </span>
                      <div className="h-5 bg-slate-100 rounded overflow-hidden">
                        <div
                          className="h-full bg-[#0056B3] rounded transition-all duration-300"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-slate-700 text-right tabular-nums">
                        {filterType === 'dirigentes' && (
                          <>
                            <strong>{item.dirCount}</strong> dir
                          </>
                        )}
                        {filterType === 'simpatizantes' && (
                          <>
                            <strong>{item.simpCount}</strong> simp
                          </>
                        )}
                        {filterType === 'todo' && (
                          <>
                            <strong>{item.simpCount}</strong> simp · {item.dirCount} dir
                          </>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="pt-2 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">
                Detalle de {selectedComunidad} ({selectedMunicipio})
              </h4>
              <button
                type="button"
                onClick={() => setSelectedComunidad('')}
                className="text-xs font-semibold text-[#0056B3] hover:underline cursor-pointer"
              >
                Ver todas las comunidades de {selectedMunicipio}
              </button>
            </div>

            {filteredSimpatizantes.length === 0 && filteredDirigentes.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
                No hay{' '}
                {filterType === 'dirigentes'
                  ? 'dirigentes'
                  : filterType === 'simpatizantes'
                    ? 'simpatizantes'
                    : 'dirigentes ni simpatizantes'}{' '}
                registrados en esta comunidad todavía.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3.5">Cédula</th>
                      <th className="py-2.5 px-3.5">Nombre Completo</th>
                      <th className="py-2.5 px-3.5">Teléfono</th>
                      <th className="py-2.5 px-3.5">Tipo / Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                    {filteredDirigentes.map((d) => (
                      <tr key={d.id} className="bg-[#0056B3]/[0.03]">
                        <td className="py-2.5 px-3.5 font-mono text-slate-600 tabular-nums">
                          {d.cedula}
                        </td>
                        <td className="py-2.5 px-3.5 font-semibold text-slate-900">{d.nombre}</td>
                        <td className="py-2.5 px-3.5 font-mono text-slate-600 tabular-nums">
                          {d.telefono || '—'}
                        </td>
                        <td className="py-2.5 px-3.5 font-semibold text-[#0056B3]">
                          {d.rol === 'admin'
                            ? d.genero === 'F'
                              ? 'Administradora'
                              : 'Administrador'
                            : 'Dirigente'}
                        </td>
                      </tr>
                    ))}
                    {filteredSimpatizantes.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3.5 font-mono text-slate-600 tabular-nums">
                          {s.cedula}
                        </td>
                        <td className="py-2.5 px-3.5 font-medium text-slate-900">{s.nombre}</td>
                        <td className="py-2.5 px-3.5 font-mono text-slate-600 tabular-nums">
                          {s.telefono || '—'}
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-slate-500 tabular-nums">
                          Simpatizante · {s.fecha}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Gráficos Generales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-base font-bold text-slate-900 mb-1">
            Distribución de Simpatizantes por Territorio
          </h3>
          <p className="text-xs text-slate-500 mb-6">
            Proporción de simpatizantes activos por municipio y distrito municipal
          </p>
          <SimpatizantesDonutChart dirigentes={dirigentes} />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <h3 className="text-base font-bold text-slate-900 mb-1">
            Crecimiento de Inscripciones (Últimos 6 meses)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Volumen mensual de simpatizantes incorporados a la plataforma
          </p>
          <div className="flex-1">
            <MonthlyGrowthChart simpatizantesByDirigente={simpatizantesByDirigente} />
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-bold text-slate-900">Desglose por Municipio / D.M.</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[520px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Territorio</th>
                <th className="py-3 px-4 text-right">Dirigentes</th>
                <th className="py-3 px-4 text-right">Simpatizantes</th>
                <th className="py-3 px-4 text-right">Promedio / Dirigente</th>
                <th className="py-3 px-4 text-right">Participación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {MUNICIPIOS.map((municipio) => {
                const terrDirigentes = dirigentes.filter((d) => d.municipio === municipio);
                const simpSum = terrDirigentes.reduce((acc, d) => acc + d.simpatizantesCount, 0);
                const avg =
                  terrDirigentes.length > 0 ? Math.round(simpSum / terrDirigentes.length) : 0;
                const share =
                  totalSimpatizantes > 0 ? ((simpSum / totalSimpatizantes) * 100).toFixed(1) : '0.0';

                return (
                  <tr key={municipio} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{municipio}</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {terrDirigentes.length}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {simpSum.toLocaleString('es-DO')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                      {avg}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                      {share}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
