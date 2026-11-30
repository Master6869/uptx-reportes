import React, { useEffect, useState } from 'react';
import { Badge } from '../../components/common/Badge';

export const DetalleQuejaView: React.FC<{ id: string; onNav: (view: string) => void }> = ({ id, onNav }) => {
  const [queja, setQueja] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [estado, setEstado] = useState('RECIBIDA');
  const [respuesta, setRespuesta] = useState('');
  const [guardado, setGuardado] = useState(false);
  const headers = { Authorization: `Bearer ${localStorage.getItem('uptx_token')}`, 'Content-Type': 'application/json' };

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetch(`/api/quejas/${encodeURIComponent(id)}`, { headers, signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error('No se pudo cargar la queja.');
        return res.json();
      })
      .then((data) => { setQueja(data); setEstado(data.estado); setRespuesta(data.resolucion_texto || ''); })
      .catch((err) => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  const guardar = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true); setError(''); setGuardado(false);
    try {
      const res = await fetch(`/api/quejas/${encodeURIComponent(id)}/resolver`, {
        method: 'PATCH', headers, body: JSON.stringify({ estado, resolucion_texto: respuesta.trim() }),
      });
      if (!res.ok) throw new Error('No se pudo guardar la atención de la queja.');
      setQueja({ ...queja, estado, resolucion_texto: respuesta.trim() });
      setGuardado(true);
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  };

  return <div className="max-w-4xl space-y-6">
    <button className="btn-secondary" onClick={() => onNav('casos')}>Volver a casos</button>
    {error && <p role="alert" className="p-4 rounded-xl bg-red-50 text-red-700">{error}</p>}
    {loading ? <p>Cargando queja…</p> : queja && <>
      <div><p className="text-sm text-[#6E6B65]">Queja institucional · {queja.folio}</p><h1 className="text-3xl font-bold mt-2">Detalle de la queja</h1></div>
      <section className="card-uptx space-y-4">
        <Badge estado={queja.estado} />
        <dl className="grid sm:grid-cols-2 gap-4 text-sm">
          <div><dt className="text-[#6E6B65]">Carrera</dt><dd>{queja.carrera_nombre}</dd></div>
          <div><dt className="text-[#6E6B65]">Ubicación</dt><dd>{queja.ubicacion_nombre || 'No aplica / General'}</dd></div>
          <div><dt className="text-[#6E6B65]">Categoría</dt><dd>{({ SERVICIO: 'Atención y servicio', INSTALACION: 'Instalaciones o aulas', HORARIOS: 'Horarios de laboratorios', OTRO: 'Otra inconformidad' } as Record<string, string>)[queja.categoria] || queja.categoria}</dd></div>
          <div><dt className="text-[#6E6B65]">Contacto</dt><dd>{queja.es_anonimo ? 'Queja anónima' : [queja.contacto_nombre, queja.contacto_email].filter(Boolean).join(' · ') || 'Sin datos de contacto'}</dd></div>
        </dl>
        <h2 className="font-semibold">Descripción</h2><p className="whitespace-pre-wrap break-words">{queja.descripcion}</p>
      </section>
      <form onSubmit={guardar} className="card-uptx space-y-4">
        <h2 className="text-lg font-bold">Atención de la queja</h2>
        <div><label htmlFor="queja-estado" className="block text-sm font-semibold mb-2">Estado</label>
          <select id="queja-estado" className="select-uptx" value={estado} onChange={(e) => { setEstado(e.target.value); setGuardado(false); }}>
            <option value="RECIBIDA">Recibida</option><option value="EN_REVISION">En revisión</option><option value="EN_ATENCION">En atención</option><option value="RESUELTA">Resuelta</option><option value="CERRADA">Cerrada</option>
          </select></div>
        <div><label htmlFor="queja-respuesta" className="block text-sm font-semibold mb-2">Respuesta para el seguimiento público</label>
          <textarea id="queja-respuesta" className="input-uptx" rows={4} value={respuesta} onChange={(e) => { setRespuesta(e.target.value); setGuardado(false); }} required={estado === 'RESUELTA' || estado === 'CERRADA'} /></div>
        <button disabled={saving} className="btn-primary">{saving ? 'Guardando…' : 'Guardar atención'}</button>
        {guardado && <p role="status" className="text-emerald-700">Atención guardada.</p>}
      </form>
    </>}
  </div>;
};
