import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, Pencil, Search, Trash2, X } from 'lucide-react';
import { COMUNIDADES_DATA, MUNICIPIOS } from '../data/initialData';
import { Dirigente, Genero, Municipio, Simpatizante, UserRole } from '../types/campaign';
import { formatCedulaInput, validateCedulaFormat } from '../utils/formatters';

export interface RegistroFormValues {
  cedula: string;
  nombre: string;
  telefono: string;
  municipio: Municipio;
  comunidad: string;
  rol?: UserRole;
  genero?: Genero;
  usuario?: string;
  password?: string;
}

interface RegistroModalProps {
  isOpen: boolean;
  entityType: 'dirigente' | 'simpatizante';
  editingItem: Dirigente | Simpatizante | null;
  externalError: string | null;
  onClose: () => void;
  onSubmit: (values: RegistroFormValues) => void;
}

export const RegistroModal: React.FC<RegistroModalProps> = ({
  isOpen,
  entityType,
  editingItem,
  externalError,
  onClose,
  onSubmit,
}) => {
  const [cedula, setCedula] = useState('');
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [municipio, setMunicipio] = useState<Municipio | ''>('');
  const [comunidad, setComunidad] = useState('');
  const [rol, setRol] = useState<UserRole | ''>('');
  const [genero, setGenero] = useState<Genero | ''>('');
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setValidationError(null);

    if (editingItem) {
      setCedula(editingItem.cedula);
      setNombre(editingItem.nombre);
      setTelefono(editingItem.telefono);
      setMunicipio(editingItem.municipio);
      setComunidad(editingItem.comunidad);
      if ('rol' in editingItem) {
        setRol(editingItem.rol || 'dirigente');
      } else {
        setRol('');
      }
      if ('genero' in editingItem) {
        setGenero(editingItem.genero || 'M');
      } else {
        setGenero('');
      }
      if ('usuario' in editingItem) {
        setUsuario(editingItem.usuario || editingItem.cedula);
      } else {
        setUsuario(editingItem.cedula);
      }
      setPassword('');
    } else {
      setCedula('');
      setNombre('');
      setTelefono('');
      setMunicipio('');
      setComunidad('');
      setRol('');
      setGenero('');
      setUsuario('');
      setPassword('');
    }
  }, [isOpen, editingItem]);

  if (!isOpen) return null;

  const isEditing = Boolean(editingItem);
  const availableComunidades = municipio ? COMUNIDADES_DATA[municipio] : [];

  const handleMunicipioChange = (nextMunicipio: string) => {
    setMunicipio(nextMunicipio as Municipio | '');
    setComunidad('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!validateCedulaFormat(cedula)) {
      setValidationError('La cédula debe tener el formato dominicano válido (000-0000000-0).');
      return;
    }

    if (!municipio || !comunidad) {
      setValidationError('Debes seleccionar un municipio y una comunidad.');
      return;
    }

    if (entityType === 'dirigente' && !genero) {
      setValidationError('Debes seleccionar el género del usuario.');
      return;
    }

    if (entityType === 'dirigente' && !rol) {
      setValidationError('Debes seleccionar el rol de permisos para este usuario.');
      return;
    }

    onSubmit({
      cedula: cedula.trim(),
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      municipio,
      comunidad,
      rol: entityType === 'dirigente' ? (rol as UserRole) : undefined,
      genero: entityType === 'dirigente' ? (genero as Genero) : undefined,
      usuario: entityType === 'dirigente' ? usuario.trim() : undefined,
      password: entityType === 'dirigente' && password.trim() ? password.trim() : undefined,
    });
  };

  const title = isEditing
    ? `Edición de ${entityType === 'dirigente' ? 'Usuario' : 'Simpatizante'}: ${editingItem?.nombre}`
    : entityType === 'dirigente'
      ? 'Registro de Nuevo Dirigente / Usuario'
      : 'Registro de Nuevo Simpatizante';

  const errorToShow = validationError || externalError;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <h3 className="text-base font-bold text-[#003D80] truncate pr-4">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              {entityType === 'dirigente' ? 'Datos Personales' : 'Datos del Simpatizante'}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Cédula *
                </label>
                <input
                  type="text"
                  value={cedula}
                  onChange={(e) => setCedula(formatCedulaInput(e.target.value))}
                  placeholder="001-0000000-0"
                  maxLength={13}
                  required
                  className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Nombre Apellido"
                  required
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Teléfono
                </label>
                <input
                  type="tel"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="809-000-0000"
                  className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Municipio / Distrito *
                </label>
                <select
                  value={municipio}
                  onChange={(e) => handleMunicipioChange(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
                >
                  <option value="">Seleccionar...</option>
                  {MUNICIPIOS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Comunidad / Sección *
                </label>
                <select
                  value={comunidad}
                  onChange={(e) => setComunidad(e.target.value)}
                  disabled={!municipio}
                  required
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
                >
                  <option value="">
                    {municipio ? 'Seleccione una comunidad...' : 'Seleccione un municipio primero...'}
                  </option>
                  {availableComunidades.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {entityType === 'dirigente' && (
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Permisos y Credenciales de Acceso
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Género *
                  </label>
                  <select
                    value={genero}
                    onChange={(e) => setGenero(e.target.value as Genero | '')}
                    required
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
                  >
                    <option value="">Seleccionar género...</option>
                    <option value="M">Masculino</option>
                    <option value="F">Femenino</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Rol y Permisos del Usuario *
                  </label>
                  <select
                    value={rol}
                    onChange={(e) => setRol(e.target.value as UserRole | '')}
                    required
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
                  >
                    <option value="">Seleccionar rol...</option>
                    <option value="dirigente">Dirigente (Registra sus simpatizantes)</option>
                    <option value="admin">
                      {genero === 'F'
                        ? 'Administradora (Puede registrar dirigentes y ver estadísticas)'
                        : genero === 'M'
                          ? 'Administrador (Puede registrar dirigentes y ver estadísticas)'
                          : 'Administrador / Administradora (Permisos completos)'}
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Usuario (Cédula) *
                  </label>
                  <input
                    type="text"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    placeholder="001-0000000-0"
                    required
                    className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    {isEditing ? 'Nueva Contraseña (opcional)' : 'Contraseña *'}
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required={!isEditing}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3]"
                  />
                </div>
              </div>
            </div>
          )}

          {errorToShow && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {errorToShow}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                isEditing
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-900'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {isEditing
                ? entityType === 'dirigente'
                  ? 'Guardar Cambios'
                  : 'Guardar Simpatizante'
                : entityType === 'dirigente'
                  ? 'Registrar Usuario'
                  : 'Registrar Simpatizante'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface MobileRecordActionModalProps {
  isOpen: boolean;
  recordType: 'dirigente' | 'simpatizante';
  recordName: string;
  recordDetails: string;
  onClose: () => void;
  onView?: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export const MobileRecordActionModal: React.FC<MobileRecordActionModalProps> = ({
  isOpen,
  recordType,
  recordName,
  recordDetails,
  onClose,
  onView,
  onEdit,
  onDelete,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 shadow-xl p-5 pb-7 sm:pb-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">¿Qué deseas hacer?</h3>
            <p className="text-sm font-semibold text-[#0056B3] mt-1">{recordName}</p>
            <p className="text-xs text-slate-500 mt-0.5">{recordDetails}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Cerrar opciones"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5 pt-1">
          {recordType === 'dirigente' && onView && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onView();
              }}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#0056B3] hover:bg-[#003D80] text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Ver Simpatizantes</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit();
            }}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-amber-400 hover:bg-amber-300 text-slate-900 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
            <span>Editar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onDelete();
            }}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Eliminar</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};

interface SuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SuccessModal: React.FC<SuccessModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-lg p-7 text-center relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          aria-label="Cerrar"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <h3 className="text-xl font-bold text-emerald-700 mb-2">¡Registro Exitoso!</h3>
        <p className="text-sm font-medium text-slate-700 mb-6">
          Ha sido agregado satisfactoriamente.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          Continuar
        </button>
      </div>
    </div>
  );
};

