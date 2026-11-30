import React, { useState, useEffect } from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { Badge } from '../../components/common/Badge';
import { Search, RefreshCw, Eye } from 'lucide-react';

interface CasosBandejaProps {
  onNav: (tab: string, extraData?: any) => void;
}

export const CasosBandejaView: React.FC<CasosBandejaProps> = ({ onNav }) => {
  const { carreraSeleccionada } = useCarrera();

  const [buscar, setBuscar] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Todos los estados');
  const [filtroTipo, setFiltroTipo] = useState('Todos los tipos');
  const [reportes, setReportes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const cargarCasos = () => {
    if (!carreraSeleccionada) return;
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    params.set('carrera_id', carreraSeleccionada.id);
    if (buscar) params.set('buscar', buscar);
    if (filtroEstado !== 'Todos los estados') params.set('estado', filtroEstado);
    if (filtroTipo !== 'Todos los tipos') params.set('tipo', filtroTipo);

    const headers = { Authorization: `Bearer ${localStorage.getItem('uptx_token')}` };
    const quejaParams = new URLSearchParams(params);
    quejaParams.delete('tipo');
    const estadosQueja: Record<string, string> = { RECIBIDO: 'RECIBIDA', RESUELTO: 'RESUELTA', CERRADO: 'CERRADA' };
    if (estadosQueja[filtroEstado]) quejaParams.set('estado', estadosQueja[filtroEstado]);
    const cargar = async (url: string) => {
      const response = await fetch(url, { headers });
      if (!response.ok) throw new Error('No se pudieron cargar los casos. Intenta actualizar o iniciar sesión nuevamente.');
      return response.json();
    };
    Promise.all([
      filtroTipo === 'QUEJA' ? Promise.resolve([]) : cargar(`/api/reportes?${params}`),
      filtroTipo === 'Todos los tipos' || filtroTipo === 'QUEJA' ? cargar(`/api/quejas?${quejaParams}`) : Promise.resolve([]),
    ])
      .then(([reportesData, quejasData]) => {
        setReportes([
          ...reportesData.map((r: any) => ({ ...r, tipo_caso: 'REPORTE' })),
          ...quejasData.map((q: any) => ({ ...q, tipo_caso: 'QUEJA', titulo_asunto: q.descripcion })),
        ].sort((a, b) => b.created_at.localeCompare(a.created_at)));
      })
      .catch((err) => { setReportes([]); setError(err.message); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargarCasos();
  }, [carreraSeleccionada, filtroEstado, filtroTipo]);

  const handleBuscarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    cargarCasos();
  };

  const formatearFechaLimite = (fechaStr?: string) => {
    if (!fechaStr) return 'Sin fecha límite';
    try {
      const d = new Date(fechaStr);
      const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
      const dia = String(d.getDate()).padStart(2, '0');
      const mes = meses[d.getMonth()];
      const horas = String(d.getHours()).padStart(2, '0');
      const mins = String(d.getMinutes()).padStart(2, '0');
      return `${dia} ${mes} · ${horas}:${mins}`;
    } catch {
      return fechaStr;
    }
  };

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Título y Subtítulo Fiel a Pág 13 del PDF */}
      <div>
        <h1 className="text-3xl font-extrabold text-[#282521]">Casos</h1>
        <p className="text-sm text-[#6E6B65] mt-1">
          Reportes y quejas · Visibilidad limitada a {carreraSeleccionada?.nombre}
        </p>
      </div>

      {error && <p role="alert" className="p-4 bg-red-50 text-red-700 rounded-xl">{error}</p>}
      <button type="button" onClick={cargarCasos} disabled={loading} className="btn-secondary text-sm">Actualizar casos</button>

      {/* Barra de Filtros Fiel a Pág 13 */}
      <form onSubmit={handleBuscarSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Buscar */}
        <div className="md:col-span-6 space-y-1.5">
          <label className="block text-xs font-semibold text-[#282521]">Buscar</label>
          <div className="relative">
            <input
              type="text"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              placeholder="Folio, asunto o ubicación"
              className="input-uptx pl-10 text-sm"
            />
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5 pointer-events-none" />
          </div>
        </div>

        {/* Estado */}
        <div className="md:col-span-3 space-y-1.5">
          <label className="block text-xs font-semibold text-[#282521]">Estado</label>
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="select-uptx text-sm"
          >
            <option value="Todos los estados">Todos los estados</option>
            <option value="RECIBIDO">Recibido</option>
            <option value="EN_REVISION">En revisión</option>
            <option value="EN_ATENCION">En atención</option>
            <option value="RESUELTO">Resuelto</option>
            <option value="CERRADO">Cerrado</option>
          </select>
        </div>

        {/* Tipo */}
        <div className="md:col-span-3 space-y-1.5">
          <label className="block text-xs font-semibold text-[#282521]">Tipo</label>
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="select-uptx text-sm"
          >
            <option value="Todos los tipos">Todos los tipos</option>
            <option value="QUEJA">Queja institucional</option>
            <option value="EQUIPO_DANADO">Equipo dañado</option>
            <option value="MANTENIMIENTO">Mantenimiento</option>
            <option value="FALLA_ELECTRICA">Falla eléctrica</option>
            <option value="MOBILIARIO_DANADO">Mobiliario dañado</option>
          </select>
        </div>
      </form>

      {/* Tabla Fiel a Pág 13 del PDF */}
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
                    Cargando casos...
                  </td>
                </tr>
              ) : reportes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-[#6E6B65]">
                    No se encontraron casos registrados con esos filtros.
                  </td>
                </tr>
              ) : (
                reportes.map((r) => {
                  // Calcular si está fuera de plazo
                  const esVencido = r.estado !== 'RESUELTO' && r.fecha_limite && new Date(r.fecha_limite) < new Date();
                  const estadoBadge = esVencido ? 'FUERA_DE_PLAZO' : r.estado;

                  return (
                    <tr
                      key={r.id}
                      onClick={() => onNav('detalle-caso', { id: r.id, folio: r.folio, tipo_caso: r.tipo_caso })}
                      className="hover:bg-[#FAF8F5] cursor-pointer transition-colors"
                    >
                      <td className="py-4 px-6 font-mono font-bold text-[#282521]">
                        {r.folio}
                      </td>
                      <td className="py-4 px-6 font-bold text-[#282521]">
                        <span className="block text-xs font-medium text-[#6E6B65] mb-1">{r.tipo_caso === 'QUEJA' ? 'Queja institucional' : 'Reporte'}</span>
                        {r.titulo_asunto}
                      </td>
                      <td className="py-4 px-6">
                        <Badge estado={estadoBadge} />
                      </td>
                      <td className="py-4 px-6 text-[#6E6B65] font-medium">
                        {formatearFechaLimite(r.fecha_limite)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pie de tabla con botón "Abrir caso de ejemplo" Fiel a Pág 13 */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <span className="text-sm text-[#6E6B65]">
          {reportes.length} casos registrados
        </span>

        <button
          onClick={() => {
            const ejemplo = reportes.find((r) => r.folio.includes('K7Q9')) || reportes[0];
            if (ejemplo) onNav('detalle-caso', { id: ejemplo.id, folio: ejemplo.folio });
          }}
          className="btn-primary text-sm font-semibold w-full sm:w-auto"
        >
          <span>Abrir caso de ejemplo</span>
        </button>
      </div>
    </div>
  );
};
