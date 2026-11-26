import React, { useState, useEffect } from 'react';
import { Check, Clock, ShieldCheck, ArrowLeft, RefreshCw } from 'lucide-react';

interface SeguimientoProps {
  initialFolio?: string;
  initialData?: any;
  onNav: (view: string, data?: any) => void;
}

export const SeguimientoView: React.FC<SeguimientoProps> = ({ initialFolio, initialData, onNav }) => {
  const [data, setData] = useState<any>(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState('');

  const folio = initialFolio || initialData?.folio || 'DEMO-TI-K7Q9-M4PV';

  useEffect(() => {
    if (!initialData && folio) {
      setLoading(true);
      fetch(`/api/public/seguimiento/${encodeURIComponent(folio)}`)
        .then((r) => r.json())
        .then((json) => {
          if (json.error) {
            setError(json.error);
          } else {
            setData(json);
          }
        })
        .catch(() => setError('Error al consultar seguimiento.'))
        .finally(() => setLoading(false));
    }
  }, [folio, initialData]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-24 text-center">
        <RefreshCw className="w-8 h-8 animate-spin text-[#A7250D] mx-auto mb-3" />
        <p className="text-base text-[#6E6B65]">Cargando línea de seguimiento institucional...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-[#282521]">No se pudo cargar el caso</h2>
        <p className="text-sm text-[#6E6B65]">{error || 'Folio no encontrado'}</p>
        <button onClick={() => onNav('consultar-folio')} className="btn-primary">
          Consultar otro folio
        </button>
      </div>
    );
  }

  // Título dinámico según estado
  const tituloEstado = data.estado === 'RESUELTO'
    ? 'Tu reporte está resuelto'
    : data.estado === 'EN_ATENCION'
    ? 'Tu reporte está en atención'
    : data.estado === 'EN_REVISION'
    ? 'Tu reporte está en revisión'
    : 'Tu reporte ha sido recibido';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Título y Folio Fiel a la página 9 del PDF */}
      <h1 className="text-3xl sm:text-5xl font-extrabold text-[#282521] tracking-tight mb-2">
        {tituloEstado}
      </h1>
      <div className="text-sm sm:text-base text-[#6E6B65] mb-10">
        Folio de seguimiento · <span className="font-semibold text-[#A7250D] font-mono">{data.folio}</span>
      </div>

      {/* Stepper Horizontal Fiel a Página 9 del PDF */}
      <div className="card-uptx bg-white p-6 sm:p-8 rounded-[16px] mb-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {data.timeline?.map((paso: any) => {
            const esActivo = paso.completado;
            return (
              <div key={paso.paso} className="space-y-2">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      esActivo
                        ? 'bg-[#A7250D] text-white'
                        : 'bg-[#FAF8F5] border border-[#E3DED5] text-[#6E6B65]'
                    }`}
                  >
                    {esActivo ? <Check className="w-3.5 h-3.5" /> : paso.paso}
                  </div>
                  <span className={`text-base font-bold ${esActivo ? 'text-[#282521]' : 'text-[#6E6B65]'}`}>
                    {paso.nombre}
                  </span>
                </div>
                <p className="text-xs text-[#6E6B65] pl-8">
                  {paso.descripcion}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid de Actualización e Información Protegida */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10">
        {/* Última actualización */}
        <div className="lg:col-span-8">
          <div className="card-uptx bg-white p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold text-[#282521]">Última actualización</h2>

            <div className="p-4 bg-[#FAF8F5] rounded-[12px] border border-[#E3DED5] space-y-2">
              <h3 className="font-semibold text-base text-[#282521]">
                {data.mensaje_publico || 'El área responsable está atendiendo el caso.'}
              </h3>
              {data.solucion && (
                <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-[8px] text-sm text-emerald-900">
                  <strong>Dictamen de solución:</strong> {data.solucion}
                </div>
              )}
              <p className="text-xs text-[#6E6B65]">
                {data.carrera} · {data.ubicacion || 'Ubicación asignada'}
              </p>
            </div>
          </div>
        </div>

        {/* Información protegida */}
        <div className="lg:col-span-4">
          <div className="card-uptx bg-white p-6 sm:p-8 space-y-3">
            <div className="flex items-center gap-2 text-[#C39D55]">
              <ShieldCheck className="w-5 h-5" />
              <h3 className="text-base font-bold text-[#282521]">Información protegida</h3>
            </div>
            <p className="text-xs sm:text-sm text-[#6E6B65] leading-relaxed">
              Esta consulta pública no muestra la descripción completa de reportantes, adjuntos ni notas internas de asignación técnica para resguardar la privacidad.
            </p>
          </div>
        </div>
      </div>

      {/* Botones Inferiores */}
      <div className="flex flex-col sm:flex-row items-center gap-4">
        <button
          onClick={() => onNav('consultar-folio')}
          className="btn-primary w-full sm:w-auto text-sm font-semibold"
        >
          <span>Nueva consulta</span>
        </button>

        <button
          onClick={() => onNav('portal-inicio')}
          className="btn-secondary w-full sm:w-auto text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al inicio</span>
        </button>
      </div>
    </div>
  );
};
