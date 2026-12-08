import React from 'react';
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  Settings,
  UserPlus,
  Users,
  Vote,
  X,
} from 'lucide-react';
import { NavSection, UserRole } from '../types/campaign';

interface SidebarProps {
  userRole: UserRole;
  activeSection: NavSection;
  isOpenMobile: boolean;
  isHiddenDesktop: boolean;
  onCloseMobile: () => void;
  onNavigate: (section: NavSection) => void;
  onOpenRegistro: () => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  userRole,
  activeSection,
  isOpenMobile,
  isHiddenDesktop,
  onCloseMobile,
  onNavigate,
  onOpenRegistro,
  onLogout,
}) => {
  const navBtnClass = (isActive: boolean) =>
    `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
      isActive
        ? 'bg-[#0056B3] text-white'
        : 'text-slate-200 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full w-[260px] bg-[#003D80] text-white flex flex-col p-5 z-40 transition-transform duration-200 ease-out border-r border-[#002E61] ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        } ${isHiddenDesktop ? 'md:-translate-x-full' : 'md:translate-x-0'}`}
      >
        <div className="flex items-center justify-between pb-5 mb-5 border-b border-white/15">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <Vote className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base tracking-tight truncate">Gestión MC28</span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Cerrar menú"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className={navBtnClass(activeSection === 'dashboard')}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>Panel Principal</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dirigentes')}
            className={navBtnClass(activeSection === 'dirigentes')}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>{userRole === 'admin' ? 'Mis Dirigentes' : 'Mis Simpatizantes'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenRegistro}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{userRole === 'admin' ? 'Nuevo Registro' : 'Nuevo Simpatizante'}</span>
          </button>

          {userRole === 'admin' && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('mapa')}
                className={navBtnClass(activeSection === 'mapa')}
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span>Estadísticas</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('config')}
                className={navBtnClass(activeSection === 'config')}
              >
                <Settings className="w-4 h-4 shrink-0" />
                <span>Configuración</span>
              </button>
            </>
          )}
        </nav>

        <div className="pt-4 border-t border-white/15 space-y-3">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-red-500/20 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Cerrar Sesión</span>
          </button>
          <p className="text-xs text-slate-300/75 text-center">Mayrenis Corniel 2028</p>
        </div>
      </aside>
    </>
  );
};
