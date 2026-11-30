import React, { useState, useEffect } from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { Ubicacion, InventarioItem } from '../../types';
import { ArrowLeft, ArrowRight, PackagePlus, Plus, Trash2, AlertCircle } from 'lucide-react';

interface FormSolicitudProps {
  onNav: (view: string, data?: any) => void;
}

export const FormSolicitudView: React.FC<FormSolicitudProps> = ({ onNav }) => {
  const { carreraSeleccionada } = useCarrera();

  const [solicitanteNombre, setSolicitanteNombre] = useState('');
  const [solicitanteEmail, setSolicitanteEmail] = useState('');
  const [solicitanteTipo, setSolicitanteTipo] = useState('DOCENTE');
  const [tipoSolicitud, setTipoSolicitud] = useState('MATERIAL');
  const [ubicacionId, setUbicacionId] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [itemsPedidos, setItemsPedidos] = useState<{ inventario_id: string; cantidad: number }[]>([]);

  const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
  const [materialesDisponibles, setMaterialesDisponibles] = useState<InventarioItem[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!carreraSeleccionada) return;

    fetch(`/api/public/ubicaciones?carrera_id=${carreraSeleccionada.id}`)
      .then((r) => r.json())
      .then((data) => {
        setUbicaciones(data);
        if (data.length > 0) setUbicacionId(data[0].id);
      });

    // Cargar inventario solicitante (materiales y consumibles)
    fetch(`/api/public/inventario/catalogo?carrera_id=${carreraSeleccionada.id}`)
      .then((r) => r.json())
      .then((data: InventarioItem[]) => {
        setMaterialesDisponibles(data);
        if (data.length > 0) {
          // Agregar primer item por defecto
          setItemsPedidos([{ inventario_id: data[0].id, cantidad: 1 }]);
        }
      });
  }, [carreraSeleccionada]);

  const handleAddItem = () => {
    if (materialesDisponibles.length > 0) {
      setItemsPedidos([...itemsPedidos, { inventario_id: materialesDisponibles[0].id, cantidad: 1 }]);
    }
  };

  const handleRemoveItem = (index: number) => {
    setItemsPedidos(itemsPedidos.filter((_, i) => i !== index));
  };

  const handleUpdateItem = (index: number, field: 'inventario_id' | 'cantidad', val: any) => {
    const updated = [...itemsPedidos];
    updated[index] = { ...updated[index], [field]: val };
    setItemsPedidos(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!solicitanteNombre.trim()) {
      setErrorMsg('El nombre del solicitante es requerido.');
      return;
    }
    if (!ubicacionId) {
      setErrorMsg('Selecciona la ubicación donde se utilizará el material.');
      return;
    }
    if (!descripcion.trim()) {
      setErrorMsg('Por favor describe el objetivo o justificación de la solicitud.');
      return;
    }

    const ubicacionObj = ubicaciones.find((u) => u.id === ubicacionId);

    const dataSolicitud = {
      tipo_caso: 'SOLICITUD',
      carrera_id: carreraSeleccionada?.id,
      carrera_nombre: carreraSeleccionada?.nombre,
      tipo_solicitud: tipoSolicitud,
      solicitante_nombre: solicitanteNombre.trim(),
      solicitante_email: solicitanteEmail.trim(),
      solicitante_tipo: solicitanteTipo,
      ubicacion_id: ubicacionId,
      ubicacion_nombre: ubicacionObj?.nombre,
      descripcion: descripcion.trim(),
      items: itemsPedidos,
      items_resumen: itemsPedidos.map((ip) => {
        const mat = materialesDisponibles.find((m) => m.id === ip.inventario_id);
        return `${ip.cantidad}x ${mat ? mat.nombre : 'Ítem'}`;
      }),
    };

    onNav('revision-caso', dataSolicitud);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="text-xs font-bold text-[#2563EB] tracking-widest uppercase mb-2">
        02 / Solicitud de material o equipo
      </div>

      <h1 className="text-3xl sm:text-4xl font-extrabold text-[#282521] mb-2">
        Requerimiento de insumos
      </h1>
      <p className="text-sm sm:text-base text-[#6E6B65] mb-8">
        El personal de inventario validará la disponibilidad en almacén para preparar tu entrega.
      </p>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card-uptx bg-white p-6 sm:p-8 space-y-6">
          {/* Datos del Solicitante */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#282521] mb-1.5">Nombre solicitante *</label>
              <input
                type="text"
                value={solicitanteNombre}
                onChange={(e) => setSolicitanteNombre(e.target.value)}
                placeholder="Ej: Juan Pérez"
                required
                className="input-uptx text-sm"
              />
            </div>
            <div>
              <label htmlFor="solicitud-email" className="block text-xs font-semibold text-[#282521] mb-1.5">
                {solicitanteTipo === 'DOCENTE' ? 'Correo institucional' : 'Correo personal'}
              </label>
              <input
                id="solicitud-email"
                type="email"
                autoComplete="email"
                value={solicitanteEmail}
                onChange={(e) => setSolicitanteEmail(e.target.value)}
                placeholder={solicitanteTipo === 'DOCENTE' ? 'juan.perez@uptlax.edu.mx' : 'juan.perez@gmail.com'}
                className="input-uptx text-sm"
              />
            </div>
            <div>
              <label htmlFor="solicitud-rol" className="block text-xs font-semibold text-[#282521] mb-1.5">Rol en universidad</label>
              <select
                id="solicitud-rol"
                value={solicitanteTipo}
                onChange={(e) => setSolicitanteTipo(e.target.value)}
                className="select-uptx text-sm"
              >
                <option value="DOCENTE">Docente</option>
                <option value="ESTUDIANTE">Estudiante</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#282521] mb-1.5">Tipo de solicitud *</label>
              <select
                value={tipoSolicitud}
                onChange={(e) => setTipoSolicitud(e.target.value)}
                className="select-uptx text-sm"
              >
                <option value="MATERIAL">Material / Consumible</option>
                <option value="EQUIPO">Préstamo de equipo</option>
                <option value="MOBILIARIO">Mobiliario adicional</option>
                <option value="REPOSICION">Reposición de insumo dañado</option>
                <option value="MANTENIMIENTO">Mantenimiento preventivo</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#282521] mb-1.5">Ubicación de destino *</label>
              <select
                value={ubicacionId}
                onChange={(e) => setUbicacionId(e.target.value)}
                required
                className="select-uptx text-sm"
              >
                {ubicaciones.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selector de Materiales del Inventario Real */}
          <div className="pt-4 border-t border-[#E3DED5] space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-[#282521]">
                Ítems de inventario solicitados
              </label>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-xs font-semibold text-[#A7250D] hover:text-[#8B1F0B] flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar otro ítem</span>
              </button>
            </div>

            {itemsPedidos.map((item, index) => (
              <div key={index} className="flex items-center gap-3 bg-[#FAF8F5] p-3 rounded-[10px] border border-[#E3DED5]">
                <div className="flex-1">
                  <select
                    value={item.inventario_id}
                    onChange={(e) => handleUpdateItem(index, 'inventario_id', e.target.value)}
                    className="w-full bg-white border border-[#E3DED5] rounded-[8px] p-2 text-sm text-[#282521]"
                  >
                    {materialesDisponibles.map((mat) => (
                      <option key={mat.id} value={mat.id}>
                        {mat.codigo_patrimonial} · {mat.nombre} (Stock disp: {mat.stock_actual})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-24">
                  <input
                    type="number"
                    min={1}
                    value={item.cantidad}
                    onChange={(e) => handleUpdateItem(index, 'cantidad', Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-white border border-[#E3DED5] rounded-[8px] p-2 text-sm text-[#282521] text-center"
                  />
                </div>
                {itemsPedidos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(index)}
                    className="text-red-600 hover:text-red-800 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Justificación / Descripción */}
          <div>
            <label className="block text-xs font-semibold text-[#282521] mb-1.5">
              Justificación / Práctica académica *
            </label>
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej: Necesito 5 cables HDMI para la práctica del laboratorio 2 en la materia de Redes."
              required
              rows={3}
              className="w-full p-3 bg-white border border-[#E3DED5] rounded-[10px] text-sm text-[#282521]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNav('crear-selector')}
            className="btn-secondary text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Atrás</span>
          </button>

          <button
            type="submit"
            className="btn-primary text-sm font-semibold"
          >
            <span>Revisar solicitud</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