interface ConfirmDeleteModalProps {
  itemName: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  itemName,
  onCancel,
  onConfirm,
}) => {
  if (!itemName) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-lg p-6 text-center relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
          <AlertTriangle className="w-6 h-6" />
        </div>

        <h3 className="text-lg font-bold text-red-700 mb-2">Confirmar Eliminación</h3>
        <p className="text-sm text-slate-700 mb-1">
          ¿Estás seguro de que deseas eliminar a{' '}
          <strong className="text-slate-900">{itemName}</strong>?
        </p>
        <p className="text-xs text-slate-500 mb-6">Esta acción es irreversible.</p>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="py-2.5 px-4 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="py-2.5 px-4 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer"
          >
            Sí, Eliminar
          </button>
        </div>
      </div>
    </div>
  );
};

interface SimpatizantesListModalProps {
  dirigente: Dirigente | null;
  simpatizantes: Simpatizante[];
  onClose: () => void;
}

export const SimpatizantesListModal: React.FC<SimpatizantesListModalProps> = ({
  dirigente,
  simpatizantes,
  onClose,
}) => {
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSearch('');
  }, [dirigente]);

  if (!dirigente) return null;

  const query = search.trim().toLowerCase();
  const filtered = simpatizantes.filter(
    (s) =>
      !query ||
      s.nombre.toLowerCase().includes(query) ||
      s.cedula.toLowerCase().includes(query) ||
      s.comunidad.toLowerCase().includes(query)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-lg flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-base font-bold text-[#003D80]">
              Lista de Simpatizantes de {dirigente.nombre}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {dirigente.municipio} · Total visible:{' '}
              <span className="font-mono font-semibold text-[#0056B3] tabular-nums">
                {filtered.length}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Cerrar lista"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, cédula o comunidad..."
              className="w-full pl-10 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0056B3]/20 focus:border-[#0056B3] focus:bg-white"
            />
          </div>
        </div>

        <div className="overflow-y-auto flex-1">
          {filtered.length === 0 ? (
            <div className="py-12 px-6 text-center text-sm text-slate-500">
              No hay simpatizantes registrados que coincidan con la búsqueda.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#0056B3] text-white text-xs font-semibold">
                <tr>
                  <th className="py-2.5 px-4">Cédula</th>
                  <th className="py-2.5 px-4">Nombre</th>
                  <th className="py-2.5 px-4">Comunidad / Sección</th>
                  <th className="py-2.5 px-4">Fecha Reg.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-600 tabular-nums">
                      {s.cedula}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{s.nombre}</td>
                    <td className="py-2.5 px-4 text-slate-600">{s.comunidad}</td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-500 tabular-nums">
                      {s.fecha || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
