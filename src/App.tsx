import { useCallback, useEffect, useState } from 'react';
import { Menu, CheckCircle2, AlertCircle, X, LoaderCircle } from 'lucide-react';
import { DEFAULT_APP_CONFIG } from './data/initialData';
import { AppConfig, Dirigente, NavSection, Simpatizante, ToastMessage, UserRole } from './types/campaign';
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
import { supabase } from './lib/supabase';
import { MUNICIPIOS } from './data/initialData';

type ProfileRow = {
  id: string;
  username: string;
  cedula: string | null;
  nombre: string;
  telefono: string | null;
  municipio: string | null;
  comunidad: string | null;
  genero: 'M' | 'F' | null;
  rol: UserRole;
  activo: boolean;
};

type SimpatizanteRow = {
  id: string;
  dirigente_id: string;
  cedula: string;
  nombre: string;
  telefono: string | null;
  municipio: string | null;
  comunidad: string | null;
  fecha: string;
};

const getErrorMessage = (error: unknown) => {
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
};

const mapSimpatizante = (row: SimpatizanteRow): Simpatizante => ({
  id: row.id,
  cedula: row.cedula,
  nombre: row.nombre,
  telefono: row.telefono ?? '',
  municipio: (row.municipio || MUNICIPIOS[0]) as Simpatizante['municipio'],
  comunidad: row.comunidad ?? '',
  fecha: row.fecha,
});

