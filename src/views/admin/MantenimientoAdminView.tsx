import React, { useState, useEffect } from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { Badge } from '../../components/common/Badge';
import { Wrench, RefreshCw, CheckCircle, AlertTriangle, ShieldAlert } from 'lucide-react';

interface MantenimientoProps {
  onNav: (tab: string, extraData?: any) => void;
}

export const MantenimientoAdminView: React.FC<MantenimientoProps> = () => {
  const { carreraSeleccionada } = useCarrera();
  const [ordenes, setOrdenes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordenSeleccionada, setOrdenSeleccionada] = useState<any>(null);

  const [diagnostico, setDiagnostico] = useState('');
  const [acciones, setAcciones] = useState('');
  const [nuevoEstado, setNuevoEstado] = useState('EN_REPARACION');
  const [esReparable, setEsReparable] = useState(1);
  const [guardando, setGuardando] = useState(false);

  const cargarMantenimientos = () => {
    if (!carreraSeleccionada) return;
    setLoading(true);

    fetch(`/api/mantenimiento?carrera_id=${carreraSeleccionada.id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('uptx_token')}` },
    })
      .then((r) => r.json())
      .then((data) => setOrdenes(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargarMantenimientos();
  }, [carreraSeleccionada]);

  const abrirDetalle = (o: any) => {
    setOrdenSeleccionada(o);
    setDiagnostico(o.diagnostico || '');
    setAcciones(o.acciones_realizadas || '');
    setNuevoEstado(o.estado || 'EN_REPARACION');
    setEsReparable(o.es_reparable ?? 1);
  };

  const handleActualizar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ordenSeleccionada) return;
    setGuardando(true);

    try {
      const res = await fetch(`/api/mantenimiento/${ordenSeleccionada.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('uptx_token')}`,
        },
        body: JSON.stringify({
          estado: nuevoEstado,
          diagnostico,
          acciones_realizadas: acciones,
          es_reparable: esReparable,
        }),
      });

      if (res.ok) {
        alert('Orden de mantenimiento actualizada.');
        cargarMantenimientos();
        setOrdenSeleccionada(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <h1 className="text-3xl font-extrabold text-[#282521]">Mantenimiento e intervenciones técnicas</h1>
        <p className="text-sm text-[#6E6B65] mt-1">
          Diagnóstico, reparaciones y dictamen de baja/reemplazo de activos para {carreraSeleccionada?.nombre}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6">
          <div className="card-uptx bg-white p-0 overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#E3DED5] text-xs font-bold text-[#6E6B65] uppercase">
                <tr>
                  <th className="py-3 px-4">Folio</th>
                  <th className="py-3 px-4">Equipo</th>
                  <th className="py-3 px-4">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3DED5]">
                {loading ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-[#6E6B65]">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#A7250D] mb-1" />
                      Cargando órdenes...
                    </td>
                  </tr>
                ) : ordenes.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-[#6E6B65]">
                      No hay órdenes de mantenimiento en esta carrera.
                    </td>
                  </tr>
                ) : (
                  ordenes.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => abrirDetalle(o)}
                      className="hover:bg-[#FAF8F5] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-xs">{o.folio}</td>
                      <td className="py-3 px-4 font-medium text-xs">
                        {o.codigo_patrimonial} · {o.equipo_nombre}
                      </td>
                      <td className="py-3 px-4">
                        <Badge estado={o.estado} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Panel de Actualización de Mantenimiento */}
        <div className="lg:col-span-6">
          {ordenSeleccionada ? (
            <div className="card-uptx bg-white p-6 space-y-4 border border-[#E3DED5] rounded-[16px]">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-mono font-bold text-[#6E6B65]">{ordenSeleccionada.folio}</span>
                  <h3 className="text-lg font-bold text-[#282521]">
                    {ordenSeleccionada.codigo_patrimonial} · {ordenSeleccionada.equipo_nombre}
                  </h3>
                </div>
                <Badge estado={ordenSeleccionada.estado} />
              </div>

              <form onSubmit={handleActualizar} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#282521] mb-1">Estado de la intervención</label>
                  <select
                    value={nuevoEstado}
                    onChange={(e) => setNuevoEstado(e.target.value)}
                    className="select-uptx text-xs"
                  >
                    <option value="EN_DIAGNOSTICO">En diagnóstico</option>
                    <option value="EN_REPARACION">En reparación activa</option>
                    <option value="ESPERANDO_REFACCION">Esperando refacción</option>
                    <option value="REPARADO">Reparado (Regresa a Operativo)</option>
                    <option value="NO_REPARABLE">No reparable (Genera Baja técnica)</option>
                    <option value="CERRADO">Cerrado</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#282521] mb-1">Diagnóstico técnico</label>
                  <textarea
                    value={diagnostico}
                    onChange={(e) => setDiagnostico(e.target.value)}
                    rows={2}
                    className="w-full p-2.5 bg-white border border-[#E3DED5] rounded-[8px] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#282521] mb-1">Acciones realizadas / Refacciones</label>
                  <textarea
                    value={acciones}
                    onChange={(e) => setAcciones(e.target.value)}
                    rows={2}
                    className="w-full p-2.5 bg-white border border-[#E3DED5] rounded-[8px] text-xs"
                  />
                </div>

                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-[#282521]">
                    <input
                      type="checkbox"
                      checked={esReparable === 1}
                      onChange={(e) => setEsReparable(e.target.checked ? 1 : 0)}
                      className="rounded text-[#A7250D]"
                    />
                    <span>El activo es técnicamente reparable</span>
                  </label>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOrdenSeleccionada(null)}
                    className="btn-secondary text-xs"
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    disabled={guardando}
                    className="btn-primary text-xs"
                  >
                    {guardando ? 'Guardando...' : 'Actualizar dictamen'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="card-uptx bg-white p-12 text-center text-sm text-[#6E6B65]">
              Selecciona una orden técnica para registrar diagnósticos y resoluciones.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
