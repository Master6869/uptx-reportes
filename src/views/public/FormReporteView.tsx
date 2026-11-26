import React, { useState, useEffect } from 'react';
import { useCarrera } from '../../context/CarreraContext';
import { Ubicacion, InventarioItem } from '../../types';
import { ArrowLeft, ArrowRight, ShieldCheck, Upload, AlertCircle } from 'lucide-react';

interface FormReporteProps {
  initialData?: any;
  onNav: (view: string, data?: any) => void;
}

export const FormReporteView: React.FC<FormReporteProps> = ({ initialData, onNav }) => {
  const { carreraSeleccionada } = useCarrera();

  const [tipoReporte, setTipoReporte] = useState(initialData?.tipo_reporte || 'EQUIPO_DANADO');
  const [ubicacionId, setUbicacionId] = useState(initialData?.ubicacion_id || '');
  const [inventarioId, setInventarioId] = useState(initialData?.inventario_id || '');
  const [descripcion, setDescripcion] = useState(initialData?.descripcion || '');
  const [esAnonimo, setEsAnonimo] = useState(initialData?.es_anonimo ?? true);
  const [contactoNombre, setContactoNombre] = useState(initialData?.contacto_nombre || '');
  const [contactoEmail, setContactoEmail] = useState(initialData?.contacto_email || '');
  const [evidenciaUrl, setEvidenciaUrl] = useState(initialData?.evidencia_url || '');

  const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
  const [catalogoInventario, setCatalogoInventario] = useState<InventarioItem[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!carreraSeleccionada) return;

    // Cargar ubicaciones de la carrera
    fetch(`/api/public/ubicaciones?carrera_id=${carreraSeleccionada.id}`)
      .then((r) => r.json())
      .then((data) => {
        setUbicaciones(data);
        if (data.length > 0 && !ubicacionId) {
          // Seleccionar laboratorio 2 por defecto si existe (como en el prototipo)
          const lab2 = data.find((u: Ubicacion) => u.nombre.includes('Laboratorio de cómputo 2') || u.nombre.includes('Laboratorio 2'));
          setUbicacionId(lab2 ? lab2.id : data[0].id);
        }
      });

    // Cargar catálogo de inventario reportable
    fetch(`/api/public/inventario/catalogo?carrera_id=${carreraSeleccionada.id}`)
      .then((r) => r.json())
      .then((data) => {
        setCatalogoInventario(data);
        if (data.length > 0 && !inventarioId && initialData?.tipo_reporte === 'EQUIPO_DANADO') {
          const proy = data.find((i: InventarioItem) => i.codigo_patrimonial === 'EQ-014');
          if (proy) setInventarioId(proy.id);
        }
      });
  }, [carreraSeleccionada]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!ubicacionId) {
      setErrorMsg('Debes seleccionar una ubicación.');
      return;
    }
    if (!descripcion.trim()) {
      setErrorMsg('La descripción de lo ocurrido es obligatoria.');
      return;
    }

    const ubicacionObj = ubicaciones.find((u) => u.id === ubicacionId);
    const inventarioObj = catalogoInventario.find((i) => i.id === inventarioId);

    const dataReporte = {
      tipo_caso: 'REPORTE',
      carrera_id: carreraSeleccionada?.id,
      carrera_nombre: carreraSeleccionada?.nombre,
      tipo_reporte: tipoReporte,
      tipo_reporte_label: tipoReporte === 'EQUIPO_DANADO' ? 'Equipo dañado' : 'Mantenimiento de instalaciones',
      ubicacion_id: ubicacionId,
      ubicacion_nombre: ubicacionObj?.nombre || 'Ubicación seleccionada',
      inventario_id: inventarioId || null,
      inventario_label: inventarioObj ? `${inventarioObj.codigo_patrimonial} · ${inventarioObj.nombre}` : null,
      descripcion: descripcion.trim(),
      es_anonimo: esAnonimo,
      contacto_nombre: esAnonimo ? null : contactoNombre,
      contacto_email: esAnonimo ? null : contactoEmail,
      evidencia_url: evidenciaUrl,
    };

    onNav('revision-caso', dataReporte);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Paso 02 / Detalles */}
      <div className="text-xs font-bold text-[#A7250D] tracking-widest uppercase mb-2">
        02 / Detalles
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#282521]">
          Cuéntanos qué sucedió
        </h1>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold self-start sm:self-auto">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>{esAnonimo ? 'Reporte anónimo' : 'Con datos de contacto'}</span>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Columna Izquierda: Formulario Principal */}
        <div className="lg:col-span-7 space-y-6">
          <div className="card-uptx bg-white p-6 space-y-5">
            {/* Tipo de Reporte */}
            <div>
              <label className="block text-sm font-semibold text-[#282521] mb-2">
                Tipo de reporte *
              </label>
              <select
                value={tipoReporte}
                onChange={(e) => setTipoReporte(e.target.value)}
                className="select-uptx"
              >
                <option value="EQUIPO_DANADO">Equipo dañado</option>
                <option value="MANTENIMIENTO">Mantenimiento de instalaciones</option>
                <option value="FALLA_ELECTRICA">Falla eléctrica / Iluminación</option>
                <option value="FALLA_RED">Falla de conexión o red</option>
                <option value="MOBILIARIO_DANADO">Mobiliario dañado</option>
                <option value="OTRO">Otro problema</option>
              </select>
            </div>

            {/* Ubicación */}
            <div>
              <label className="block text-sm font-semibold text-[#282521] mb-2">
                Ubicación *
              </label>
              <select
                value={ubicacionId}
                onChange={(e) => setUbicacionId(e.target.value)}
                required
                className="select-uptx"
              >
                <option value="">Selecciona aula o laboratorio...</option>
                {ubicaciones.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre} {u.edificio ? `(${u.edificio})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Objeto de Inventario (Opcional) */}
            <div>
              <label className="block text-sm font-semibold text-[#282521] mb-2">
                Equipo o mobiliario relacionado (opcional)
              </label>
              <select
                value={inventarioId}
                onChange={(e) => setInventarioId(e.target.value)}
                className="select-uptx"
              >
                <option value="">Ninguno en específico</option>
                {catalogoInventario.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.codigo_patrimonial} · {item.nombre} ({item.condicion})
                  </option>
                ))}
              </select>
              <p className="text-xs text-[#6E6B65] mt-1.5">
                Vincular el bien ayuda al personal técnico a acceder al historial del objeto de inmediato.
              </p>
            </div>

            {/* Descripción */}
            <div>
              <label className="block text-sm font-semibold text-[#282521] mb-2">
                Descripción *
              </label>
              <textarea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="El proyector no enciende al conectarlo."
                required
                rows={4}
                className="w-full p-4 bg-white border border-[#E3DED5] rounded-[10px] text-[#282521] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#A7250D] text-sm"
              />
            </div>

            {/* Toggle de anonimato */}
            <div className="pt-2 border-t border-[#E3DED5]">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!esAnonimo}
                  onChange={(e) => setEsAnonimo(!e.target.checked)}
                  className="w-4 h-4 text-[#A7250D] rounded focus:ring-[#A7250D]"
                />
                <span className="text-sm text-[#282521] font-medium">
                  Deseo proporcionar mis datos de contacto para recibir actualizaciones directas
                </span>
              </label>

              {!esAnonimo && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#282521] mb-1">Nombre completo</label>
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

            <div className="text-xs text-[#6E6B65]">
              * Campos obligatorios.
            </div>
          </div>

          {/* Botones de Navegación */}
          <div className="flex items-center justify-between pt-2">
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
              <span>Revisar reporte</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Columna Derecha: Evidencia Opcional Fiel al Prototipo */}
        <div className="lg:col-span-5 space-y-6">
          <div className="card-uptx bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#282521]">Evidencia opcional</h2>

            <div className="p-6 border-2 border-dashed border-[#E3DED5] rounded-[12px] bg-[#FAF8F5] text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-full bg-white flex items-center justify-center text-[#A7250D] shadow-sm">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    const mockUrl = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=500';
                    setEvidenciaUrl(mockUrl);
                    alert('Imagen de evidencia adjuntada correctamente.');
                  }}
                  className="px-4 py-2 bg-white border border-[#E3DED5] text-xs font-semibold text-[#282521] rounded-[8px] hover:bg-gray-50 shadow-sm"
                >
                  Adjuntar imagen
                </button>
                <p className="text-xs text-[#6E6B65] mt-2">
                  JPG o PNG · hasta 5 MB.
                </p>
              </div>
            </div>

            {evidenciaUrl && (
              <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-[8px] text-xs text-emerald-800 flex items-center justify-between">
                <span>✓ Imagen cargada para validación</span>
                <button
                  type="button"
                  onClick={() => setEvidenciaUrl('')}
                  className="text-red-600 font-bold ml-2"
                >
                  ✕
                </button>
              </div>
            )}

            <div className="space-y-3 text-xs text-[#6E6B65] pt-2">
              <p>
                <strong>Evita rostros, matrículas u otros datos personales.</strong> La plataforma institucional retira metadatos de las imágenes enviadas.
              </p>
              <p>
                Antes de enviar podrás revisar y corregir toda la información en el siguiente paso.
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
