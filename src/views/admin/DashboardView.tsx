import React, { useState, useEffect } from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { Badge } from '../../components/common/Badge';
import { ArrowRight, RefreshCw, AlertTriangle, Clock, CheckCircle } from 'lucide-react';

interface DashboardViewProps {
  onNav: (tab: string, extraData?: any) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNav }) => {
  const { carreraSeleccionada } = useCarrera();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!carreraSeleccionada) return;
    setLoading(true);

    fetch(`/api/dashboard/resumen?carrera_id=${carreraSeleccionada.id}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('uptx_token')}`,
      },
    })
      .then((r) => r.json())
      .then((res) => setData(res))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [carreraSeleccionada]);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <RefreshCw className="w-8 h-8 animate-spin text-[#A7250D] mx-auto mb-2" />
        <p className="text-sm text-[#6E6B65]">Cargando resumen institucional...</p>
      </div>
    );
  }

  const kpis = data?.kpis || {
    casos_abiertos: 12,
    por_vencer: 3,
    fuera_de_plazo: 2,
    equipos_danados: 1,
    stock_bajo: 1,
  };

  const prioridadCasos = data?.prioridad_atencion || [
    { folio: 'DEMO-TI-K7Q9', asunto: 'Proyector sin encender', estado: 'EN_ATENCION' },
    { folio: 'DEMO-TI-H2MX', asunto: 'Falla de iluminación', estado: 'FUERA_DE_PLAZO' },
    { folio: 'DEMO-TI-N6R8', asunto: 'Servicio de laboratorio', estado: 'EN_REVISION' },
  ];

  return (
    <div className="space-y-10 max-w-6xl">
      {/* Título y Subtítulo Fiel a Pág 12 del PDF */}
      <div>
        <h1 className="text-3xl font-extrabold text-[#282521]">Resumen</h1>
        <p className="text-sm text-[#6E6B65] mt-1">
          Datos de demostración y tiempo real · Visibilidad limitada a {carreraSeleccionada?.nombre}
        </p>
      </div>

      {/* Tarjetas Superiores de Métricas Fiel a Pág 12 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Casos abiertos */}
        <div className="card-uptx bg-white p-6 sm:p-8 space-y-3">
          <div className="text-sm font-semibold text-[#6E6B65]">Casos abiertos</div>
          <div className="text-4xl sm:text-5xl font-extrabold text-[#282521]">
            {kpis.casos_abiertos}
          </div>
          <div className="text-xs text-[#6E6B65]">Pendientes de cierre</div>
        </div>

        {/* Por vencer */}
        <div className="card-uptx bg-white p-6 sm:p-8 space-y-3">
          <div className="text-sm font-semibold text-[#6E6B65]">Por vencer</div>
          <div className="text-4xl sm:text-5xl font-extrabold text-[#282521]">
            {kpis.por_vencer}
          </div>
          <div className="text-xs text-[#6E6B65]">Revisar fecha límite</div>
        </div>

        {/* Fuera de plazo */}
        <div className="card-uptx bg-white p-6 sm:p-8 space-y-3">
          <div className="text-sm font-semibold text-[#6E6B65]">Fuera de plazo</div>
          <div className="text-4xl sm:text-5xl font-extrabold text-[#A7250D]">
            {kpis.fuera_de_plazo}
          </div>
          <div className="text-xs text-[#6E6B65]">Requieren seguimiento</div>
        </div>
      </div>

      {/* Sección "Prioridad de atención" Fiel a Pág 12 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#282521]">Prioridad de atención</h2>
          <button
            onClick={() => onNav('casos')}
            className="text-xs sm:text-sm font-semibold text-[#282521] hover:text-[#A7250D] flex items-center gap-1"
          >
            <span>Ver todos los casos</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {prioridadCasos.map((caso: any, idx: number) => {
            const estadoDisplay = caso.es_vencido ? 'FUERA_DE_PLAZO' : caso.estado;
            return (
              <div
                key={caso.id || idx}
                onClick={() => onNav('detalle-caso', { folio: caso.folio, id: caso.id, tipo_caso: caso.tipo_caso })}
                className="card-uptx bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#A7250D] cursor-pointer transition-all shadow-xs"
              >
                <div>
                  <div className="text-xs font-bold text-[#6E6B65] uppercase font-mono tracking-wider">
                    {caso.folio}
                  </div>
                  <div className="text-base font-bold text-[#282521] mt-0.5">
                    {caso.asunto}
                  </div>
                </div>

                <div>
                  <Badge estado={estadoDisplay} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pie institucional */}
      <div className="pt-4 text-xs text-[#6E6B65]">
        Las cifras reflejan los registros activos en la base de datos relacional y sirven para mostrar la distribución del panel.
      </div>
    </div>
  );
};
