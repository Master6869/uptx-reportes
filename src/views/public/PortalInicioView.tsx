import React from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { ShieldCheck, Search, PlusCircle, ArrowRight } from 'lucide-react';

interface PortalInicioProps {
  onNav: (view: string, data?: any) => void;
}

export const PortalInicioView: React.FC<PortalInicioProps> = ({ onNav }) => {
  const { carreraSeleccionada } = useCarrera();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Columna Izquierda: Mensaje y Acciones Principales */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-block px-3 py-1 bg-red-100/70 border border-red-200 text-[#A7250D] text-xs font-bold tracking-wider rounded-md uppercase">
            Atención a la comunidad · {carreraSeleccionada?.nombre || 'UPTx'}
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#282521] tracking-tight leading-tight">
            Tu voz mejora <br className="hidden sm:inline" />
            nuestra universidad.
          </h1>

          <p className="text-base sm:text-lg text-[#6E6B65] max-w-xl leading-relaxed">
            Con Fixly, comunica una queja o reporta una falla. Conserva tu folio y consulta cómo avanza la atención.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <button
              onClick={() => onNav('crear-selector')}
              className="btn-primary text-base font-semibold shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              <PlusCircle className="w-5 h-5" />
              <span>Crear un reporte o solicitud</span>
            </button>

            <button
              onClick={() => onNav('consultar-folio')}
              className="btn-secondary text-base font-medium flex items-center justify-center gap-2"
            >
              <Search className="w-5 h-5 text-[#6E6B65]" />
              <span>Consultar mi folio</span>
            </button>
          </div>

          <div className="pt-2 text-sm text-[#6E6B65] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#C39D55]" />
            <span>Sin cuenta institucional · Puedes reportar sin nombre</span>
          </div>
        </div>

        {/* Columna Derecha: Tarjeta de Pasos "Seguimiento claro" */}
        <div className="lg:col-span-5">
          <div className="card-uptx bg-white p-6 sm:p-8 rounded-[16px] shadow-sm border border-[#E3DED5] space-y-6">
            <h2 className="text-xl sm:text-2xl font-bold text-[#282521] border-b border-[#E3DED5] pb-4">
              Seguimiento claro.
            </h2>

            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-[#A7250D] text-white flex items-center justify-center font-bold text-sm shrink-0">
                  1
                </div>
                <div>
                  <h3 className="font-semibold text-base text-[#282521]">Describe</h3>
                  <p className="text-sm text-[#6E6B65]">Cuéntanos qué ocurrió y en qué laboratorio o aula.</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-[#C39D55] text-white flex items-center justify-center font-bold text-sm shrink-0">
                  2
                </div>
                <div>
                  <h3 className="font-semibold text-base text-[#282521]">Guarda tu folio</h3>
                  <p className="text-sm text-[#6E6B65]">Será tu llave única para acceder al seguimiento de tu caso.</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-[#282521] text-white flex items-center justify-center font-bold text-sm shrink-0">
                  3
                </div>
                <div>
                  <h3 className="font-semibold text-base text-[#282521]">Consulta avances</h3>
                  <p className="text-sm text-[#6E6B65]">Revisa en tiempo real las acciones tomadas por el personal.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Nota inferior institucional */}
      <div className="mt-16 pt-8 border-t border-[#E3DED5] text-sm text-[#6E6B65] max-w-3xl">
        <h4 className="font-semibold text-[#282521] mb-1">
          Un espacio para quejas, mantenimiento y fallas de equipos.
        </h4>
        <p>
          Las solicitudes y reportes se atienden mediante los canales formales y trazables de la universidad. Antes de enviar, evita incluir datos confidenciales de otras personas.
        </p>
      </div>
    </div>
  );
};
