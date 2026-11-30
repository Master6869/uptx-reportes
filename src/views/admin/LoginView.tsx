import React, { useState } from 'react';
import { FixlyBrand } from '../../components/common/FixlyBrand';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Lock, Mail, AlertCircle, Sparkles, Eye, EyeOff, Loader2 } from 'lucide-react';

interface LoginViewProps {
  onNav: (view: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onNav }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('soporte.ti@uptlax.edu.mx');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);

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
          <div className="space-y-3">
            <FixlyBrand />
            <p className="text-xs text-white/80">UNIVERSIDAD POLITÉCNICA DE TLAXCALA</p>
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
      <div className="lg:w-7/12 px-4 py-8 sm:p-10 lg:p-12 flex flex-col justify-center">
        <div className="max-w-lg w-full mx-auto space-y-7 bg-white rounded-2xl border border-[#E3DED5] p-6 sm:p-9 shadow-sm">
          <div>
            <h2 className="text-3xl font-extrabold text-[#282521]">Acceso del personal</h2>
            <p className="text-sm text-[#6E6B65] mt-1.5">
              Utiliza tu cuenta autorizada para continuar.
            </p>
          </div>

          {errorMsg && (
            <div role="alert" className="p-4 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-[#282521] mb-2">
                Usuario *
              </label>
              <div className="login-field">
                <Mail aria-hidden="true" className="login-field-icon" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@ejemplo.edu.mx"
                  required
                  className="login-field-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-[#282521] mb-2">
                Contraseña *
              </label>
              <div className="login-field">
                <Lock aria-hidden="true" className="login-field-icon" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="login-field-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                  className="login-password-toggle"
                >
                  {showPassword ? <EyeOff aria-hidden="true" className="w-4 h-4" /> : <Eye aria-hidden="true" className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full text-base font-semibold shadow-md"
            >
              {loading && <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />}
              {loading ? 'Validando sesión...' : 'Entrar al panel'}
            </button>
          </form>

          {/* Cuentas de Acceso Rápido para Demostración */}
          <div className="p-4 bg-[#FAF8F5] rounded-xl border border-[#E3DED5] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#80622C] uppercase tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Cuentas de demostración Fixly</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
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
