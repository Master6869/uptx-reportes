import React from 'react';
import { ArrowLeft, MessageSquareWarning, Wrench, MonitorSmartphone, PackagePlus } from 'lucide-react';

interface CrearCasoSelectorProps {
  onNav: (view: string, data?: any) => void;
}

export const CrearCasoSelector: React.FC<CrearCasoSelectorProps> = ({ onNav }) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Indicador de Paso */}
      <div className="text-xs font-bold text-[#A7250D] tracking-widest uppercase mb-2">
        01 / Tipo de caso o reporte
      </div>

      <h1 className="text-3xl sm:text-4xl font-extrabold text-[#282521] mb-3">
        ¿Qué necesitas reportar o solicitar?
      </h1>
      <p className="text-base sm:text-lg text-[#6E6B65] mb-10">
        Elige la opción que describa mejor tu situación.
      </p>

      {/* Grid de Opciones Fiel al Prototipo */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {/* Opción 1: Queja */}
        <div className="card-uptx flex flex-col justify-between hover:shadow-md hover:border-[#C39D55] transition-all bg-white p-6">
          <div>
            <div className="text-xs font-bold text-[#C39D55] mb-4">01</div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-[#C39D55] flex items-center justify-center mb-4">
              <MessageSquareWarning className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-[#282521] mb-2">Una queja</h2>
            <p className="text-sm text-[#6E6B65] mb-6">
              Inconformidad relacionada con un servicio o con la atención recibida.
            </p>
          </div>
          <button
            onClick={() => onNav('form-queja')}
            className="btn-primary w-full text-sm font-semibold"
          >
            Elegir
          </button>
        </div>

        {/* Opción 2: Mantenimiento de Instalación */}
        <div className="card-uptx flex flex-col justify-between hover:shadow-md hover:border-[#A7250D] transition-all bg-white p-6">
          <div>
            <div className="text-xs font-bold text-[#A7250D] mb-4">02</div>
            <div className="w-10 h-10 rounded-lg bg-red-50 text-[#A7250D] flex items-center justify-center mb-4">
              <Wrench className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-[#282521] mb-2">Mantenimiento</h2>
            <p className="text-sm text-[#6E6B65] mb-6">
              Fallas en aulas, laboratorios, iluminación, contactos o redes.
            </p>
          </div>
          <button
            onClick={() => onNav('form-reporte', { tipo_reporte: 'MANTENIMIENTO' })}
            className="btn-primary w-full text-sm font-semibold"
          >
            Elegir
          </button>
        </div>

        {/* Opción 3: Equipo Dañado */}
        <div className="card-uptx flex flex-col justify-between hover:shadow-md hover:border-[#A7250D] transition-all bg-white p-6">
          <div>
            <div className="text-xs font-bold text-[#A7250D] mb-4">03</div>
            <div className="w-10 h-10 rounded-lg bg-red-50 text-[#A7250D] flex items-center justify-center mb-4">
              <MonitorSmartphone className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-[#282521] mb-2">Equipo dañado</h2>
            <p className="text-sm text-[#6E6B65] mb-6">
              Problemas con computadoras, proyectores, mobiliario u otros objetos.
            </p>
          </div>
          <button
            onClick={() => onNav('form-reporte', { tipo_reporte: 'EQUIPO_DANADO' })}
            className="btn-primary w-full text-sm font-semibold"
          >
            Elegir
          </button>
        </div>

        {/* Opción 4: Solicitud de Material */}
        <div className="card-uptx flex flex-col justify-between hover:shadow-md hover:border-[#2563EB] transition-all bg-white p-6">
          <div>
            <div className="text-xs font-bold text-[#2563EB] mb-4">04</div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
              <PackagePlus className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-[#282521] mb-2">Solicitar material</h2>
            <p className="text-sm text-[#6E6B65] mb-6">
              Cables HDMI, adaptadores, plumones, mobiliario o equipo para prácticas.
            </p>
          </div>
          <button
            onClick={() => onNav('form-solicitud')}
            className="btn-primary w-full text-sm font-semibold bg-[#282521] hover:bg-[#1a1816]"
          >
            Elegir
          </button>
        </div>
      </div>

      {/* Nota de Privacidad */}
      <div className="p-4 rounded-[12px] bg-[#F2EFE9] border border-[#E3DED5] text-xs sm:text-sm text-[#6E6B65] mb-8">
        <strong className="text-[#282521]">Modo anónimo:</strong> no solicitaremos nombre, matrícula ni correo en reportes y quejas. Si decides dejar contacto, deberá ser opcional y restringido al personal autorizado.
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
  );
};
