import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCarrera } from '../../context/CarreraContext';
import {
  LayoutDashboard,
  Inbox,
  Package,
  Wrench,
  Bell,
  ScrollText,
  LogOut,
  ChevronRight,
  ClipboardList,
  Building2,
  ExternalLink,
  BarChart2
} from 'lucide-react';

interface AdminLayoutProps {
  currentTab: string;
  onTabChange: (tab: string, extraData?: any) => void;
  onGoPublic: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentTab,
  onTabChange,
  onGoPublic,
  children,
}) => {
  const { user, logout } = useAuth();
  const { carreras, carreraSeleccionada, setCarreraSeleccionada } = useCarrera();

  const navItems = [
    { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
    { id: 'casos', label: 'Casos', icon: Inbox },
    { id: 'solicitudes', label: 'Solicitudes', icon: ClipboardList },
    { id: 'inventario', label: 'Inventario', icon: Package },
    { id: 'mantenimiento', label: 'Mantenimiento', icon: Wrench },
    { id: 'alertas', label: 'Alertas', icon: Bell },
    { id: 'estadisticas', label: 'Estadísticas', icon: BarChart2 },
    { id: 'bitacora', label: 'Bitácora', icon: ScrollText },
  ];

  const getBreadcrumb = () => {
    switch (currentTab) {
      case 'resumen': return 'Gestión de atención / Resumen';
      case 'casos': return 'Gestión de atención / Casos';
      case 'solicitudes': return 'Gestión de atención / Solicitudes de material';
      case 'detalle-caso': return 'Gestión de atención / Detalle del caso';
      case 'inventario': return 'Gestión de atención / Inventario';
      case 'ficha-objeto': return 'Gestión de atención / Ficha del objeto';
      case 'mantenimiento': return 'Gestión de atención / Mantenimiento';
      case 'alertas': return 'Gestión de atención / Alertas';
      case 'estadisticas': return 'Gestión de atención / Estadísticas y métricas';
      case 'bitacora': return 'Gestión de atención / Bitácora de auditoría';
      default: return 'Gestión de atención';
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F1] flex flex-col md:flex-row">
      {/* SIDEBAR ADMINISTRATIVO Fiel a Páginas 12-18 del PDF */}
      <aside className="w-full md:w-64 bg-[#FAF8F5] border-r border-[#E3DED5] flex flex-col justify-between shrink-0">
        <div>
          {/* Logo UPTLAX */}
          <div className="p-6 border-b border-[#E3DED5] flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#A7250D] flex items-center justify-center p-1.5 shadow-sm shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full text-white" fill="currentColor">
                <path d="M50 5 L55 35 L85 30 L65 50 L85 70 L55 65 L50 95 L45 65 L15 70 L35 50 L15 30 L45 35 Z" fill="#C39D55" />
                <circle cx="50" cy="50" r="18" fill="#A7250D" />
                <text x="50" y="55" fontSize="14" fill="#FFFFFF" textAnchor="middle" fontWeight="bold">UP</text>
              </svg>
            </div>
            <div>
              <span className="font-extrabold text-base tracking-wider text-[#A7250D]">UPTLAX</span>
              <p className="text-[10px] text-[#6E6B65] font-semibold tracking-wider">PANEL ADMINISTRATIVO</p>
            </div>
          </div>

          <div className="px-6 pt-6 pb-2">
            <span className="text-[11px] font-bold text-[#6E6B65] uppercase tracking-wider">
              ATENCIÓN POR CARRERA
            </span>
          </div>

          {/* Menú de Navegación Vertical */}
          <nav className="px-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id ||
                (item.id === 'casos' && currentTab === 'detalle-caso') ||
                (item.id === 'inventario' && currentTab === 'ficha-objeto');

              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-[10px] text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-red-50 text-[#A7250D] font-bold shadow-xs'
                      : 'text-[#282521] hover:bg-[#F2EFE9]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#A7250D]' : 'text-[#6E6B65]'}`} />
                    <span>{item.label}</span>
                  </div>
                  {isActive && <ChevronRight className="w-4 h-4 text-[#A7250D]" />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sección Inferior del Sidebar: Espacio de Trabajo y Sesión */}
        <div className="p-4 border-t border-[#E3DED5] space-y-4">
          <div className="p-3 bg-white rounded-[10px] border border-[#E3DED5]">
            <span className="text-[10px] font-semibold text-[#6E6B65] uppercase block mb-1">
              Espacio de trabajo
            </span>
            <select
              aria-label="Espacio de trabajo por carrera"
              value={carreraSeleccionada?.id || ''}
              onChange={(e) => {
                const c = carreras.find((x) => x.id === e.target.value);
                if (c) setCarreraSeleccionada(c);
              }}
              className="w-full bg-transparent font-bold text-xs text-[#282521] focus:outline-none cursor-pointer"
            >
              {carreras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between text-xs px-1 text-[#6E6B65]">
            <div className="truncate max-w-[130px]">
              <span className="font-semibold text-[#282521] block truncate">{user?.nombre || 'Usuario'}</span>
              <span className="text-[11px] truncate block">{user?.rol_nombre || 'Personal'}</span>
            </div>
            <button
              onClick={logout}
              title="Cerrar sesión"
              className="text-red-700 hover:text-red-900 p-1.5 hover:bg-red-50 rounded"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={onGoPublic}
            className="w-full py-2 px-3 bg-[#FAF8F5] hover:bg-[#F2EFE9] border border-[#E3DED5] rounded-[8px] text-[11px] font-medium text-[#282521] flex items-center justify-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#6E6B65]" />
            <span>Ver portal público</span>
          </button>
        </div>
      </aside>

      {/* ÁREA DE CONTENIDO PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Barra superior de Breadcrumb y Estado Fiel a Páginas 12-18 */}
        <header className="h-16 bg-white border-b border-[#E3DED5] px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="text-sm font-medium text-[#6E6B65]">
            <span className="text-[#282521] font-semibold">{getBreadcrumb()}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
              Personal autorizado
            </span>
          </div>
        </header>

        {/* Contenido Inyectado */}
        <main className="p-6 md:p-10 flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
