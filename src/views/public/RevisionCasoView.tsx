import React, { useState } from 'react';
import { ArrowLeft, Send, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface RevisionCasoProps {
  data: any;
  onNav: (view: string, data?: any) => void;
}

export const RevisionCasoView: React.FC<RevisionCasoProps> = ({ data, onNav }) => {
  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!data) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center">
        <p className="text-[#6E6B65] mb-4">No hay datos para revisar.</p>
        <button onClick={() => onNav('portal-inicio')} className="btn-primary">
          Volver al inicio
        </button>
      </div>
    );
  }

  const handleEnviar = async () => {
    setEnviando(true);
    setErrorMsg('');

    try {
      let endpoint = '/api/public/reportes';
      let payload = data;

      if (data.tipo_caso === 'SOLICITUD') {
        endpoint = '/api/public/solicitudes';
      } else if (data.tipo_caso === 'QUEJA') {
        endpoint = '/api/public/quejas';
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Error al enviar el caso.');
      }

      onNav('folio-confirmado', {
        folio: json.folio,
        tipo_caso: data.tipo_caso,
        titulo: data.descripcion,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Error de conexión con el servidor.');
      setEnviando(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Paso 03 / Revisión */}
      <div className="text-xs font-bold text-[#A7250D] tracking-widest uppercase mb-2">
        03 / Revisión
      </div>

      <h1 className="text-3xl sm:text-4xl font-extrabold text-[#282521] mb-8">
        Revisa antes de enviar
      </h1>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8">
        {/* Columna Izquierda: Tarjeta Resumen Fiel al PDF */}
        <div className="lg:col-span-7">
          <div className="card-uptx bg-white p-6 sm:p-8 space-y-6">
            <div>
              <span className="text-xs font-medium text-[#6E6B65] uppercase tracking-wider">Carrera</span>
              <p className="text-base sm:text-lg font-bold text-[#282521] mt-0.5">
                {data.carrera_nombre || 'Tecnologías de la Información'}
              </p>
            </div>

            <div>
              <span className="text-xs font-medium text-[#6E6B65] uppercase tracking-wider">Tipo</span>
              <p className="text-base font-bold text-[#282521] mt-0.5">
                {data.tipo_reporte_label || data.tipo_solicitud || data.categoria || 'Caso registrado'}
              </p>
            </div>

            <div>
              <span className="text-xs font-medium text-[#6E6B65] uppercase tracking-wider">Ubicación</span>
              <p className="text-base font-bold text-[#282521] mt-0.5">
                {data.ubicacion_nombre || 'Laboratorio de cómputo 2'}
              </p>
            </div>

            {data.inventario_label && (
              <div>
                <span className="text-xs font-medium text-[#6E6B65] uppercase tracking-wider">Equipo</span>
                <p className="text-base font-bold text-[#282521] mt-0.5">
                  {data.inventario_label}
                </p>
              </div>
            )}

            {data.items_resumen && data.items_resumen.length > 0 && (
              <div>
                <span className="text-xs font-medium text-[#6E6B65] uppercase tracking-wider">Materiales solicitados</span>
                <ul className="mt-1 list-disc list-inside text-sm font-semibold text-[#282521]">
                  {data.items_resumen.map((it: string, i: number) => (
                    <li key={i}>{it}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <span className="text-xs font-medium text-[#6E6B65] uppercase tracking-wider">Descripción</span>
              <p className="text-sm sm:text-base text-[#282521] mt-1 leading-relaxed bg-[#FAF8F5] p-3 rounded-[8px] border border-[#E3DED5]">
                {data.descripcion}
              </p>
            </div>

            {data.solicitante_nombre && (
              <div>
                <span className="text-xs font-medium text-[#6E6B65] uppercase tracking-wider">Solicitante</span>
                <p className="text-sm font-semibold text-[#282521]">
                  {data.solicitante_nombre} {data.solicitante_email ? `(${data.solicitante_email})` : ''}
                </p>
              </div>
            )}
          </div>

          <p className="text-xs text-[#6E6B65] mt-4">
            No incluyas datos personales innecesarios en el reporte.
          </p>
        </div>

        {/* Columna Derecha: Tarjeta de Privacidad Fiel al PDF */}
        <div className="lg:col-span-5 space-y-6">
          <div className="card-uptx bg-white p-6 sm:p-8 space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#282521]">Tu privacidad</h2>

            <p className="text-sm text-[#6E6B65] leading-relaxed">
              {data.es_anonimo
                ? 'Este reporte no incluye nombre, matrícula ni correo. Guarda tu folio cuando termines.'
                : `Se ha registrado el contacto: ${data.contacto_nombre || data.solicitante_nombre}. Tus datos están protegidos.`}
            </p>

            <p className="text-sm text-[#6E6B65] leading-relaxed">
              La información será visible para el personal autorizado de tu carrera. El aviso de privacidad institucional de la Universidad Politécnica de Tlaxcala ampara el resguardo de este trámite.
            </p>
          </div>
        </div>
      </div>

      {/* Botones de Acción */}
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <button
          onClick={() => {
            if (data.tipo_caso === 'SOLICITUD') onNav('form-solicitud');
            else if (data.tipo_caso === 'QUEJA') onNav('form-queja');
            else onNav('form-reporte', data);
          }}
          disabled={enviando}
          className="btn-secondary w-full sm:w-auto text-sm font-medium order-2 sm:order-1"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Corregir información</span>
        </button>

        <button
          onClick={handleEnviar}
          disabled={enviando}
          className="btn-primary w-full sm:w-auto text-sm font-semibold order-1 sm:order-2"
        >
          {enviando ? (
            <span>Enviando caso...</span>
          ) : (
            <>
              <span>Enviar reporte</span>
              <Send className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
