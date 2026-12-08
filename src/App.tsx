import { useEffect, useState } from 'react';
import { Menu, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { DEFAULT_APP_CONFIG } from './data/initialData';
import {
  AppConfig,
  Dirigente,
  NavSection,
  Simpatizante,
  ToastMessage,
  UserRole,
} from './types/campaign';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { DirigentesView } from './components/DirigentesView';
import { StatsView } from './components/StatsView';
import { ConfigView } from './components/ConfigView';
import {
  ConfirmDeleteModal,
  MobileRecordActionModal,
  RegistroFormValues,
  RegistroModal,
  SimpatizantesListModal,
  SuccessModal,
} from './components/Modals';

const STORAGE_KEYS = {
  dirigentes: 'mc2028_dirigentes_v2',
  simpatizantes: 'mc2028_simpatizantes_v2',
  config: 'mc2028_config_v2',
};

function loadSavedDirigentes(): Dirigente[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.dirigentes);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((d) => ({
          ...d,
          rol: d.rol === 'admin' ? 'admin' : 'dirigente',
          genero: d.genero === 'F' ? 'F' : 'M',
        }));
      }
    }
  } catch {
    // fallback to clean initial state
  }
  return [];
}

function loadSavedSimpatizantes(): Record<string, Simpatizante[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.simpatizantes);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // fallback to clean initial state
  }
  return {};
}

function loadSavedConfig(): AppConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.config);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          cierreInscripciones: parsed.cierreInscripciones || DEFAULT_APP_CONFIG.cierreInscripciones,
          metaSimpatizantes: Number(parsed.metaSimpatizantes) || DEFAULT_APP_CONFIG.metaSimpatizantes,
        };
      }
    }
  } catch {
    // fallback to default config
  }
  return DEFAULT_APP_CONFIG;
}

