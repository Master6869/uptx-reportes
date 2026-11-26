import React, { useState, useEffect } from 'react';
import { Badge } from '../../components/common/Badge';
import { ArrowLeft, RefreshCw, History, ArrowLeftRight } from 'lucide-react';

interface FichaObjetoProps {
  id?: string;
  codigo?: string;
  onNav: (tab: string, extraData?: any) => void;
}

export const FichaObjetoView: React.FC<FichaObjetoProps> = ({ id, codigo, onNav }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [vistaKardex, setVistaKardex] = useState(false);

  const identifier = id || codigo || 'inv-eq-014';

  const cargarFicha = () => {
    setLoading(true);
    fetch(`/api/inventario/${encodeURIComponent(identifier)}`, {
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
    cargarFicha();
  }, [identifier]);

  if (loading) {
    return (
      <div className="py-24 text-center">
        <RefreshCw className="w-8 h-8 animate-spin text-[#A7250D] mx-auto mb-2" />
        <p className="text-sm text-[#6E6B65]">Cargando ficha patrimonial...</p>
      </div>
    );
  }

  if (!data || !data.item) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-base text-[#6E6B65]">No se encontró el activo solicitado.</p>
        <button onClick={() => onNav('inventario')} className="btn-primary">
          Volver al inventario
        </button>
      </div>
    );
  }

  const { item, historial_fallas, movimientos } = data;

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Encabezado Fiel a Pág 17 del PDF */}
      <div>
        <h1 className="text-3xl font-extrabold text-[#282521]">Ficha del objeto</h1>
        <p className="text-sm text-[#6E6B65] mt-1">
          Datos de demostración · Visibilidad limitada a {item.carrera_nombre}
        </p>
      </div>

      {/* Título de Objeto y Condición */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#282521]">
          {item.codigo_patrimonial} / {item.nombre}
        </h2>
        <div>
          <Badge estado={item.condicion} />
        </div>
      </div>

      {/* Tarjeta de Atributos Fiel a Pág 17 del PDF */}
      <div className="card-uptx bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <span className="text-xs font-semibold text-[#6E6B65] uppercase block mb-1">
              Ubicación
            </span>
            <p className="text-base font-bold text-[#282521]">
              {item.ubicacion_nombre}
            </p>
          </div>

          <div>
            <span className="text-xs font-semibold text-[#6E6B65] uppercase block mb-1">
              Categoría
            </span>
            <p className="text-base font-bold text-[#282521]">
              {item.categoria_nombre}
            </p>
          </div>

          <div>
            <span className="text-xs font-semibold text-[#6E6B65] uppercase block mb-1">
              Carrera
            </span>
            <p className="text-base font-bold text-[#282521]">
              {item.carrera_nombre}
            </p>
          </div>
        </div>

        {item.marca_modelo && (
          <div className="mt-6 pt-6 border-t border-[#E3DED5] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#6E6B65]">
            <div><strong>Modelo / Marca:</strong> {item.marca_modelo}</div>
            <div><strong>Stock disponible:</strong> {item.stock_actual} {item.unidad_medida}</div>
          </div>
        )}
      </div>

      {/* Sección "Historial de fallas y mantenimiento" Fiel a Pág 17 */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-[#282521]">
            Historial de fallas y mantenimiento
          </h3>
          <button
            onClick={() => setVistaKardex(!vistaKardex)}
            className="text-xs font-semibold text-[#A7250D] hover:underline flex items-center gap-1"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{vistaKardex ? 'Ver fallas y reparaciones' : 'Ver movimientos Kardex'}</span>
          </button>
        </div>

        {!vistaKardex ? (
          <div className="space-y-3">
            {historial_fallas && historial_fallas.length > 0 ? (
              historial_fallas.map((hf: any, idx: number) => (
                <div
                  key={hf.mantenimiento_id || idx}
                  className="card-uptx bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#E3DED5]"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
                    <span className="text-sm font-semibold text-[#6E6B65] shrink-0 font-mono">
                      {hf.created_at?.substring(0, 10) || '03 oct 2026'}
                    </span>
                    <span className="text-base font-bold text-[#282521]">
                      {hf.descripcion || 'Mantenimiento técnico'}
                    </span>
                  </div>

                  <div>
                    <Badge estado={hf.estado} />
                  </div>
                </div>
              ))
            ) : (
              <div className="card-uptx bg-white p-6 text-center text-sm text-[#6E6B65]">
                Este equipo no registra fallas ni intervenciones previas.
              </div>
            )}
          </div>
        ) : (
          /* Vista de Kardex de movimientos */
          <div className="card-uptx bg-white p-0 overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#E3DED5] text-xs font-bold text-[#6E6B65] uppercase">
                <tr>
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Movimiento</th>
                  <th className="py-3 px-4">Cantidad</th>
                  <th className="py-3 px-4">Prev / Post</th>
                  <th className="py-3 px-4">Motivo / Folio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3DED5] text-xs">
                {movimientos && movimientos.length > 0 ? (
                  movimientos.map((m: any) => (
                    <tr key={m.id}>
                      <td className="py-3 px-4 font-mono text-[#6E6B65]">{m.created_at?.substring(0, 16)}</td>
                      <td className="py-3 px-4 font-bold text-[#282521]">{m.tipo_movimiento}</td>
                      <td className="py-3 px-4 font-bold">{m.cantidad}</td>
                      <td className="py-3 px-4 font-mono">{m.stock_anterior} → {m.stock_posterior}</td>
                      <td className="py-3 px-4 text-[#6E6B65]">{m.motivo} ({m.referencia_folio || 'S/F'})</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#6E6B65]">
                      Sin movimientos registrados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Botón Volver Fiel a Pág 17 */}
      <div className="pt-4">
        <button
          onClick={() => onNav('inventario')}
          className="btn-secondary text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al inventario</span>
        </button>
      </div>
    </div>
  );
};
