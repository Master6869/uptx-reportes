import React, { useState } from 'react';
import { Copy, Check, ArrowRight, Home, Lock } from 'lucide-react';

interface FolioConfirmadoProps {
  data: {
    folio: string;
    tipo_caso?: string;
    titulo?: string;
  };
  onNav: (view: string, data?: any) => void;
}

export const FolioConfirmadoView: React.FC<FolioConfirmadoProps> = ({ data, onNav }) => {
  const [copiado, setCopiado] = useState(false);
  const folio = data?.folio || 'DEMO-TI-K7Q9-M4PV';

  const handleCopiar = () => {
    navigator.clipboard.writeText(folio);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Badge Estado */}
      <div className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold tracking-wider rounded-md uppercase mb-4">
        RECIBIDO
      </div>

      <h1 className="text-3xl sm:text-5xl font-extrabold text-[#282521] tracking-tight mb-3">
        Tu reporte ya tiene seguimiento.
      </h1>
      <p className="text-base sm:text-lg text-[#6E6B65] mb-10 max-w-2xl">
        Guarda este folio. Lo necesitarás para consultar los avances del caso.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10">
        {/* Folio Prominente */}
        <div className="lg:col-span-7">
          <div className="card-uptx bg-white p-6 sm:p-8 space-y-4 border border-[#E3DED5] rounded-[16px] shadow-sm">
            <span className="text-xs font-bold text-[#6E6B65] uppercase tracking-widest">
              FOLIO ASIGNADO
            </span>

            <div className="flex items-center justify-between gap-4 p-4 bg-[#FAF8F5] rounded-[12px] border border-[#E3DED5]">
              <span className="text-xl sm:text-3xl font-extrabold text-[#A7250D] tracking-wider break-all select-all">
                {folio}
              </span>
              <button
                onClick={handleCopiar}
                className="p-2 sm:px-3 sm:py-2 bg-white border border-[#E3DED5] rounded-[8px] text-xs font-semibold text-[#282521] hover:bg-gray-50 flex items-center gap-1.5 shadow-sm shrink-0"
              >
                {copiado ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span className="hidden sm:inline">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#6E6B65]" />
                    <span className="hidden sm:inline">Copiar</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-xs text-[#6E6B65]">
              Este identificador es único e intransferible en la plataforma de la Universidad Politécnica de Tlaxcala.
            </p>
          </div>
        </div>

        {/* Tarjeta de Seguridad */}
        <div className="lg:col-span-5">
          <div className="card-uptx bg-white p-6 sm:p-8 space-y-4 rounded-[16px]">
            <div className="flex items-center gap-2 text-[#C39D55]">
              <Lock className="w-5 h-5" />
              <h2 className="text-lg font-bold text-[#282521]">Consérvalo en privado</h2>
            </div>
            <p className="text-sm text-[#6E6B65] leading-relaxed">
              No lo compartas con personas ajenas. Si reportaste de forma anónima y lo pierdes, quizá no sea posible recuperar el seguimiento de tu caso.
            </p>
          </div>
        </div>
      </div>

      {/* Botones de Acción */}
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <button
          onClick={() => onNav('seguimiento', { folio })}
          className="btn-primary w-full sm:w-auto text-sm font-semibold"
        >
          <span>Ver seguimiento</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          onClick={() => onNav('portal-inicio')}
          className="btn-secondary w-full sm:w-auto text-sm font-medium"
        >
          <Home className="w-4 h-4" />
          <span>Volver al inicio</span>
        </button>
      </div>

      <p className="text-xs text-[#6E6B65] mt-10">
        El sistema genera un registro automático en bitácora para que el personal autorizado atienda la solicitud en los plazos fijados.
      </p>
    </div>
  );
};