export default function App() {
  const [dirigentes, setDirigentes] = useState<Dirigente[]>(() => loadSavedDirigentes());
  const [simpatizantesByDirigente, setSimpatizantesByDirigente] = useState<
    Record<string, Simpatizante[]>
  >(() => loadSavedSimpatizantes());
  const [config, setConfig] = useState<AppConfig>(() => loadSavedConfig());

  // Session state
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [loggedInUserId, setLoggedInUserId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');

  // Navigation drawer state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopMenuHidden, setDesktopMenuHidden] = useState(false);

  // Modal states
  const [registroOpen, setRegistroOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Dirigente | Simpatizante | null>(null);
  const [registroError, setRegistroError] = useState<string | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);
  const [viewingDirigente, setViewingDirigente] = useState<Dirigente | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'dirigente' | 'simpatizante';
    item: Dirigente | Simpatizante;
  } | null>(null);
  const [mobileActionTarget, setMobileActionTarget] = useState<{
    type: 'dirigente' | 'simpatizante';
    item: Dirigente | Simpatizante;
  } | null>(null);

  // Toast feedback
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.dirigentes, JSON.stringify(dirigentes));
    } catch {
      // ignore storage quota errors
    }
  }, [dirigentes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.simpatizantes, JSON.stringify(simpatizantesByDirigente));
    } catch {
      // ignore storage quota errors
    }
  }, [simpatizantesByDirigente]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
    } catch {
      // ignore storage quota errors
    }
  }, [config]);

  const showToast = (type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const loggedInUserRecord = loggedInUserId
    ? dirigentes.find((d) => d.id === loggedInUserId) ?? null
    : null;

  const handleLogin = (rawUsername: string, rawPassword: string): boolean => {
    const user = rawUsername.trim();
    const pass = rawPassword.trim();

    if (user === 'MayrenisCorniel' && pass === '12345') {
      setUserRole('admin');
      setLoggedInUserId(null);
      setActiveSection('dashboard');
      setMobileMenuOpen(false);
      return true;
    }

    const found = dirigentes.find((d) => {
      const matchesIdentity =
        d.nombre.trim().toLowerCase() === user.toLowerCase() ||
        (d.usuario && d.usuario.trim().toLowerCase() === user.toLowerCase()) ||
        d.cedula.trim() === user;
      const expectedPass = d.password || '12345';
      return matchesIdentity && pass === expectedPass;
    });

    if (found) {
      const assignedRole: UserRole = found.rol === 'admin' ? 'admin' : 'dirigente';
      setUserRole(assignedRole);
      setLoggedInUserId(found.id);
      setActiveSection('dashboard');
      setMobileMenuOpen(false);
      return true;
    }

    return false;
  };

  const handleLogout = () => {
    setUserRole(null);
    setLoggedInUserId(null);
    setActiveSection('dashboard');
    setRegistroOpen(false);
    setViewingDirigente(null);
    setDeleteTarget(null);
    setMobileActionTarget(null);
    setSuccessOpen(false);
  };

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setRegistroError(null);
    setRegistroOpen(true);
    setMobileMenuOpen(false);
  };

  const handleRegistroSubmit = (values: RegistroFormValues) => {
    if (userRole === 'admin') {
      if (!editingItem) {
        const duplicateCedula = dirigentes.some((d) => d.cedula === values.cedula);
        if (duplicateCedula) {
          setRegistroError('Ya existe un usuario registrado con esa cédula.');
          return;
        }

        const newId = `dir-${Date.now()}`;
        const newDirigente: Dirigente = {
          id: newId,
          nombre: values.nombre,
          cedula: values.cedula,
          telefono: values.telefono,
          municipio: values.municipio,
          comunidad: values.comunidad,
          simpatizantesCount: 0,
          rol: values.rol === 'admin' ? 'admin' : 'dirigente',
          genero: values.genero === 'F' ? 'F' : 'M',
          usuario: values.usuario || values.cedula,
          password: values.password || '12345',
        };

        setDirigentes((prev) => [...prev, newDirigente]);
        setSimpatizantesByDirigente((prev) => ({ ...prev, [newId]: [] }));
        setRegistroOpen(false);
        setSuccessOpen(true);
      } else {
        const target = editingItem as Dirigente;
        const duplicateCedula = dirigentes.some(
          (d) => d.id !== target.id && d.cedula === values.cedula
        );
        if (duplicateCedula) {
          setRegistroError('Ya existe otro usuario con esa cédula.');
          return;
        }

        setDirigentes((prev) =>
          prev.map((d) =>
            d.id === target.id
              ? {
                  ...d,
                  nombre: values.nombre,
                  cedula: values.cedula,
                  telefono: values.telefono,
                  municipio: values.municipio,
                  comunidad: values.comunidad,
                  rol: values.rol === 'admin' ? 'admin' : 'dirigente',
                  genero: values.genero === 'F' ? 'F' : 'M',
                  usuario: values.usuario || d.usuario || values.cedula,
                  password: values.password ? values.password : d.password,
                }
              : d
          )
        );
        setRegistroOpen(false);
        showToast('success', `Cambios de ${values.nombre} guardados correctamente.`);
      }
      return;
    }

    if (userRole === 'dirigente' && loggedInUserRecord) {
      const currentList = simpatizantesByDirigente[loggedInUserRecord.id] || [];

      if (!editingItem) {
        if (currentList.some((s) => s.cedula === values.cedula)) {
          setRegistroError('Ya existe un simpatizante con esa cédula registrado por usted.');
          return;
        }

        const today = new Date().toISOString().slice(0, 10);
        const newSimpatizante: Simpatizante = {
          id: `simp-${Date.now()}`,
          cedula: values.cedula,
          nombre: values.nombre,
          telefono: values.telefono,
          municipio: values.municipio,
          comunidad: values.comunidad,
          fecha: today,
        };

        const nextList = [newSimpatizante, ...currentList];
        setSimpatizantesByDirigente((prev) => ({
          ...prev,
          [loggedInUserRecord.id]: nextList,
        }));
        setDirigentes((prev) =>
          prev.map((d) =>
            d.id === loggedInUserRecord.id ? { ...d, simpatizantesCount: nextList.length } : d
          )
        );
        setRegistroOpen(false);
        setSuccessOpen(true);
      } else {
        const target = editingItem as Simpatizante;
        if (currentList.some((s) => s.id !== target.id && s.cedula === values.cedula)) {
          setRegistroError('Ya existe otro simpatizante con esa cédula.');
          return;
        }

        const nextList = currentList.map((s) =>
          s.id === target.id
            ? {
                ...s,
                cedula: values.cedula,
                nombre: values.nombre,
                telefono: values.telefono,
                municipio: values.municipio,
                comunidad: values.comunidad,
              }
            : s
        );

        setSimpatizantesByDirigente((prev) => ({
          ...prev,
          [loggedInUserRecord.id]: nextList,
        }));
        setRegistroOpen(false);
        showToast('success', `Cambios de ${values.nombre} guardados correctamente.`);
      }
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;

    if (deleteTarget.type === 'dirigente') {
      const target = deleteTarget.item as Dirigente;
      setDirigentes((prev) => prev.filter((d) => d.id !== target.id));
      setSimpatizantesByDirigente((prev) => {
        const copy = { ...prev };
        delete copy[target.id];
        return copy;
      });
      showToast('info', `El usuario ${target.nombre} fue eliminado.`);
    } else if (deleteTarget.type === 'simpatizante' && loggedInUserRecord) {
      const target = deleteTarget.item as Simpatizante;
      const currentList = simpatizantesByDirigente[loggedInUserRecord.id] || [];
      const nextList = currentList.filter((s) => s.id !== target.id);

      setSimpatizantesByDirigente((prev) => ({
        ...prev,
        [loggedInUserRecord.id]: nextList,
      }));
      setDirigentes((prev) =>
        prev.map((d) =>
          d.id === loggedInUserRecord.id ? { ...d, simpatizantesCount: nextList.length } : d
        )
      );
      showToast('info', `El simpatizante ${target.nombre} fue eliminado.`);
    }

    setDeleteTarget(null);
  };

  const handleSaveConfig = (nextConfig: AppConfig) => {
    setConfig(nextConfig);
    showToast('success', 'Configuración guardada correctamente.');
  };

  if (!userRole) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const mySimpatizantes = loggedInUserRecord
    ? simpatizantesByDirigente[loggedInUserRecord.id] || []
    : [];

  const headerRoleTitle =
    userRole === 'admin'
      ? loggedInUserRecord
        ? `${loggedInUserRecord.genero === 'F' ? 'Administradora' : 'Administrador'}: ${loggedInUserRecord.nombre}`
        : 'Administradora'
      : `Dirigente: ${loggedInUserRecord?.nombre ?? ''}`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      <Sidebar
        userRole={userRole}
        activeSection={activeSection}
        isOpenMobile={mobileMenuOpen}
        isHiddenDesktop={desktopMenuHidden}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigate={handleNavigate}
        onOpenRegistro={handleOpenCreateModal}
        onLogout={handleLogout}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          desktopMenuHidden ? 'md:ml-0' : 'md:ml-[260px]'
        }`}
      >
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sticky top-0 z-20">
          <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (window.innerWidth < 768) {
                    setMobileMenuOpen((v) => !v);
                  } else {
                    setDesktopMenuHidden((v) => !v);
                  }
                }}
                className="p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Alternar menú lateral"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-[#0056B3] truncate">
                  Mayrenis Corniel 2028
                </h1>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-xs sm:text-sm font-semibold text-slate-900 whitespace-nowrap">
                {headerRoleTitle}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1200px] mx-auto">
            {activeSection === 'dashboard' && (
              <DashboardView
                userRole={userRole}
                loggedInDirigenteName={loggedInUserRecord?.nombre ?? null}
                dirigentes={dirigentes}
                config={config}
                onNavigateToStructure={() => handleNavigate('dirigentes')}
              />
            )}

            {activeSection === 'dirigentes' && (
              <DirigentesView
                userRole={userRole}
                dirigentes={dirigentes}
                mySimpatizantes={mySimpatizantes}
                onCreateNew={handleOpenCreateModal}
                onViewDirigente={(d) => setViewingDirigente(d)}
                onEditDirigente={(d) => {
                  setEditingItem(d);
                  setRegistroError(null);
                  setRegistroOpen(true);
                }}
                onDeleteDirigente={(d) => setDeleteTarget({ type: 'dirigente', item: d })}
                onEditSimpatizante={(s) => {
                  setEditingItem(s);
                  setRegistroError(null);
                  setRegistroOpen(true);
                }}
                onDeleteSimpatizante={(s) => setDeleteTarget({ type: 'simpatizante', item: s })}
                onMobileLongPressDirigente={(d) =>
                  setMobileActionTarget({ type: 'dirigente', item: d })
                }
                onMobileLongPressSimpatizante={(s) =>
                  setMobileActionTarget({ type: 'simpatizante', item: s })
                }
              />
            )}

            {activeSection === 'mapa' && userRole === 'admin' && (
              <StatsView
                dirigentes={dirigentes}
                simpatizantesByDirigente={simpatizantesByDirigente}
              />
            )}

            {activeSection === 'config' && userRole === 'admin' && (
              <ConfigView config={config} onSaveConfig={handleSaveConfig} />
            )}
          </div>
        </main>
      </div>

      <RegistroModal
        isOpen={registroOpen}
        entityType={userRole === 'admin' ? 'dirigente' : 'simpatizante'}
        editingItem={editingItem}
        externalError={registroError}
        onClose={() => {
          setRegistroOpen(false);
          setEditingItem(null);
          setRegistroError(null);
        }}
        onSubmit={handleRegistroSubmit}
      />

      <MobileRecordActionModal
        isOpen={Boolean(mobileActionTarget)}
        recordType={mobileActionTarget?.type ?? 'dirigente'}
        recordName={mobileActionTarget?.item.nombre ?? ''}
        recordDetails={
          mobileActionTarget
            ? `${mobileActionTarget.item.cedula} · ${mobileActionTarget.item.comunidad}`
            : ''
        }
        onClose={() => setMobileActionTarget(null)}
        onView={
          mobileActionTarget?.type === 'dirigente'
            ? () => setViewingDirigente(mobileActionTarget.item as Dirigente)
            : undefined
        }
        onEdit={() => {
          if (!mobileActionTarget) return;
          setEditingItem(mobileActionTarget.item);
          setRegistroError(null);
          setRegistroOpen(true);
        }}
        onDelete={() => {
          if (!mobileActionTarget) return;
          setDeleteTarget(mobileActionTarget);
        }}
      />

      <SuccessModal isOpen={successOpen} onClose={() => setSuccessOpen(false)} />

      <ConfirmDeleteModal
        itemName={deleteTarget ? deleteTarget.item.nombre : null}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <SimpatizantesListModal
        dirigente={viewingDirigente}
        simpatizantes={viewingDirigente ? simpatizantesByDirigente[viewingDirigente.id] || [] : []}
        onClose={() => setViewingDirigente(null)}
      />

      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl shadow-md px-4 py-3 text-sm font-medium text-slate-800"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {toast.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#0056B3] shrink-0" />
                )}
                <span className="truncate">{toast.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                aria-label="Cerrar notificación"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