export default function App() {
  const [dirigentes, setDirigentes] = useState<Dirigente[]>([]);
  const [simpatizantesByDirigente, setSimpatizantesByDirigente] = useState<Record<string, Simpatizante[]>>({});
  const [config, setConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [currentProfile, setCurrentProfile] = useState<ProfileRow | null>(null);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [initializing, setInitializing] = useState(true);
  const [saving, setSaving] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopMenuHidden, setDesktopMenuHidden] = useState(false);
  const [registroOpen, setRegistroOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Dirigente | Simpatizante | null>(null);
  const [registroError, setRegistroError] = useState<string | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);
  const [viewingDirigente, setViewingDirigente] = useState<Dirigente | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'dirigente' | 'simpatizante'; item: Dirigente | Simpatizante } | null>(null);
  const [mobileActionTarget, setMobileActionTarget] = useState<{ type: 'dirigente' | 'simpatizante'; item: Dirigente | Simpatizante } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((toast) => toast.id !== id)), 3500);
  };

  const loadApplicationData = useCallback(async (profile: ProfileRow) => {
    const profileQuery = supabase
      .from('profiles')
      .select('id, username, cedula, nombre, telefono, municipio, comunidad, genero, rol, activo')
      .eq('activo', true);

    if (profile.rol !== 'admin') profileQuery.eq('id', profile.id);

    const [profilesResult, simpatizantesResult, configResult] = await Promise.all([
      profileQuery,
      supabase.from('simpatizantes').select('id, dirigente_id, cedula, nombre, telefono, municipio, comunidad, fecha').order('created_at', { ascending: false }),
      supabase.from('app_config').select('cierre_inscripciones, meta_simpatizantes').eq('id', true).maybeSingle(),
    ]);

    if (profilesResult.error) throw profilesResult.error;
    if (simpatizantesResult.error) throw simpatizantesResult.error;
    if (configResult.error) throw configResult.error;

    const simpatizantes = (simpatizantesResult.data ?? []) as SimpatizanteRow[];
    const grouped: Record<string, Simpatizante[]> = {};
    for (const row of simpatizantes) {
      if (!grouped[row.dirigente_id]) grouped[row.dirigente_id] = [];
      grouped[row.dirigente_id].push(mapSimpatizante(row));
    }

    const profileRows = (profilesResult.data ?? []) as ProfileRow[];
    const dirigenteRows = profileRows.filter((row) => row.rol === 'dirigente');
    const mappedDirigentes: Dirigente[] = dirigenteRows.map((row) => ({
      id: row.id,
      nombre: row.nombre,
      cedula: row.cedula ?? '',
      telefono: row.telefono ?? '',
      municipio: (row.municipio || MUNICIPIOS[0]) as Dirigente['municipio'],
      comunidad: row.comunidad ?? '',
      simpatizantesCount: grouped[row.id]?.length ?? 0,
      rol: row.rol,
      genero: row.genero ?? 'M',
      usuario: row.username,
    }));

    setDirigentes(mappedDirigentes);
    setSimpatizantesByDirigente(grouped);
    if (configResult.data) {
      setConfig({
        cierreInscripciones: configResult.data.cierre_inscripciones,
        metaSimpatizantes: Number(configResult.data.meta_simpatizantes),
      });
    }
  }, []);

  const establishSession = useCallback(async (profile: ProfileRow) => {
    if (!profile.activo) throw new Error('Esta cuenta está desactivada. Contacta al administrador.');
    setCurrentProfile(profile);
    setUserRole(profile.rol);
    setActiveSection('dashboard');
    await loadApplicationData(profile);
  }, [loadApplicationData]);

  useEffect(() => {
    let mounted = true;
    const initialize = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          await supabase.auth.signOut();
          return;
        }
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('id, username, cedula, nombre, telefono, municipio, comunidad, genero, rol, activo')
          .eq('id', user.id)
          .maybeSingle();
        if (error) throw error;
        if (!profile || !profile.activo) {
          await supabase.auth.signOut();
          return;
        }
        if (mounted) await establishSession(profile as ProfileRow);
      } catch (error) {
        console.error('No se pudo restaurar la sesión:', error);
        if (mounted) showToast('error', 'No se pudo cargar la información de la cuenta.');
      } finally {
        if (mounted) setInitializing(false);
      }
    };
    void initialize();
    return () => { mounted = false; };
  }, [establishSession]);

  const handleLogin = async (identifier: string, password: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase.functions.invoke('smart-worker', {
        body: { action: 'login', identifier: identifier.trim(), password },
      });
      if (error || !data?.session || !data?.profile) return false;

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
      if (sessionError) return false;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, username, cedula, nombre, telefono, municipio, comunidad, genero, rol, activo')
        .eq('id', data.profile.id)
        .single();
      if (profileError || !profile) {
        await supabase.auth.signOut();
        return false;
      }
      await establishSession(profile as ProfileRow);
      setMobileMenuOpen(false);
      return true;
    } catch (error) {
      console.error('Error de inicio de sesión:', error);
      return false;
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setCurrentProfile(null);
    setUserRole(null);
    setDirigentes([]);
    setSimpatizantesByDirigente({});
    setActiveSection('dashboard');
    setRegistroOpen(false);
    setViewingDirigente(null);
    setDeleteTarget(null);
    setMobileActionTarget(null);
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

  const handleRegistroSubmit = async (values: RegistroFormValues) => {
    if (!userRole || !currentProfile) return;
    setSaving(true);
    setRegistroError(null);
    try {
      if (userRole === 'admin') {
        const profilePayload = {
          ...(editingItem ? { id: editingItem.id } : {}),
          cedula: values.cedula,
          nombre: values.nombre,
          telefono: values.telefono,
          municipio: values.municipio,
          comunidad: values.comunidad,
          rol: values.rol ?? 'dirigente',
          genero: values.genero ?? 'M',
          usuario: values.usuario || values.cedula,
          password: values.password,
        };
        const { data, error } = await supabase.functions.invoke('smart-worker', {
          body: { action: editingItem ? 'update_user' : 'create_user', profile: profilePayload },
        });
        if (error) throw new Error(data?.error || error.message);
        if (data?.error) throw new Error(data.error);
      } else {
        if (!editingItem) {
          const { error } = await supabase.from('simpatizantes').insert({
            dirigente_id: currentProfile.id,
            cedula: values.cedula,
            nombre: values.nombre,
            telefono: values.telefono || null,
            municipio: values.municipio,
            comunidad: values.comunidad,
            fecha: new Date().toISOString().slice(0, 10),
          });
          if (error) throw error;
        } else {
          const { error } = await supabase.from('simpatizantes').update({
            cedula: values.cedula,
            nombre: values.nombre,
            telefono: values.telefono || null,
            municipio: values.municipio,
            comunidad: values.comunidad,
          }).eq('id', editingItem.id).eq('dirigente_id', currentProfile.id);
          if (error) throw error;
        }
      }

      await loadApplicationData(currentProfile);
      setRegistroOpen(false);
      setEditingItem(null);
      setSuccessOpen(true);
      if (editingItem) showToast('success', 'Los cambios se guardaron correctamente.');
    } catch (error) {
      const message = getErrorMessage(error);
      setRegistroError(/duplicate|unique|23505/i.test(message)
        ? 'Ya existe un registro con esa cédula.'
        : message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !currentProfile || !userRole) return;
    setSaving(true);
    try {
      if (deleteTarget.type === 'dirigente' && userRole === 'admin') {
        const { data, error } = await supabase.functions.invoke('smart-worker', {
          body: { action: 'delete_user', id: deleteTarget.item.id },
        });
        if (error) throw new Error(data?.error || error.message);
        if (data?.error) throw new Error(data.error);
      } else if (deleteTarget.type === 'simpatizante' && userRole === 'dirigente') {
        const { error } = await supabase.from('simpatizantes')
          .delete()
          .eq('id', deleteTarget.item.id)
          .eq('dirigente_id', currentProfile.id);
        if (error) throw error;
      }
      await loadApplicationData(currentProfile);
      showToast('success', 'El registro fue eliminado correctamente.');
      setDeleteTarget(null);
      setMobileActionTarget(null);
    } catch (error) {
      showToast('error', getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConfig = async (nextConfig: AppConfig) => {
    setSaving(true);
    try {
      const { error } = await supabase.from('app_config').update({
        cierre_inscripciones: nextConfig.cierreInscripciones,
        meta_simpatizantes: nextConfig.metaSimpatizantes,
        updated_at: new Date().toISOString(),
      }).eq('id', true);
      if (error) throw error;
      setConfig(nextConfig);
      showToast('success', 'Configuración guardada correctamente.');
    } catch (error) {
      showToast('error', getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-slate-600">
        <div className="flex items-center gap-3 text-sm font-medium">
          <LoaderCircle className="w-5 h-5 animate-spin text-[#0056B3]" />
          Conectando con la plataforma...
        </div>
      </div>
    );
  }

  if (!userRole || !currentProfile) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const loggedInUserRecord = dirigentes.find((dirigente) => dirigente.id === currentProfile.id) ?? null;
  const mySimpatizantes = simpatizantesByDirigente[currentProfile.id] || [];
  const allSimpatizantesForExport = Object.entries(simpatizantesByDirigente).flatMap(([dirigenteId, records]) =>
    records.map((record) => ({
      ...record,
      dirigenteNombre: dirigentes.find((dirigente) => dirigente.id === dirigenteId)?.nombre
        ?? (currentProfile.id === dirigenteId ? currentProfile.nombre : '—'),
    }))
  );
  const headerRoleTitle = userRole === 'admin'
    ? `Administradora: ${currentProfile.nombre}`
    : `Dirigente: ${currentProfile.nombre}`;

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

      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${desktopMenuHidden ? 'md:ml-0' : 'md:ml-[260px]'}`}>
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sticky top-0 z-20">
          <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => window.innerWidth < 768 ? setMobileMenuOpen((v) => !v) : setDesktopMenuHidden((v) => !v)}
                className="p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Alternar menú lateral"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h1 className="text-base sm:text-lg font-bold text-[#0056B3] truncate">Mayrenis Corniel 2028</h1>
            </div>
            <div className="text-right shrink-0 text-xs sm:text-sm font-semibold text-slate-900 whitespace-nowrap">
              {headerRoleTitle}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1200px] mx-auto">
            {activeSection === 'dashboard' && (
              <DashboardView
                userRole={userRole}
                loggedInDirigenteName={userRole === 'dirigente' ? currentProfile.nombre : null}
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
                allSimpatizantes={allSimpatizantesForExport}
                onCreateNew={handleOpenCreateModal}
                onViewDirigente={setViewingDirigente}
                onEditDirigente={(item) => { setEditingItem(item); setRegistroError(null); setRegistroOpen(true); }}
                onDeleteDirigente={(item) => setDeleteTarget({ type: 'dirigente', item })}
                onEditSimpatizante={(item) => { setEditingItem(item); setRegistroError(null); setRegistroOpen(true); }}
                onDeleteSimpatizante={(item) => setDeleteTarget({ type: 'simpatizante', item })}
                onMobileLongPressDirigente={(item) => setMobileActionTarget({ type: 'dirigente', item })}
                onMobileLongPressSimpatizante={(item) => setMobileActionTarget({ type: 'simpatizante', item })}
              />
            )}

            {activeSection === 'mapa' && userRole === 'admin' && (
              <StatsView dirigentes={dirigentes} simpatizantesByDirigente={simpatizantesByDirigente} />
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
        onClose={() => { if (!saving) { setRegistroOpen(false); setEditingItem(null); setRegistroError(null); } }}
        onSubmit={handleRegistroSubmit}
      />

      <MobileRecordActionModal
        isOpen={Boolean(mobileActionTarget)}
        recordType={mobileActionTarget?.type ?? 'dirigente'}
        recordName={mobileActionTarget?.item.nombre ?? ''}
        recordDetails={mobileActionTarget ? `${mobileActionTarget.item.cedula} · ${mobileActionTarget.item.comunidad}` : ''}
        onClose={() => setMobileActionTarget(null)}
        onView={mobileActionTarget?.type === 'dirigente' ? () => setViewingDirigente(mobileActionTarget.item as Dirigente) : undefined}
        onEdit={() => {
          if (!mobileActionTarget) return;
          setEditingItem(mobileActionTarget.item);
          setRegistroError(null);
          setRegistroOpen(true);
        }}
        onDelete={() => { if (mobileActionTarget) setDeleteTarget(mobileActionTarget); }}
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

      {saving && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] bg-slate-900 text-white rounded-full px-4 py-2 text-xs font-semibold shadow-lg flex items-center gap-2">
          <LoaderCircle className="w-4 h-4 animate-spin" /> Guardando...
        </div>
      )}

      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
          {toasts.map((toast) => (
            <div key={toast.id} className="pointer-events-auto flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl shadow-md px-4 py-3 text-sm font-medium text-slate-800">
              <div className="flex items-center gap-2.5 min-w-0">
                {toast.type === 'success'
                  ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  : <AlertCircle className={`w-4 h-4 shrink-0 ${toast.type === 'error' ? 'text-red-600' : 'text-[#0056B3]'}`} />}
                <span className="truncate">{toast.text}</span>
              </div>
              <button type="button" onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))} className="text-slate-400 hover:text-slate-700 cursor-pointer shrink-0" aria-label="Cerrar notificación">
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
