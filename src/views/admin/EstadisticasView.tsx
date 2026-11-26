import React, { useState, useEffect } from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { RefreshCw, BarChart2, Package, Inbox, Wrench, MessageSquareWarning } from 'lucide-react';

export const EstadisticasView: React.FC = () => {
  const { carreraSeleccionada } = useCarrera();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!carreraSeleccionada) return;
    setLoading(true);

    fetch(`/api/estadisticas?carrera_id=${carreraSeleccionada.id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('uptx_token')}` },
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
        <p className="text-sm text-[#6E6B65]">Calculando métricas y estadísticas...</p>
      </div>
    );
  }

  const totales = data?.totales_globales || {
    reportes: 4,
    solicitudes: 1,
    quejas: 1,
    mantenimientos: 2,
  };

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <h1 className="text-3xl font-extrabold text-[#282521]">Estadísticas e indicadores</h1>
        <p className="text-sm text-[#6E6B65] mt-1">
          Analítica de rotación de insumos, distribución de fallas e intervenciones para {carreraSeleccionada?.nombre}.
        </p>
      </div>

      {/* Tarjetas de Volúmenes Globales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-uptx bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-[#A7250D]">
            <span className="text-xs font-bold uppercase tracking-wider">Reportes</span>
            <Inbox className="w-4 h-4" />
          </div>
          <div className="text-3xl font-extrabold text-[#282521]">{totales.reportes}</div>
          <p className="text-xs text-[#6E6B65]">Casos de fallas registrados</p>
        </div>

        <div className="card-uptx bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-[#2563EB]">
            <span className="text-xs font-bold uppercase tracking-wider">Solicitudes</span>
            <Package className="w-4 h-4" />
          </div>
          <div className="text-3xl font-extrabold text-[#282521]">{totales.solicitudes}</div>
          <p className="text-xs text-[#6E6B65]">Pedidos de material</p>
        </div>

        <div className="card-uptx bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-[#EA580C]">
            <span className="text-xs font-bold uppercase tracking-wider">Mantenimientos</span>
            <Wrench className="w-4 h-4" />
          </div>
          <div className="text-3xl font-extrabold text-[#282521]">{totales.mantenimientos}</div>
          <p className="text-xs text-[#6E6B65]">Órdenes técnicas</p>
        </div>

        <div className="card-uptx bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-[#C39D55]">
            <span className="text-xs font-bold uppercase tracking-wider">Quejas</span>
            <MessageSquareWarning className="w-4 h-4" />
          </div>
          <div className="text-3xl font-extrabold text-[#282521]">{totales.quejas}</div>
          <p className="text-xs text-[#6E6B65]">Canal de atención</p>
        </div>
      </div>

      {/* Grid de Desglose */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Distribución de Reportes por Estado */}
        <div className="card-uptx bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-[#282521]">Distribución de reportes por estado</h2>
          <div className="space-y-3">
            {data?.por_estado?.map((pe: any) => (
              <div key={pe.estado} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#282521]">{pe.estado}</span>
                  <span className="text-[#6E6B65]">{pe.cantidad} casos</span>
                </div>
                <div className="w-full bg-[#FAF8F5] rounded-full h-2.5 overflow-hidden border border-[#E3DED5]">
                  <div
                    className="bg-[#A7250D] h-2.5 rounded-full"
                    style={{ width: `${Math.min(100, (pe.cantidad / Math.max(1, totales.reportes)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Materiales con Mayor Salida / Rotación (Kardex) */}
        <div className="card-uptx bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-[#282521]">Materiales más solicitados (Rotación Kardex)</h2>
          <div className="space-y-3">
            {data?.top_materiales && data.top_materiales.length > 0 ? (
              data.top_materiales.map((tm: any) => (
                <div key={tm.codigo_patrimonial} className="p-3 bg-[#FAF8F5] rounded-[8px] border border-[#E3DED5] flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-[#282521]">{tm.nombre}</span>
                    <p className="text-[#6E6B65] font-mono">{tm.codigo_patrimonial}</p>
                  </div>
                  <span className="font-extrabold text-sm text-[#A7250D]">{tm.total_entregado} entregados</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#6E6B65]">Aún no se registran salidas en esta carrera.</p>
            )}
          </div>
        </div>

        {/* Condición de Activos de Inventario */}
        <div className="card-uptx bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-[#282521]">Condición actual del inventario</h2>
          <div className="grid grid-cols-2 gap-3">
            {data?.inventario_condicion?.map((ic: any) => (
              <div key={ic.condicion} className="p-3 bg-[#FAF8F5] rounded-[8px] border border-[#E3DED5] text-center">
                <span className="text-xs font-semibold text-[#6E6B65] block">{ic.condicion}</span>
                <span className="text-2xl font-extrabold text-[#282521]">{ic.cantidad}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tipos de Falla Frecuentes */}
        <div className="card-uptx bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-[#282521]">Tipos de falla más reportados</h2>
          <div className="space-y-2">
            {data?.por_tipo?.map((pt: any) => (
              <div key={pt.tipo_reporte} className="flex items-center justify-between text-xs p-2.5 bg-[#FAF8F5] rounded-[6px] border border-[#E3DED5]">
                <span className="font-semibold text-[#282521]">{pt.tipo_reporte}</span>
                <span className="font-bold text-[#A7250D]">{pt.cantidad} incidencias</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
