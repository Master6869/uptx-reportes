import React, { useState, useEffect } from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { Badge } from '../../components/common/Badge';
import { Search, RefreshCw, CheckCircle, PackageCheck, AlertCircle, Eye } from 'lucide-react';

interface SolicitudesAdminProps {
  onNav: (tab: string, extraData?: any) => void;
}

export const SolicitudesAdminView: React.FC<SolicitudesAdminProps> = () => {
  const { carreraSeleccionada } = useCarrera();
  const [solicitudes, setSolicitudes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [solicitudSeleccionada, setSolicitudSeleccionada] = useState<any>(null);
  const [despachando, setDespachando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  const cargarSolicitudes = () => {
    if (!carreraSeleccionada) return;
    setLoading(true);

    fetch(`/api/solicitudes?carrera_id=${carreraSeleccionada.id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('uptx_token')}` },
    })
      .then((r) => r.json())
      .then((data) => setSolicitudes(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargarSolicitudes();
  }, [carreraSeleccionada]);

  const abrirDetalle = (id: string) => {
    fetch(`/api/solicitudes/${id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('uptx_token')}` },
    })
      .then((r) => r.json())
      .then((res) => setSolicitudSeleccionada(res));
  };

  const handleCambiarEstado = async (nuevoEstado: string) => {
    if (!solicitudSeleccionada) return;
    try {
      const res = await fetch(`/api/solicitudes/${solicitudSeleccionada.solicitud.id}/estado`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('uptx_token')}`,
        },
        body: JSON.stringify({ nuevo_estado: nuevoEstado }),
      });
      if (res.ok) {
        abrirDetalle(solicitudSeleccionada.solicitud.id);
        cargarSolicitudes();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Despacho real que descuenta stock en inventario y genera Kardex (Principio de Integración #25)
  const handleDespachar = async () => {
    if (!solicitudSeleccionada) return;
    setDespachando(true);
    setMensaje(null);

    try {
      const res = await fetch(`/api/solicitudes/${solicitudSeleccionada.solicitud.id}/despachar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('uptx_token')}`,
        },
      });

      const json = await res.json();
      if (!res.ok) {
        setMensaje({ tipo: 'error', texto: json.error || 'Error al procesar el despacho' });
      } else {
        setMensaje({ tipo: 'ok', texto: '¡Material despachado con éxito! Se descontó del inventario y se registró en Kardex.' });
        abrirDetalle(solicitudSeleccionada.solicitud.id);
        cargarSolicitudes();
      }
    } catch (err: any) {
      setMensaje({ tipo: 'error', texto: err.message });
    } finally {
      setDespachando(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <h1 className="text-3xl font-extrabold text-[#282521]">Solicitudes de material y consumibles</h1>
        <p className="text-sm text-[#6E6B65] mt-1">
          Gestión de requerimientos y despacho con afectación automática al inventario institucional.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lista de Solicitudes */}
        <div className="lg:col-span-6 space-y-3">
          <div className="card-uptx bg-white p-0 overflow-hidden shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#E3DED5] text-xs font-bold text-[#6E6B65] uppercase">
                <tr>
                  <th className="py-3 px-4">Folio</th>
                  <th className="py-3 px-4">Solicitante</th>
                  <th className="py-3 px-4">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3DED5]">
                {loading ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-[#6E6B65]">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#A7250D] mb-1" />
                      Cargando...
                    </td>
                  </tr>
                ) : solicitudes.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-[#6E6B65]">
                      No hay solicitudes registradas en esta carrera.
                    </td>
                  </tr>
                ) : (
                  solicitudes.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => abrirDetalle(s.id)}
                      className={`hover:bg-[#FAF8F5] cursor-pointer transition-colors ${
                        solicitudSeleccionada?.solicitud.id === s.id ? 'bg-red-50/50' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-xs">{s.folio}</td>
                      <td className="py-3 px-4 font-medium text-xs truncate max-w-[150px]">{s.solicitante_nombre}</td>
                      <td className="py-3 px-4">
                        <Badge estado={s.estado} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Panel de Detalle y Despacho */}
        <div className="lg:col-span-6">
          {solicitudSeleccionada ? (
            <div className="card-uptx bg-white p-6 space-y-5 border border-[#E3DED5] rounded-[16px]">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-mono font-bold text-[#6E6B65]">
                    {solicitudSeleccionada.solicitud.folio}
                  </span>
                  <h3 className="text-lg font-bold text-[#282521] mt-0.5">
                    {solicitudSeleccionada.solicitud.solicitante_nombre}
                  </h3>
                  <p className="text-xs text-[#6E6B65]">
                    {solicitudSeleccionada.solicitud.solicitante_tipo} · {solicitudSeleccionada.solicitud.ubicacion_nombre}
                  </p>
                </div>
                <Badge estado={solicitudSeleccionada.solicitud.estado} />
              </div>

              {mensaje && (
                <div
                  className={`p-3 rounded-[8px] text-xs flex items-center gap-2 ${
                    mensaje.tipo === 'ok'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}
                >
                  {mensaje.tipo === 'ok' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                  <span>{mensaje.texto}</span>
                </div>
              )}

              <div className="p-3 bg-[#FAF8F5] rounded-[8px] text-xs text-[#282521]">
                <strong>Justificación:</strong> {solicitudSeleccionada.solicitud.descripcion}
              </div>

              {/* Ítems Solicitados y Existencias en Almacén */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#6E6B65] uppercase tracking-wider block">
                  Materiales vinculados en inventario
                </span>
                <div className="divide-y divide-[#E3DED5] border border-[#E3DED5] rounded-[8px] bg-white overflow-hidden text-xs">
                  {solicitudSeleccionada.items?.map((it: any) => (
                    <div key={it.detalle_id} className="p-3 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-[#282521]">{it.item_nombre}</span>
                        <p className="text-[11px] text-[#6E6B65]">
                          Cód: {it.codigo_patrimonial} | Stock almacén: {it.stock_actual} {it.unidad_medida}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-sm text-[#A7250D]">{it.cantidad_solicitada} {it.unidad_medida}</span>
                        <p className="text-[10px] text-[#6E6B65]">Entregado: {it.cantidad_entregada}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Botones de Aprobación y Despacho */}
              <div className="pt-2 border-t border-[#E3DED5] flex flex-wrap gap-2">
                {solicitudSeleccionada.solicitud.estado === 'RECIBIDA' && (
                  <>
                    <button
                      onClick={() => handleCambiarEstado('APROBADA')}
                      className="btn-primary text-xs font-semibold py-2"
                    >
                      Aprobar solicitud
                    </button>
                    <button
                      onClick={() => handleCambiarEstado('RECHAZADA')}
                      className="btn-secondary text-xs text-red-600 font-semibold py-2"
                    >
                      Rechazar
                    </button>
                  </>
                )}

                {solicitudSeleccionada.solicitud.estado === 'APROBADA' && (
                  <button
                    onClick={handleDespachar}
                    disabled={despachando}
                    className="btn-primary w-full text-xs font-semibold flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800"
                  >
                    <PackageCheck className="w-4 h-4" />
                    <span>{despachando ? 'Despachando...' : 'Despachar y descontar inventario'}</span>
                  </button>
                )}

                {solicitudSeleccionada.solicitud.estado === 'ENTREGADA' && (
                  <div className="w-full p-2 bg-emerald-50 text-emerald-800 text-xs font-medium text-center rounded-[8px]">
                    ✓ Material completamente entregado al solicitante
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="card-uptx bg-white p-12 text-center text-sm text-[#6E6B65]">
              Selecciona una solicitud para revisar detalles y despachar materiales.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
