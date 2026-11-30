import React, { useState, useEffect } from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { Ubicacion } from '../../types';
import { ArrowLeft, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';

interface FormQuejaProps {
  onNav: (view: string, data?: any) => void;
}

export const FormQuejaView: React.FC<FormQuejaProps> = ({ onNav }) => {
  const { carreraSeleccionada } = useCarrera();

  const [categoria, setCategoria] = useState('SERVICIO');
  const [ubicacionId, setUbicacionId] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [esAnonimo, setEsAnonimo] = useState(true);
  const [contactoNombre, setContactoNombre] = useState('');
  const [contactoEmail, setContactoEmail] = useState('');

  const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setUbicacionId('');
    if (!carreraSeleccionada) return;
    fetch(`/api/public/ubicaciones?carrera_id=${carreraSeleccionada.id}`)
      .then((r) => r.json())
      .then((data: Ubicacion[]) => setUbicaciones(data));
  }, [carreraSeleccionada]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descripcion.trim()) {
      setErrorMsg('Debes describir la situación de la queja.');
      return;
    }

    const ubicacionObj = ubicaciones.find((u) => u.id === ubicacionId);

    const dataQueja = {
      tipo_caso: 'QUEJA',
      carrera_id: carreraSeleccionada?.id,
      carrera_nombre: carreraSeleccionada?.nombre,
      categoria,
      ubicacion_id: ubicacionId || null,
      ubicacion_nombre: ubicacionObj?.nombre || 'General',
      descripcion: descripcion.trim(),
      es_anonimo: esAnonimo,
      contacto_nombre: esAnonimo ? null : contactoNombre,
      contacto_email: esAnonimo ? null : contactoEmail,
    };

    onNav('revision-caso', dataQueja);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="text-xs font-bold text-[#C39D55] tracking-widest uppercase mb-2">
        02 / Queja de servicio o atención
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#282521]">
          Presentar una queja institucional
        </h1>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold self-start sm:self-auto">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>{esAnonimo ? 'Queja anónima' : 'Con datos de contacto'}</span>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card-uptx bg-white p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#282521] mb-1.5">Categoría de la queja *</label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="select-uptx text-sm"
              >
                <option value="SERVICIO">Atención y Servicio al usuario</option>
                <option value="INSTALACION">Condición de instalaciones o aulas</option>
                <option value="HORARIOS">Horarios y apertura de laboratorios</option>
                <option value="OTRO">Otra inconformidad</option>
              </select>
            </div>

            <div>
              <label htmlFor="queja-ubicacion" className="block text-xs font-semibold text-[#282521] mb-1.5">Ubicación relacionada (opcional)</label>
              <select
                id="queja-ubicacion"
                value={ubicacionId}
                onChange={(e) => setUbicacionId(e.target.value)}
                className="select-uptx text-sm"
              >
                <option value="">No aplica / General</option>
                {ubicaciones.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#282521] mb-1.5">
              Descripción clara de la inconformidad *
            </label>
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Describe lo sucedido, fechas aproximadas y personal involucrado si aplica de forma respetuosa."
              required
              rows={4}
              className="w-full p-3 bg-white border border-[#E3DED5] rounded-[10px] text-sm text-[#282521]"
            />
          </div>

          <div className="pt-2 border-t border-[#E3DED5]">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={!esAnonimo}
                onChange={(e) => setEsAnonimo(!e.target.checked)}
                className="w-4 h-4 text-[#A7250D] rounded focus:ring-[#A7250D]"
              />
              <span className="text-sm text-[#282521] font-medium">
                Deseo proporcionar mis datos para que el área de coordinación me contacte
              </span>
            </label>

            {!esAnonimo && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-[#282521] mb-1">Nombre</label>
                  <input
                    type="text"
                    value={contactoNombre}
                    onChange={(e) => setContactoNombre(e.target.value)}
                    placeholder="Tu nombre"
                    className="input-uptx text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#282521] mb-1">Correo electrónico</label>
                  <input
                    type="email"
                    value={contactoEmail}
                    onChange={(e) => setContactoEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="input-uptx text-sm"
                  />
                </div>
              </div>
            )}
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
            <span>Revisar queja</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
