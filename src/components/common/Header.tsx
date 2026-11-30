import React from 'react';
import { FixlyBrand } from './FixlyBrand';
import { useCarrera } from '../../context/CarreraContext';
import { useAuth } from '../../context/AuthContext';
import { ChevronDown, Building2 } from 'lucide-react';

interface HeaderProps {
  onNav: (view: string) => void;
  currentView: string;
}

export const Header: React.FC<HeaderProps> = ({ onNav, currentView }) => {
  const { carreras, carreraSeleccionada, setCarreraSeleccionada } = useCarrera();
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="w-full bg-[#A7250D] text-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-20 py-3 flex items-center justify-between gap-3">
        <button type="button" onClick={() => onNav('portal-inicio')} aria-label="Fixly · Ir al inicio" className="flex items-center gap-3 text-left rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
          <FixlyBrand className="shrink-0" />
          <div className="hidden lg:block">
            <div className="text-xs text-white/80">Universidad Politécnica de Tlaxcala</div>
            <div className="text-sm text-white">{currentView.startsWith('admin') ? 'Gestión de atención y recursos' : 'Portal de atención'}</div>
          </div>
        </button>

        {/* Selector de Carrera y Acceso */}
        <div className="flex items-center gap-3 sm:gap-6">
          {/* Selector de Carrera Activa */}
          <div className="relative group text-right hidden sm:block">
            <div className="text-xs font-medium text-white/80">Carrera seleccionada</div>
            <div className="relative inline-block text-left">
              <select
                aria-label="Seleccionar carrera"
                value={carreraSeleccionada?.id || ''}
                onChange={(e) => {
                  const encontrada = carreras.find((c) => c.id === e.target.value);
                  if (encontrada) setCarreraSeleccionada(encontrada);
                }}
                className="bg-transparent text-white font-semibold text-sm cursor-pointer border-b border-white/30 focus:outline-none focus:border-[#C39D55] pr-6 py-0.5"
              >
                {carreras.map((c) => (
                  <option key={c.id} value={c.id} className="text-[#282521] bg-white">
                    {c.nombre}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-white/80 absolute right-0 top-1 pointer-events-none" />
            </div>
          </div>

          {/* Botón Acceso del personal / Dashboard */}
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNav('admin-dashboard')}
                className="bg-[#C39D55] hover:bg-[#b08b43] text-white px-4 py-2 rounded-[8px] text-sm font-semibold transition-all shadow-sm flex items-center gap-1.5"
              >
                <Building2 className="w-4 h-4" />
                <span>Panel<span className="hidden sm:inline"> Administrativo</span></span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => onNav('admin-login')}
              className="bg-white hover:bg-[#F2EFE9] text-[#A7250D] px-4 py-2 rounded-[8px] text-sm font-semibold transition-all shadow-sm"
            >
              Acceso del personal
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#F7F5F1] border-t border-[#E3DED5] py-6 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs sm:text-sm text-[#6E6B65] gap-3">
        <div>Fixly · Universidad Politécnica de Tlaxcala</div>
        <div className="flex items-center gap-4">
          <span className="hover:text-[#A7250D] cursor-pointer">Ayuda</span>
          <span>·</span>
          <span className="hover:text-[#A7250D] cursor-pointer">Privacidad</span>
        </div>
        <div>Prototipo académico y sistema de gestión</div>
      </div>
    </footer>
  );
};
