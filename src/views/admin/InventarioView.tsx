import React, { useState, useEffect } from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { Ubicacion } from '../../types';
import { Badge } from '../../components/common/Badge';
import { Search, RefreshCw, Plus, ArrowLeftRight } from 'lucide-react';

interface InventarioProps {
  onNav: (tab: string, extraData?: any) => void;
}

export const InventarioView: React.FC<InventarioProps> = ({ onNav }) => {
  const { carreraSeleccionada } = useCarrera();

  const [buscar, setBuscar] = useState('');
  const [filtroCondicion, setFiltroCondicion] = useState('Todas las condiciones');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modales
  const [modalNuevoItem, setModalNuevoItem] = useState(false);
  const [modalMovimiento, setModalMovimiento] = useState(false);

  // Form states para nuevo item
  const [nuevoCodigo, setNuevoCodigo] = useState('');
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoTipo, setNuevoTipo] = useState('EQUIPO');
  const [nuevoStock, setNuevoStock] = useState(1);
  const [nuevoStockMin, setNuevoStockMin] = useState(0);
  const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
  const [nuevaUbicacion, setNuevaUbicacion] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setNuevaUbicacion('');
    setUbicaciones([]);
    if (!carreraSeleccionada) return;
    fetch(`/api/public/ubicaciones?carrera_id=${carreraSeleccionada.id}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('No se pudieron cargar las ubicaciones');
        return res.json();
      })
      .then((data: Ubicacion[]) => setUbicaciones(data))
      .catch((error) => { if (error.name !== 'AbortError') console.error(error); });
    return () => controller.abort();
  }, [carreraSeleccionada]);

  // Form states para movimiento
  const [movItemId, setMovItemId] = useState('');
  const [movTipo, setMovTipo] = useState('ENTRADA');
  const [movCantidad, setMovCantidad] = useState(1);
  const [movMotivo, setMovMotivo] = useState('');

  const cargarInventario = () => {
    if (!carreraSeleccionada) return;
    setLoading(true);

    const params = new URLSearchParams();
    params.set('carrera_id', carreraSeleccionada.id);
    if (buscar) params.set('buscar', buscar);
    if (filtroCondicion !== 'Todas las condiciones') params.set('condicion', filtroCondicion);

    fetch(`/api/inventario?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('uptx_token')}`,
      },
    })
      .then((r) => r.json())
      .then((data) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargarInventario();
  }, [carreraSeleccionada, filtroCondicion]);

  const handleCrearItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoCodigo || !nuevoNombre || !nuevaUbicacion) return;

    try {
      const res = await fetch('/api/inventario', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('uptx_token')}`,
        },
        body: JSON.stringify({
          codigo_patrimonial: nuevoCodigo,
          nombre: nuevoNombre,
          tipo_activo: nuevoTipo,
          categoria_id: nuevoTipo === 'EQUIPO' ? 'cat-av' : nuevoTipo === 'MOBILIARIO' ? 'cat-mob' : 'cat-mat',
          carrera_id: carreraSeleccionada?.id,
          ubicacion_id: nuevaUbicacion,
          stock_inicial: Number(nuevoStock),
          stock_minimo: Number(nuevoStockMin),
        }),
      });

      if (res.ok) {
        setModalNuevoItem(false);
        setNuevoCodigo('');
        setNuevoNombre('');
        setNuevaUbicacion('');
        cargarInventario();
      } else {
        const error = await res.json();
        alert(error.error || 'No se pudo registrar el activo');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegistrarMovimiento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movItemId || !movMotivo) return;

    try {
      const res = await fetch(`/api/inventario/${movItemId}/movimiento`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('uptx_token')}`,
        },
        body: JSON.stringify({
          tipo_movimiento: movTipo,
          cantidad: Number(movCantidad),
          motivo: movMotivo,
        }),
      });

      if (res.ok) {
        setModalMovimiento(false);
        setMovMotivo('');
        cargarInventario();
      } else {
        const errJson = await res.json();
        alert(errJson.error || 'Error en movimiento');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Encabezado Fiel a Pág 16 del PDF */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#282521]">Inventario</h1>
          <p className="text-sm text-[#6E6B65] mt-1">
            Datos de demostración · Visibilidad limitada a {carreraSeleccionada?.nombre}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setModalMovimiento(true)}
            className="btn-secondary text-xs font-semibold"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Kardex / Movimiento</span>
          </button>
          <button
            onClick={() => setModalNuevoItem(true)}
            className="btn-primary text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo activo</span>
          </button>
        </div>
      </div>

      {/* Filtros Fiel a Pág 16 del PDF */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-8 space-y-1.5">
          <label className="block text-xs font-semibold text-[#282521]">Buscar objeto</label>
          <div className="relative">
            <input
              type="text"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && cargarInventario()}
              placeholder="Identificador, nombre o ubicación"
              className="input-uptx pl-10 text-sm"
            />
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5 pointer-events-none" />
          </div>
        </div>

        <div className="md:col-span-4 space-y-1.5">
          <label className="block text-xs font-semibold text-[#282521]">Condición</label>
          <select
            value={filtroCondicion}
            onChange={(e) => setFiltroCondicion(e.target.value)}
            className="select-uptx text-sm"
          >
            <option value="Todas las condiciones">Todas las condiciones</option>
            <option value="OPERATIVO">Operativo</option>
            <option value="EN_REPARACION">En reparación</option>
            <option value="CON_DANO">Con daño</option>
            <option value="DE_BAJA">De baja</option>
          </select>
        </div>
      </div>

      {/* Tabla Fiel a Pág 16 del PDF */}
      <div className="card-uptx bg-white p-0 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F5] border-b border-[#E3DED5] text-xs font-bold text-[#6E6B65] uppercase">
              <tr>
                <th className="py-4 px-6">Objeto</th>
                <th className="py-4 px-6">Ubicación</th>
                <th className="py-4 px-6">Condición</th>
                <th className="py-4 px-6">Stock actual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3DED5]">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-[#6E6B65]">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#A7250D] mb-2" />
                    Cargando catálogo...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-[#6E6B65]">
                    No se encontraron activos registrados con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                items.map((it) => (
                  <tr
                    key={it.id}
                    onClick={() => onNav('ficha-objeto', { id: it.id, codigo: it.codigo_patrimonial })}
                    className="hover:bg-[#FAF8F5] cursor-pointer transition-colors"
                  >
                    <td className="py-4 px-6">
                      <div className="text-xs font-bold text-[#6E6B65] font-mono">
                        {it.codigo_patrimonial}
                      </div>
                      <div className="text-base font-bold text-[#282521] mt-0.5">
                        {it.nombre}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-[#282521] font-medium">
                      {it.ubicacion_nombre}
                    </td>
                    <td className="py-4 px-6">
                      <Badge estado={it.condicion} />
                    </td>
                    <td className="py-4 px-6 font-semibold text-[#282521]">
                      {it.stock_actual} {it.unidad_medida}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Botón Destacado Fiel a Pág 16 del PDF */}
      <div className="flex justify-end pt-2">
        <button
          onClick={() => {
            const proyector = items.find((i) => i.codigo_patrimonial === 'EQ-014') || items[0];
            if (proyector) onNav('ficha-objeto', { id: proyector.id, codigo: proyector.codigo_patrimonial });
          }}
          className="btn-primary text-sm font-semibold w-full sm:w-auto"
        >
          <span>Abrir ficha del proyector</span>
        </button>
      </div>

      {/* Modal Nuevo Activo */}
      {modalNuevoItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="card-uptx bg-white max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#282521]">Registrar nuevo activo patrimonial</h3>
            <form onSubmit={handleCrearItem} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#282521]">Código patrimonial *</label>
                <input
                  type="text"
                  value={nuevoCodigo}
                  onChange={(e) => setNuevoCodigo(e.target.value)}
                  placeholder="Ej: EQ-045 o MAT-HDMI-02"
                  required
                  className="input-uptx text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#282521]">Nombre del bien *</label>
                <input
                  type="text"
                  value={nuevoNombre}
                  onChange={(e) => setNuevoNombre(e.target.value)}
                  placeholder="Ej: Proyector Epson X50"
                  required
                  className="input-uptx text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#282521]">Tipo de activo</label>
                <select
                  value={nuevoTipo}
                  onChange={(e) => setNuevoTipo(e.target.value)}
                  className="select-uptx text-sm"
                >
                  <option value="EQUIPO">Equipo tecnológico</option>
                  <option value="MOBILIARIO">Mobiliario de aula/laboratorio</option>
                  <option value="MATERIAL">Material / Conector</option>
                  <option value="CONSUMIBLE">Consumible</option>
                </select>
              </div>
              <div>
                <label htmlFor="activo-ubicacion" className="block text-xs font-semibold text-[#282521]">Ubicación *</label>
                <select id="activo-ubicacion" value={nuevaUbicacion} onChange={(e) => setNuevaUbicacion(e.target.value)} required className="select-uptx text-sm">
                  <option value="">Selecciona una ubicación</option>
                  {ubicaciones.map((ubicacion) => <option key={ubicacion.id} value={ubicacion.id}>{ubicacion.nombre}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#282521]">Stock inicial</label>
                  <input
                    type="number"
                    min={0}
                    value={nuevoStock}
                    onChange={(e) => setNuevoStock(parseInt(e.target.value) || 0)}
                    className="input-uptx text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#282521]">Stock mínimo</label>
                  <input
                    type="number"
                    min={0}
                    value={nuevoStockMin}
                    onChange={(e) => setNuevoStockMin(parseInt(e.target.value) || 0)}
                    className="input-uptx text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalNuevoItem(false)}
                  className="btn-secondary text-xs"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary text-xs">
                  Guardar activo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Registrar Movimiento Kardex */}
      {modalMovimiento && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="card-uptx bg-white max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#282521]">Registrar movimiento en Kardex</h3>
            <p className="text-xs text-[#6E6B65]">
              Todo movimiento queda registrado de forma inmutable con existencias previa y posterior.
            </p>
            <form onSubmit={handleRegistrarMovimiento} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#282521]">Activo *</label>
                <select
                  value={movItemId}
                  onChange={(e) => setMovItemId(e.target.value)}
                  required
                  className="select-uptx text-sm"
                >
                  <option value="">Selecciona un activo...</option>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.codigo_patrimonial} · {i.nombre} (Stock: {i.stock_actual})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#282521]">Tipo movimiento</label>
                  <select
                    value={movTipo}
                    onChange={(e) => setMovTipo(e.target.value)}
                    className="select-uptx text-sm"
                  >
                    <option value="ENTRADA">Entrada / Compra</option>
                    <option value="SALIDA">Salida / Préstamo</option>
                    <option value="AJUSTE">Ajuste de inventario</option>
                    <option value="BAJA">Baja técnica</option>
                    <option value="DEVOLUCION">Devolución</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#282521]">Cantidad</label>
                  <input
                    type="number"
                    min={1}
                    value={movCantidad}
                    onChange={(e) => setMovCantidad(parseInt(e.target.value) || 1)}
                    className="input-uptx text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#282521]">Motivo o Justificación *</label>
                <textarea
                  value={movMotivo}
                  onChange={(e) => setMovMotivo(e.target.value)}
                  placeholder="Ej: Reabastecimiento de cables HDMI para semestre 2026-B"
                  required
                  rows={2}
                  className="w-full p-2.5 bg-white border border-[#E3DED5] rounded-[8px] text-sm text-[#282521]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalMovimiento(false)}
                  className="btn-secondary text-xs"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary text-xs">
                  Procesar movimiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
