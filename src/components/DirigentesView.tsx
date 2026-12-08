import React, { useRef, useState } from 'react';
import { Download, Eye, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { Dirigente, Municipio, Simpatizante, UserRole } from '../types/campaign';
import { exportRosterPdf } from '../lib/pdfExport';
import { MUNICIPIOS } from '../data/initialData';

interface DirigentesViewProps {
  userRole: UserRole;
  dirigentes: Dirigente[];
  mySimpatizantes: Simpatizante[];
  allSimpatizantes: (Simpatizante & { dirigenteNombre: string })[];
  onCreateNew: () => void;
  onViewDirigente: (dirigente: Dirigente) => void;
  onEditDirigente: (dirigente: Dirigente) => void;
  onDeleteDirigente: (dirigente: Dirigente) => void;
  onEditSimpatizante: (simpatizante: Simpatizante) => void;
  onDeleteSimpatizante: (simpatizante: Simpatizante) => void;
  onMobileLongPressDirigente: (dirigente: Dirigente) => void;
  onMobileLongPressSimpatizante: (simpatizante: Simpatizante) => void;
}

export const DirigentesView: React.FC<DirigentesViewProps> = ({
  userRole,
  dirigentes,
  mySimpatizantes,
  allSimpatizantes,
  onCreateNew,
  onViewDirigente,
  onEditDirigente,
  onDeleteDirigente,
  onEditSimpatizante,
  onDeleteSimpatizante,
  onMobileLongPressDirigente,
  onMobileLongPressSimpatizante,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [municipioFilter, setMunicipioFilter] = useState<Municipio | 'TODOS'>('TODOS');

  const longPressTimerRef = useRef<number | null>(null);
  const startCoordsRef = useRef<{ x: number; y: number } | null>(null);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    startCoordsRef.current = null;
  };

  const startLongPress = (e: React.PointerEvent<HTMLTableRowElement>, callback: () => void) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;

    const isMobileOrTouch = e.pointerType === 'touch' || window.innerWidth < 768;
    if (!isMobileOrTouch) return;

    clearLongPress();
    startCoordsRef.current = { x: e.clientX, y: e.clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      callback();
    }, 450);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLTableRowElement>) => {
    if (!startCoordsRef.current) return;
    const dx = Math.abs(e.clientX - startCoordsRef.current.x);
    const dy = Math.abs(e.clientY - startCoordsRef.current.y);
    if (dx > 8 || dy > 8) {
      clearLongPress();
    }
  };

  const query = searchQuery.trim().toLowerCase();

  if (userRole === 'admin') {
    const filteredDirigentes = dirigentes.filter((d) => {
      const matchesQuery =
        !query ||
        d.nombre.toLowerCase().includes(query) ||
        d.cedula.toLowerCase().includes(query) ||
        d.municipio.toLowerCase().includes(query) ||
        d.comunidad.toLowerCase().includes(query);
      const matchesMunicipio = municipioFilter === 'TODOS' || d.municipio === municipioFilter;
      return matchesQuery && matchesMunicipio;
    });
    const filteredAllSimpatizantes = allSimpatizantes.filter((s) => {
      const matchesQuery = !query ||
        s.nombre.toLowerCase().includes(query) ||
        s.cedula.toLowerCase().includes(query) ||
        s.municipio.toLowerCase().includes(query) ||
        s.comunidad.toLowerCase().includes(query) ||
        s.dirigenteNombre.toLowerCase().includes(query);
      const matchesMunicipio = municipioFilter === 'TODOS' || s.municipio === municipioFilter;
      return matchesQuery && matchesMunicipio;
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Gestión de Estructura</h2>
            <p className="text-sm text-slate-500">
              Administra los usuarios de la plataforma, sus permisos y sus simpatizantes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => exportRosterPdf('Padrón de dirigentes', 'Listado según los filtros aplicados', ['Nombre completo', 'Rol', 'Cédula', 'Teléfono', 'Municipio', 'Comunidad', 'Simpatizantes'], filteredDirigentes.map((d) => [d.nombre, d.rol === 'admin' ? 'Administrador' : 'Dirigente', d.cedula, d.telefono, d.municipio, d.comunidad, String(d.simpatizantesCount)]))} className="inline-flex items-center gap-2 px-3 py-2.5 border border-[#0056B3] text-[#0056B3] hover:bg-blue-50 text-sm font-semibold rounded-lg cursor-pointer">
              <Download className="w-4 h-4" /> PDF dirigentes ({filteredDirigentes.length})
            </button>
            <button type="button" onClick={() => exportRosterPdf('Padrón de simpatizantes', 'Listado según los filtros aplicados', ['Nombre completo', 'Cédula', 'Teléfono', 'Municipio', 'Comunidad', 'Dirigente responsable'], filteredAllSimpatizantes.map((s) => [s.nombre, s.cedula, s.telefono, s.municipio, s.comunidad, s.dirigenteNombre]))} className="inline-flex items-center gap-2 px-3 py-2.5 border border-[#0056B3] text-[#0056B3] hover:bg-blue-50 text-sm font-semibold rounded-lg cursor-pointer">
              <Download className="w-4 h-4" /> PDF simpatizantes ({filteredAllSimpatizantes.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0056B3] hover:bg-[#003D80] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Registro</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por Nombre, Cédula o Comunidad..."
              className="w-full pl-10 pr-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
            />
          </div>

          <select
            value={municipioFilter}
            onChange={(e) => setMunicipioFilter(e.target.value as Municipio | 'TODOS')}
            aria-label="Filtrar por municipio"
            className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
          >
            <option value="TODOS">Todos los territorios</option>
            {MUNICIPIOS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-slate-500 md:hidden">
          Mantén presionado un registro para abrir las opciones de editar o eliminar.
        </p>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredDirigentes.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-slate-900">
                No se encontraron dirigentes
              </h3>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Ajusta los criterios de búsqueda o registra un nuevo usuario en la estructura.
              </p>
              <button
                type="button"
                onClick={onCreateNew}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0056B3] hover:bg-[#003D80] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Registro</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0056B3] text-white text-xs font-semibold">
                    <th className="py-3 px-3.5 whitespace-nowrap">Nombre Completo</th>
                    <th className="py-3 px-3 whitespace-nowrap">Rol</th>
                    <th className="py-3 px-3 whitespace-nowrap">Cédula</th>
                    <th className="py-3 px-3 whitespace-nowrap">Teléfono</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Simpatizantes</th>
                    <th className="py-3 px-3 whitespace-nowrap">Municipio / D.M.</th>
                    <th className="py-3 px-3 whitespace-nowrap">Comunidad</th>
                    <th className="py-3 pl-2 pr-3.5 whitespace-nowrap">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredDirigentes.map((dirigente) => (
                    <tr
                      key={dirigente.id}
                      onPointerDown={(e) =>
                        startLongPress(e, () => onMobileLongPressDirigente(dirigente))
                      }
                      onPointerMove={handlePointerMove}
                      onPointerUp={clearLongPress}
                      onPointerCancel={clearLongPress}
                      onPointerLeave={clearLongPress}
                      onContextMenu={(e) => {
                        if (window.innerWidth < 768) e.preventDefault();
                      }}
                      className="hover:bg-slate-50/80 transition-colors select-none md:select-text"
                    >
                      <td className="py-3 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        {dirigente.nombre}
                      </td>
                      <td className="py-3 px-3 text-xs font-medium whitespace-nowrap">
                        <span
                          className={
                            dirigente.rol === 'admin' ? 'text-[#0056B3] font-semibold' : 'text-slate-600'
                          }
                        >
                          {dirigente.rol === 'admin'
                            ? dirigente.genero === 'F'
                              ? 'Administradora'
                              : 'Administrador'
                            : 'Dirigente'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {dirigente.cedula}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {dirigente.telefono || '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {dirigente.simpatizantesCount}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {dirigente.municipio}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {dirigente.comunidad}
                      </td>
                      <td className="py-3 pl-2 pr-3.5 whitespace-nowrap">
                        <div className="flex items-center justify-start gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewDirigente(dirigente)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#0056B3] hover:bg-[#003D80] text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditDirigente(dirigente)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-900 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteDirigente(dirigente)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Eliminar</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Dirigente view: Mis Simpatizantes
  const filteredSimpatizantes = mySimpatizantes.filter((s) => {
    const matchesQuery =
      !query ||
      s.nombre.toLowerCase().includes(query) ||
      s.cedula.toLowerCase().includes(query) ||
      s.comunidad.toLowerCase().includes(query);
    const matchesMunicipio = municipioFilter === 'TODOS' || s.municipio === municipioFilter;
    return matchesQuery && matchesMunicipio;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Gestión de Simpatizantes</h2>
          <p className="text-sm text-slate-500">
            Total de Simpatizantes Registrados:{' '}
            <span className="font-mono font-bold text-[#0056B3] tabular-nums">
              {filteredSimpatizantes.length}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => exportRosterPdf('Padrón de mis simpatizantes', 'Listado personal según los filtros aplicados', ['Nombre completo', 'Cédula', 'Teléfono', 'Municipio', 'Comunidad', 'Fecha de registro'], filteredSimpatizantes.map((s) => [s.nombre, s.cedula, s.telefono, s.municipio, s.comunidad, s.fecha || '—']))} className="inline-flex items-center gap-2 px-3 py-2.5 border border-[#0056B3] text-[#0056B3] hover:bg-blue-50 text-sm font-semibold rounded-lg cursor-pointer">
            <Download className="w-4 h-4" /> Exportar PDF ({filteredSimpatizantes.length})
          </button>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0056B3] hover:bg-[#003D80] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Simpatizante</span>
        </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar simpatizante por Nombre, Cédula o Comunidad..."
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
          />
        </div>

        <select
          value={municipioFilter}
          onChange={(e) => setMunicipioFilter(e.target.value as Municipio | 'TODOS')}
          aria-label="Filtrar por municipio"
          className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
        >
          <option value="TODOS">Todos los territorios</option>
          {MUNICIPIOS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <p className="text-xs text-slate-500 md:hidden">
        Mantén presionado un registro para abrir las opciones de editar o eliminar.
      </p>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredSimpatizantes.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900">
              No se encontraron simpatizantes
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              {mySimpatizantes.length === 0
                ? 'Comienza registrando el primer simpatizante en tu listado.'
                : 'Prueba limpiando los filtros de búsqueda.'}
            </p>
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0056B3] hover:bg-[#003D80] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo Simpatizante</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0056B3] text-white text-xs font-semibold">
                  <th className="py-3 px-3.5 whitespace-nowrap">Cédula</th>
                  <th className="py-3 px-3 whitespace-nowrap">Nombre Completo</th>
                  <th className="py-3 px-3 whitespace-nowrap">Teléfono</th>
                  <th className="py-3 px-3 whitespace-nowrap">Municipio / D.M.</th>
                  <th className="py-3 px-3 whitespace-nowrap">Comunidad</th>
                  <th className="py-3 pl-2 pr-3.5 whitespace-nowrap">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSimpatizantes.map((simp) => (
                  <tr
                    key={simp.id}
                    onPointerDown={(e) =>
                      startLongPress(e, () => onMobileLongPressSimpatizante(simp))
                    }
                    onPointerMove={handlePointerMove}
                    onPointerUp={clearLongPress}
                    onPointerCancel={clearLongPress}
                    onPointerLeave={clearLongPress}
                    onContextMenu={(e) => {
                      if (window.innerWidth < 768) e.preventDefault();
                    }}
                    className="hover:bg-slate-50/80 transition-colors select-none md:select-text"
                  >
                    <td className="py-3 px-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {simp.cedula}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                      {simp.nombre}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {simp.telefono || '—'}
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{simp.municipio}</td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{simp.comunidad}</td>
                    <td className="py-3 pl-2 pr-3.5 whitespace-nowrap">
                      <div className="flex items-center justify-start gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditSimpatizante(simp)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-900 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSimpatizante(simp)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
