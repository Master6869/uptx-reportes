import React, { useState, useEffect } from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { RefreshCw, Search, ShieldCheck } from 'lucide-react';

export const BitacoraAdminView: React.FC = () => {
  const { carreraSeleccionada } = useCarrera();
  const [logs, setLogs] = useState<any[]>([]);
  const [buscar, setBuscar] = useState('');
  const [filtroEntidad, setFiltroEntidad] = useState('Todas');
  const [loading, setLoading] = useState(true);

  const cargarBitacora = () => {
    if (!carreraSeleccionada) return;
    setLoading(true);

    const params = new URLSearchParams();
    params.set('carrera_id', carreraSeleccionada.id);
    if (buscar) params.set('buscar', buscar);
    if (filtroEntidad !== 'Todas') params.set('entidad', filtroEntidad);

    fetch(`/api/bitacora?${params.toString()}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('uptx_token')}` },
    })
      .then((r) => r.json())
      .then((data) => setLogs(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargarBitacora();
  }, [carreraSeleccionada, filtroEntidad]);

  return (
    <div className="space-y-8 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#282521]">Bitácora de auditoría inmutable</h1>
          <p className="text-sm text-[#6E6B65] mt-1">
            Registro append-only de solo lectura. Historial completo de operaciones y trazabilidad.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Integridad asegurada</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-8">
          <input
            type="text"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && cargarBitacora()}
            placeholder="Buscar por folio, usuario o acción..."
            className="input-uptx text-sm"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={filtroEntidad}
            onChange={(e) => setFiltroEntidad(e.target.value)}
            className="select-uptx text-sm"
          >
            <option value="Todas">Todas las entidades</option>
            <option value="REPORTE">Reportes</option>
            <option value="SOLICITUD">Solicitudes</option>
            <option value="INVENTARIO">Inventario</option>
            <option value="MANTENIMIENTO">Mantenimiento</option>
            <option value="QUEJA">Quejas</option>
          </select>
        </div>
      </div>

      <div className="card-uptx bg-white p-0 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F5] border-b border-[#E3DED5] text-xs font-bold text-[#6E6B65] uppercase">
              <tr>
                <th className="py-3 px-4">Fecha y hora</th>
                <th className="py-3 px-4">Usuario</th>
                <th className="py-3 px-4">Acción</th>
                <th className="py-3 px-4">Entidad / Folio</th>
                <th className="py-3 px-4">Detalle del cambio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3DED5] text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#6E6B65]">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#A7250D] mb-2" />
                    Cargando bitácora histórica...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#6E6B65]">
                    No hay registros de bitácora coincidentes.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3 px-4 font-mono text-[#6E6B65]">
                      {log.created_at?.substring(0, 16)}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#282521]">
                      {log.usuario_nombre}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#A7250D]">
                      {log.accion}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {log.entidad} {log.folio_afectado ? `(${log.folio_afectado})` : ''}
                    </td>
                    <td className="py-3 px-4 text-[#6E6B65]">
                      {log.valor_anterior && log.valor_nuevo ? (
                        <span>
                          <span className="line-through">{log.valor_anterior}</span> → <strong className="text-[#282521]">{log.valor_nuevo}</strong>
                        </span>
                      ) : (
                        <span>{log.detalles || log.valor_nuevo || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
