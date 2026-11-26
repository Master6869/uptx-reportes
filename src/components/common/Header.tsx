import React from 'react';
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Identidad Institucional UPTx */}
        <div
          onClick={() => onNav('portal-inicio')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          {/* Logo UPTLAX Vectorial Institucional */}
          <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center p-1.5 shadow-sm group-hover:scale-105 transition-transform">
            <svg viewBox="0 0 100 100" className="w-full h-full text-[#A7250D]" fill="currentColor">
              <path d="M50 5 L55 35 L85 30 L65 50 L85 70 L55 65 L50 95 L45 65 L15 70 L35 50 L15 30 L45 35 Z" fill="#C39D55" />
              <circle cx="50" cy="50" r="18" fill="#A7250D" />
              <text x="50" y="55" fontSize="14" fill="#FFFFFF" textAnchor="middle" fontWeight="bold">UP</text>
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg sm:text-xl tracking-wider text-white">UPTLAX</span>
              <span className="text-white/60 text-xs sm:text-sm font-light hidden md:inline">| UNIVERSIDAD POLITÉCNICA DE TLAXCALA</span>
            </div>
            <div className="text-xs sm:text-sm font-light text-white/90">
              {currentView.startsWith('admin') ? 'Gestión de atención y recursos' : 'Portal de atención'}
            </div>
          </div>
        </div>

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
                <span>Panel Administrativo</span>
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
        <div>UPTx / Universidad Politécnica de Tlaxcala</div>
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
