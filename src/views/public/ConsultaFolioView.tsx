import React, { useState } from 'react';
import { Search, ArrowLeft, PlusCircle, AlertCircle, RefreshCw } from 'lucide-react';

interface ConsultaFolioProps {
  onNav: (view: string, data?: any) => void;
}

export const ConsultaFolioView: React.FC<ConsultaFolioProps> = ({ onNav }) => {
  const [folioInput, setFolioInput] = useState('DEMO-TI-K7Q9-M4PV');
  const [buscando, setBuscando] = useState(false);
  const [errorEstado, setErrorEstado] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleConsultar = async (folioAConsultar?: string) => {
    const f = (folioAConsultar || folioInput).trim();
    if (!f) return;

    setBuscando(true);
    setErrorEstado(false);
    setErrorMsg('');

    try {
      const res = await fetch(`/api/public/seguimiento/${encodeURIComponent(f)}`);
      const json = await res.json();

      if (!res.ok) {
        setErrorEstado(true);
        setErrorMsg(json.error || 'No encontramos ese folio. Revisa que lo hayas copiado completo.');
        setBuscando(false);
        return;
      }

      onNav('seguimiento', { folio: f, data: json });
    } catch (err: any) {
      setErrorEstado(true);
      setErrorMsg('Error al conectar con el servidor.');
      setBuscando(false);
    }
  };

  const handleSimularError = () => {
    setFolioInput('DEMO-TI-K7Q9-ERROR');
    setErrorEstado(true);
    setErrorMsg('No encontramos ese folio. Revisa que lo hayas copiado completo, sin espacios adicionales, e inténtalo otra vez.');
  };

  if (errorEstado) {
    // Vista fiel a la página 10 del PDF ("No encontramos ese folio")
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#282521] mb-3">
          No encontramos ese folio
        </h1>
        <p className="text-base text-[#6E6B65] mb-8">
          Revisa que lo hayas copiado completo, sin espacios adicionales, e inténtalo otra vez.
        </p>

        <div className="card-uptx bg-white p-6 sm:p-8 space-y-4 mb-6">
          <label className="block text-sm font-semibold text-[#282521]">
            Folio de seguimiento *
          </label>
          <input
            type="text"
            value={folioInput}
            onChange={(e) => {
              setFolioInput(e.target.value);
              setErrorEstado(false);
            }}
            className="input-uptx border-red-400 focus:ring-red-500 font-mono text-sm"
          />
          <p className="text-xs text-[#DC2626] font-medium">
            Verifica el folio e inténtalo de nuevo.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <button
            onClick={() => handleConsultar(folioInput)}
            className="btn-primary w-full sm:w-auto text-sm font-semibold"
          >
            <span>Intentar de nuevo</span>
          </button>

          <button
            onClick={() => onNav('portal-inicio')}
            className="btn-secondary w-full sm:w-auto text-sm font-medium"
          >
            <span>Volver al inicio</span>
          </button>
        </div>

        <p className="text-xs text-[#6E6B65] mt-12">
          En caso de problemas de conexión, el sistema conservará el contenido del formulario mientras se mantenga abierta la página.
        </p>
      </div>
    );
  }

  // Vista fiel a la página 8 del PDF ("Consulta el estado de tu reporte")
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <h1 className="text-3xl sm:text-5xl font-extrabold text-[#282521] tracking-tight mb-3">
        Consulta el estado de tu reporte
      </h1>
      <p className="text-base sm:text-lg text-[#6E6B65] mb-10">
        Ingresa el folio que recibiste al enviar. No necesitas iniciar sesión.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10">
        {/* Columna Izquierda: Formulario de Folio */}
        <div className="lg:col-span-7 space-y-6">
          <div className="card-uptx bg-white p-6 sm:p-8 space-y-4">
            <label className="block text-sm font-semibold text-[#282521]">
              Folio de seguimiento *
            </label>
            <input
              type="text"
              value={folioInput}
              onChange={(e) => setFolioInput(e.target.value)}
              placeholder="Ej: DEMO-TI-K7Q9-M4PV"
              required
              className="input-uptx font-mono text-base font-semibold uppercase"
            />

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                onClick={() => handleConsultar()}
                disabled={buscando}
                className="btn-primary w-full sm:w-auto text-sm font-semibold"
              >
                {buscando ? (
                  <span>Consultando...</span>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Consultar estado</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSimularError}
                className="btn-secondary w-full sm:w-auto text-sm font-medium text-[#6E6B65]"
              >
                <span>Ver ejemplo de error</span>
              </button>
            </div>

            <p className="text-xs text-[#6E6B65] pt-2">
              Tu folio funciona como una llave de consulta. No lo compartas.
            </p>
          </div>

          <div>
            <button
              onClick={() => onNav('portal-inicio')}
              className="btn-secondary text-sm font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver al inicio</span>
            </button>
          </div>
        </div>

        {/* Columna Derecha: Tarjeta "¿No tienes un reporte?" */}
        <div className="lg:col-span-5">
          <div className="card-uptx bg-white p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-[#282521]">¿No tienes un reporte?</h2>
            <p className="text-sm text-[#6E6B65] leading-relaxed">
              Puedes crear uno de manera anónima y recibir un folio para dar seguimiento al estado de atención.
            </p>
            <button
              onClick={() => onNav('crear-selector')}
              className="btn-secondary w-full text-sm font-semibold mt-2"
            >
              <PlusCircle className="w-4 h-4 text-[#A7250D]" />
              <span>Crear reporte</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
