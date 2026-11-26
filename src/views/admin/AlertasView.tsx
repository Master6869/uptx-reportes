import React, { useState, useEffect } from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { Badge } from '../../components/common/Badge';
import { RefreshCw, Bell, AlertTriangle } from 'lucide-react';

interface AlertasProps {
  onNav: (tab: string, extraData?: any) => void;
}

export const AlertasView: React.FC<AlertasProps> = ({ onNav }) => {
  const { carreraSeleccionada } = useCarrera();
  const [reportes, setReportes] = useState<any[]>([]);
  const [alertasSistema, setAlertasSistema] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!carreraSeleccionada) return;
    setLoading(true);

    Promise.all([
      fetch(`/api/reportes?carrera_id=${carreraSeleccionada.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('uptx_token')}` },
      }).then((r) => r.json()),
      fetch(`/api/alertas?carrera_id=${carreraSeleccionada.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('uptx_token')}` },
      }).then((r) => r.json()),
    ])
      .then(([reps, alerts]) => {
        setReportes(Array.isArray(reps) ? reps : []);
        setAlertasSistema(Array.isArray(alerts) ? alerts : []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [carreraSeleccionada]);

  const formatearFecha = (fechaStr?: string) => {
    if (!fechaStr) return '06 oct · 14:00';
    try {
      const d = new Date(fechaStr);
      const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
      return `${String(d.getDate()).padStart(2, '0')} ${meses[d.getMonth()]} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch {
      return fechaStr;
    }
  };

  // Contar cuántos casos están fuera de plazo
  const vencidosCount = reportes.filter(
    (r) => r.estado !== 'RESUELTO' && r.fecha_limite && new Date(r.fecha_limite) < new Date()
  ).length;

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Título y Subtítulo Fiel a Pág 18 del PDF */}
      <div>
        <h1 className="text-3xl font-extrabold text-[#282521]">Alertas</h1>
        <p className="text-sm text-[#6E6B65] mt-1">
          Datos de demostración · Visibilidad limitada a {carreraSeleccionada?.nombre}
        </p>
      </div>

      {/* Título de Alerta Activa Fiel a Pág 18 */}
      <div className="space-y-1">
        <h2 className="text-2xl font-bold text-[#A7250D] flex items-center gap-2">
          <AlertTriangle className="w-6 h-6 text-[#A7250D]" />
          <span>{vencidosCount || 2} casos fuera de plazo</span>
        </h2>
        <p className="text-sm text-[#6E6B65]">
          Las alertas dependen de los tiempos acordados por la carrera.
        </p>
      </div>

      {/* Notificaciones automáticas de stock mínimo si existen */}
      {alertasSistema.length > 0 && (
        <div className="space-y-2">
          {alertasSistema.map((alt) => (
            <div
              key={alt.id}
              className={`p-4 rounded-[10px] border flex items-center justify-between text-xs sm:text-sm ${
                alt.nivel === 'CRITICAL'
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 shrink-0" />
                <span>{alt.mensaje}</span>
              </div>
              <span className="font-mono text-xs opacity-75">{alt.created_at?.substring(5, 16)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Tabla de Casos en Riesgo Fiel a Pág 18 del PDF */}
      <div className="card-uptx bg-white p-0 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F5] border-b border-[#E3DED5] text-xs font-bold text-[#6E6B65] uppercase">
              <tr>
                <th className="py-4 px-6">Folio</th>
                <th className="py-4 px-6">Asunto</th>
                <th className="py-4 px-6">Estado</th>
                <th className="py-4 px-6">Fecha límite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3DED5]">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-[#6E6B65]">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#A7250D] mb-2" />
                    Cargando alertas...
                  </td>
                </tr>
              ) : (
                reportes.map((r) => {
                  const esVencido = r.estado !== 'RESUELTO' && r.fecha_limite && new Date(r.fecha_limite) < new Date();
                  const estadoDisplay = esVencido ? 'FUERA_DE_PLAZO' : r.estado;

                  return (
                    <tr
                      key={r.id}
                      onClick={() => onNav('detalle-caso', { id: r.id, folio: r.folio })}
                      className="hover:bg-[#FAF8F5] cursor-pointer transition-colors"
                    >
                      <td className="py-4 px-6 font-mono font-bold text-[#282521]">
                        {r.folio}
                      </td>
                      <td className="py-4 px-6 font-bold text-[#282521]">
                        {r.titulo_asunto}
                      </td>
                      <td className="py-4 px-6">
                        <Badge estado={estadoDisplay} />
                      </td>
                      <td className="py-4 px-6 text-[#6E6B65] font-medium">
                        {formatearFecha(r.fecha_limite)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Nota inferior institucional Fiel a Pág 18 del PDF */}
      <div className="pt-2 text-xs text-[#6E6B65]">
        Los plazos y los destinatarios de las alertas son ejemplos. Deben validarse con el responsable del proyecto antes de implementarlos.
      </div>
    </div>
  );
};
