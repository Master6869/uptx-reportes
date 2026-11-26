import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Lock, Mail, AlertCircle, Sparkles } from 'lucide-react';

interface LoginViewProps {
  onNav: (view: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onNav }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('soporte.ti@uptlax.edu.mx');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    const res = await login(email, password);
    if (res.success) {
      onNav('admin-dashboard');
    } else {
      setErrorMsg(res.error || 'Credenciales inválidas');
      setLoading(false);
    }
  };

  const handleQuickLogin = (emailQuick: string) => {
    setEmail(emailQuick);
    setPassword('admin123');
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex flex-col lg:flex-row bg-[#F7F5F1]">
      {/* Columna Izquierda: Identidad Institucional Roja Fiel a Pág 11 del PDF */}
      <div className="lg:w-5/12 bg-[#A7250D] text-white p-8 sm:p-14 lg:p-16 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center p-2 shadow-sm">
              <svg viewBox="0 0 100 100" className="w-full h-full text-[#A7250D]" fill="currentColor">
                <path d="M50 5 L55 35 L85 30 L65 50 L85 70 L55 65 L50 95 L45 65 L15 70 L35 50 L15 30 L45 35 Z" fill="#C39D55" />
                <circle cx="50" cy="50" r="18" fill="#A7250D" />
                <text x="50" y="55" fontSize="14" fill="#FFFFFF" textAnchor="middle" fontWeight="bold">UP</text>
              </svg>
            </div>
            <div>
              <span className="font-bold text-2xl tracking-wider">UPTLAX</span>
              <p className="text-xs text-white/80">UNIVERSIDAD POLITÉCNICA DE TLAXCALA</p>
            </div>
          </div>

          <div className="pt-10 space-y-4">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Atención organizada. <br />
              Seguimiento confiable.
            </h1>
            <p className="text-base text-white/85 max-w-md leading-relaxed">
              Un espacio de trabajo para atender casos y mantener el historial del inventario de tu carrera.
            </p>
          </div>
        </div>

        <div className="pt-12 text-xs text-white/70">
          Universidad Politécnica de Tlaxcala · Sistema Centralizado
        </div>
      </div>

      {/* Columna Derecha: Formulario de Acceso Fiel a Pág 11 del PDF */}
      <div className="lg:w-7/12 p-8 sm:p-14 lg:p-20 flex flex-col justify-center">
        <div className="max-w-md w-full mx-auto space-y-8">
          <div>
            <h2 className="text-3xl font-extrabold text-[#282521]">Acceso del personal</h2>
            <p className="text-sm text-[#6E6B65] mt-1.5">
              Utiliza tu cuenta autorizada para continuar.
            </p>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-[#282521] mb-1.5">
                Usuario *
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@ejemplo.edu.mx"
                  required
                  className="input-uptx pl-10 text-sm"
                />
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#282521] mb-1.5">
                Contraseña *
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="input-uptx pl-10 text-sm font-mono"
                />
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5 pointer-events-none" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full text-base font-semibold shadow-md"
            >
              {loading ? 'Validando sesión...' : 'Entrar al panel'}
            </button>
          </form>

          {/* Cuentas de Acceso Rápido para Demostración */}
          <div className="p-4 bg-white rounded-[12px] border border-[#E3DED5] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#C39D55] uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Cuentas de demostración UPTx</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleQuickLogin('soporte.ti@uptlax.edu.mx')}
                className="p-2 bg-[#FAF8F5] hover:bg-[#F2EFE9] rounded-[6px] border border-[#E3DED5] text-left font-medium text-[#282521]"
              >
                🛠️ <strong>Soporte TI</strong> (Técnico)
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('coordinador.ti@uptlax.edu.mx')}
                className="p-2 bg-[#FAF8F5] hover:bg-[#F2EFE9] rounded-[6px] border border-[#E3DED5] text-left font-medium text-[#282521]"
              >
                📋 <strong>Coordinador TI</strong>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('inventario.ti@uptlax.edu.mx')}
                className="p-2 bg-[#FAF8F5] hover:bg-[#F2EFE9] rounded-[6px] border border-[#E3DED5] text-left font-medium text-[#282521]"
              >
                📦 <strong>Inventario TI</strong>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('admin@uptlax.edu.mx')}
                className="p-2 bg-[#FAF8F5] hover:bg-[#F2EFE9] rounded-[6px] border border-[#E3DED5] text-left font-medium text-[#282521]"
              >
                👑 <strong>Admin General</strong>
              </button>
            </div>
            <p className="text-[11px] text-[#6E6B65] pt-1">
              Contraseña predeterminada para todos los usuarios: <code className="bg-gray-100 px-1 py-0.5 rounded text-gray-800">admin123</code>
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={() => onNav('portal-inicio')}
              className="btn-secondary w-full text-sm font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Ir al portal público</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
