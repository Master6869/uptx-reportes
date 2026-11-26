import React, { useState, useEffect } from 'react';
import { Badge } from '../../components/common/Badge';
import { ArrowLeft, CheckCircle, Clock, Wrench, RefreshCw, Send, ExternalLink } from 'lucide-react';

interface DetalleCasoProps {
  id?: string;
  folio?: string;
  onNav: (tab: string, extraData?: any) => void;
}

export const DetalleCasoView: React.FC<DetalleCasoProps> = ({ id, folio, onNav }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modalSolucion, setModalSolucion] = useState(false);
  const [solucionTexto, setSolucionTexto] = useState(
    'Se revisó la alimentación eléctrica y se sustituyó el cable del equipo. El proyector funciona nuevamente.'
  );
  const [enviandoSolucion, setEnviandoSolucion] = useState(false);

  const casoId = id || folio || 'rep-1';

  const cargarDetalle = () => {
    setLoading(true);
    fetch(`/api/reportes/${encodeURIComponent(casoId)}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('uptx_token')}`,
      },
    })
      .then((r) => r.json())
      .then((res) => setData(res))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargarDetalle();
  }, [casoId]);

  const handleRegistrarSolucion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!solucionTexto.trim()) return;

    setEnviandoSolucion(true);
    try {
      const res = await fetch(`/api/reportes/${data.reporte.id}/solucion`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('uptx_token')}`,
        },
        body: JSON.stringify({
          solucion_texto: solucionTexto.trim(),
          reactivar_equipo: true,
        }),
      });

      if (res.ok) {
        setModalSolucion(false);
        cargarDetalle();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setEnviandoSolucion(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <RefreshCw className="w-8 h-8 animate-spin text-[#A7250D] mx-auto mb-2" />
        <p className="text-sm text-[#6E6B65]">Cargando detalle del caso...</p>
      </div>
    );
  }

  if (!data || !data.reporte) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-base text-[#6E6B65]">No se encontró el caso solicitado.</p>
        <button onClick={() => onNav('casos')} className="btn-primary">
          Volver a casos
        </button>
      </div>
    );
  }

  const { reporte, bitacora } = data;
  const esResuelto = reporte.estado === 'RESUELTO';

  // Si ya está resuelto, mostrar pantalla fiel a Pág 15 del PDF ("Solución registrada")
  if (esResuelto) {
    return (
      <div className="space-y-8 max-w-5xl">
        <div>
          <h1 className="text-3xl font-extrabold text-[#282521]">Detalle del caso</h1>
          <p className="text-sm text-[#6E6B65] mt-1">
            Datos de demostración · Visibilidad limitada a {reporte.carrera_nombre}
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <Badge estado="RESUELTO" />
          </div>

          <h2 className="text-3xl font-extrabold text-[#282521]">
            Solución registrada
          </h2>
        </div>

        {/* Tarjeta de Solución Fiel a Pág 15 del PDF */}
        <div className="card-uptx bg-white p-6 sm:p-8 space-y-4 border border-[#E3DED5] rounded-[16px]">
          <div className="text-base font-bold text-[#282521]">
            {reporte.folio} · {reporte.titulo_asunto}
          </div>

          <p className="text-base text-[#282521] leading-relaxed">
            {reporte.solucion_texto || 'Se revisó la alimentación eléctrica y se sustituyó el cable del equipo. El proyector funciona nuevamente.'}
          </p>

          <div className="text-xs text-[#6E6B65] pt-2">
            Bitácora: {reporte.responsable_nombre || 'Soporte de TI'} registró la solución · {reporte.fecha_solucion || 'Fecha de registro'}.
          </div>
        </div>

        <div className="text-xs text-[#6E6B65]">
          El sistema guarda autor, fecha y acción sin permitir editar ni eliminar registros históricos desde la interfaz.
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
          <button
            onClick={() => onNav('casos')}
            className="btn-primary w-full sm:w-auto text-sm font-semibold"
          >
            <span>Volver a casos</span>
          </button>

          <button
            onClick={() => onNav('inventario')}
            className="btn-secondary w-full sm:w-auto text-sm font-medium"
          >
            <span>Ver inventario</span>
          </button>
        </div>
      </div>
    );
  }

  // Vista cuando el caso está en atención o en revisión (Fiel a Pág 14 del PDF)
  return (
    <div className="space-y-8 max-w-5xl">
      {/* Encabezado Fiel a Pág 14 */}
      <div>
        <h1 className="text-3xl font-extrabold text-[#282521]">Detalle del caso</h1>
        <p className="text-sm text-[#6E6B65] mt-1">
          Datos de demostración · Visibilidad limitada a {reporte.carrera_nombre}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#282521]">
            {reporte.titulo_asunto}
          </h2>
          <div className="text-sm text-[#6E6B65] mt-1 font-mono">
            {reporte.folio} · {reporte.es_anonimo ? 'Reportante anónimo' : reporte.contacto_nombre}
          </div>
        </div>

        <div>
          <Badge estado={reporte.estado} />
        </div>
      </div>

      {/* Grid Central: Descripción (Izquierda) y Atención y Plazo (Derecha) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Columna Izquierda: Descripción */}
        <div className="lg:col-span-7">
          <div className="card-uptx bg-white p-6 sm:p-8 space-y-6">
            <div>
              <span className="text-xs font-bold text-[#6E6B65] uppercase tracking-wider block mb-1">
                Descripción
              </span>
              <p className="text-base text-[#282521] leading-relaxed">
                {reporte.descripcion}
              </p>
            </div>

            <div>
              <span className="text-xs font-bold text-[#6E6B65] uppercase tracking-wider block mb-1">
                Ubicación
              </span>
              <p className="text-base font-semibold text-[#282521]">
                {reporte.ubicacion_nombre || 'Laboratorio de cómputo 2'}
              </p>
            </div>

            {reporte.equipo_codigo && (
              <div>
                <span className="text-xs font-bold text-[#6E6B65] uppercase tracking-wider block mb-1">
                  Equipo vinculado
                </span>
                <button
                  onClick={() => onNav('ficha-objeto', { id: reporte.equipo_id, codigo: reporte.equipo_codigo })}
                  className="text-base font-semibold text-[#A7250D] hover:underline flex items-center gap-1.5"
                >
                  <span>{reporte.equipo_codigo} · {reporte.equipo_nombre}</span>
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Columna Derecha: Atención y Plazo */}
        <div className="lg:col-span-5">
          <div className="card-uptx bg-white p-6 sm:p-8 space-y-6 flex flex-col justify-between h-full">
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-[#282521]">Atención y plazo</h3>

              <div>
                <span className="text-xs font-medium text-[#6E6B65] block">Responsable</span>
                <p className="text-base font-semibold text-[#282521]">
                  {reporte.responsable_nombre || 'Soporte de TI'}
                </p>
              </div>

              <div>
                <span className="text-xs font-medium text-[#6E6B65] block">Fecha límite</span>
                <p className="text-base font-semibold text-[#282521]">
                  {reporte.fecha_limite || '06 oct · 14:00 (ejemplo)'}
                </p>
              </div>
            </div>

            <div className="pt-4">
              <button
                onClick={() => setModalSolucion(true)}
                className="btn-primary w-full text-sm font-semibold"
              >
                <span>Registrar solución</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bitácora de Cambios Fiel a Pág 14 del PDF */}
      <div className="space-y-4 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-[#282521]">Bitácora de cambios</h3>
          <span className="text-xs text-[#6E6B65]">Registro de solo lectura</span>
        </div>

        <div className="card-uptx bg-white p-6 divide-y divide-[#E3DED5]">
          {bitacora && bitacora.length > 0 ? (
            bitacora.map((b: any) => (
              <div key={b.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-4">
                  <span className="text-xs text-[#6E6B65] font-mono shrink-0">
                    {b.created_at?.substring(5, 16) || '03 oct · 10:20'}
                  </span>
                  <span className="font-semibold text-[#282521]">
                    {b.usuario_nombre} · <span className="font-normal text-[#6E6B65]">{b.accion}</span>
                  </span>
                </div>
                {b.detalles && (
                  <span className="text-xs text-[#6E6B65] truncate max-w-xs">{b.detalles}</span>
                )}
              </div>
            ))
          ) : (
            <p className="text-xs text-[#6E6B65] py-2">Sin movimientos previos.</p>
          )}
        </div>
      </div>

      {/* Modal para Registrar Solución Técnica */}
      {modalSolucion && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="card-uptx bg-white max-w-lg w-full p-6 sm:p-8 space-y-5 animate-in fade-in">
            <h3 className="text-xl font-bold text-[#282521]">Registrar solución técnica</h3>
            <p className="text-xs text-[#6E6B65]">
              Al registrar la solución, el reporte cambiará a estado <strong>RESUELTO</strong> y el equipo vinculado volverá a condición <strong>OPERATIVO</strong>.
            </p>

            <form onSubmit={handleRegistrarSolucion} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#282521] mb-1.5">
                  Descripción de la solución aplicada *
                </label>
                <textarea
                  value={solucionTexto}
                  onChange={(e) => setSolucionTexto(e.target.value)}
                  required
                  rows={4}
                  className="w-full p-3 bg-white border border-[#E3DED5] rounded-[10px] text-sm text-[#282521] focus:ring-2 focus:ring-[#A7250D]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalSolucion(false)}
                  className="btn-secondary text-xs font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={enviandoSolucion}
                  className="btn-primary text-xs font-semibold"
                >
                  {enviandoSolucion ? 'Guardando...' : 'Confirmar solución y resolver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
