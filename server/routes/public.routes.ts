import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { db } from '../database/db.js';
import { generarFolio } from '../services/folioService.js';
import { registrarBitacora } from '../services/bitacoraService.js';
import { crearAlerta } from '../services/alertaService.js';

const router = Router();

// 1. Obtener carreras activas
router.get('/carreras', (req: Request, res: Response) => {
  const carreras = db.prepare('SELECT id, codigo, nombre, color_hex FROM carreras WHERE activo = 1 ORDER BY nombre ASC').all();
  res.json(carreras);
});

// 2. Obtener ubicaciones por carrera
router.get('/ubicaciones', (req: Request, res: Response) => {
  const carreraId = req.query.carrera_id as string;
  let stmt;
  if (carreraId) {
    stmt = db.prepare('SELECT id, nombre, edificio FROM ubicaciones WHERE carrera_id = ? AND activo = 1 ORDER BY nombre ASC');
    res.json(stmt.all(carreraId));
  } else {
    stmt = db.prepare('SELECT id, carrera_id, nombre, edificio FROM ubicaciones WHERE activo = 1 ORDER BY nombre ASC');
    res.json(stmt.all());
  }
});

// 3. Catálogo de inventario para vinculación de reporte o solicitud
router.get('/inventario/catalogo', (req: Request, res: Response) => {
  const carreraId = req.query.carrera_id as string;
  const tipoActivo = req.query.tipo_activo as string; // 'EQUIPO', 'MOBILIARIO', 'MATERIAL', etc.

  let query = `
    SELECT i.id, i.codigo_patrimonial, i.nombre, i.tipo_activo, i.condicion, i.stock_actual,
           c.nombre as categoria_nombre, u.nombre as ubicacion_nombre
    FROM inventario i
    JOIN categorias c ON i.categoria_id = c.id
    JOIN ubicaciones u ON i.ubicacion_id = u.id
    WHERE i.condicion != 'DE_BAJA'
  `;
  const params: any[] = [];

  if (carreraId) {
    query += ' AND i.carrera_id = ?';
    params.push(carreraId);
  }
  if (tipoActivo) {
    query += ' AND i.tipo_activo = ?';
    params.push(tipoActivo);
  }

  query += ' ORDER BY i.nombre ASC';
  const items = db.prepare(query).all(...params);
  res.json(items);
});

// 4. Crear Reporte Público (Anónimo o con contacto)
router.post('/reportes', (req: Request, res: Response) => {
  const {
    carrera_id,
    tipo_reporte,
    titulo_asunto,
    inventario_id,
    ubicacion_id,
    descripcion,
    es_anonimo = true,
    contacto_nombre,
    contacto_email,
    prioridad = 'MEDIA',
    evidencia_url
  } = req.body;

  if (!carrera_id || !ubicacion_id || !descripcion) {
    return res.status(400).json({ error: 'La carrera, ubicación y descripción son campos obligatorios.' });
  }

  const id = 'rep-' + crypto.randomUUID();
  const folio = generarFolio('REP', carrera_id);
  const asunto = titulo_asunto || (tipo_reporte === 'EQUIPO_DANADO' ? 'Equipo dañado' : 'Reporte de falla');

  // Calcular fecha límite inicial por prioridad (ej: ALTA = 48h, MEDIA = 72h)
  const horasSla = prioridad === 'CRITICA' ? 24 : prioridad === 'ALTA' ? 48 : 72;
  const fechaLimite = new Date(Date.now() + horasSla * 3600 * 1000).toISOString().replace('T', ' ').substring(0, 19);

  db.prepare(`
    INSERT INTO reportes (
      id, folio, carrera_id, tipo_reporte, titulo_asunto, inventario_id,
      ubicacion_id, descripcion, evidencia_url, es_anonimo, contacto_nombre,
      contacto_email, prioridad, estado, fecha_limite, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'RECIBIDO', ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `).run(
    id, folio, carrera_id, tipo_reporte || 'EQUIPO_DANADO', asunto, inventario_id || null,
    ubicacion_id, descripcion, evidencia_url || null, es_anonimo ? 1 : 0,
    es_anonimo ? null : contacto_nombre, es_anonimo ? null : contacto_email,
    prioridad, fechaLimite
  );

  // Registrar en bitácora
  registrarBitacora({
    carrera_id,
    usuario_nombre: es_anonimo ? 'Reportante anónimo' : (contacto_nombre || 'Comunidad'),
    accion: 'Reporte recibido',
    entidad: 'REPORTE',
    entidad_id: id,
    folio_afectado: folio,
    valor_anterior: null,
    valor_nuevo: 'RECIBIDO',
    detalles: asunto
  });

  // Alerta si es prioridad crítica
  if (prioridad === 'CRITICA') {
    crearAlerta({
      carrera_id,
      tipo_alerta: 'CASO_CRITICO',
      mensaje: `Reporte crítico ingresado: ${folio} (${asunto})`,
      entidad_tipo: 'REPORTE',
      entidad_id: id,
      folio_referencia: folio,
      nivel: 'CRITICAL'
    });
  }

  res.status(201).json({
    success: true,
    folio,
    id,
    mensaje: 'Reporte generado con éxito'
  });
});

// 5. Crear Solicitud Pública de Material / Equipo
router.post('/solicitudes', (req: Request, res: Response) => {
  const {
    carrera_id,
    tipo_solicitud,
    solicitante_nombre,
    solicitante_email,
    solicitante_tipo,
    ubicacion_id,
    descripcion,
    prioridad = 'MEDIA',
    items // Array de { inventario_id, cantidad }
  } = req.body;

  if (!carrera_id || !solicitante_nombre || !ubicacion_id || !descripcion) {
    return res.status(400).json({ error: 'Faltan campos obligatorios para registrar la solicitud.' });
  }

  const id = 'sol-' + crypto.randomUUID();
  const folio = generarFolio('SOL', carrera_id);

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO solicitudes (
        id, folio, carrera_id, tipo_solicitud, solicitante_nombre, solicitante_email,
        solicitante_tipo, ubicacion_id, descripcion, prioridad, estado, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'RECIBIDA', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `).run(
      id, folio, carrera_id, tipo_solicitud || 'MATERIAL', solicitante_nombre, solicitante_email || null,
      solicitante_tipo || 'COMUNIDAD', ubicacion_id, descripcion, prioridad
    );

    if (items && Array.isArray(items) && items.length > 0) {
      const insertDet = db.prepare(`
        INSERT INTO solicitud_detalles (id, solicitud_id, inventario_id, cantidad_solicitada, cantidad_entregada)
        VALUES (?, ?, ?, ?, 0)
      `);
      for (const item of items) {
        insertDet.run('soldet-' + crypto.randomUUID(), id, item.inventario_id, item.cantidad || 1);
      }
    }

    registrarBitacora({
      carrera_id,
      usuario_nombre: solicitante_nombre,
      accion: 'Solicitud recibida',
      entidad: 'SOLICITUD',
      entidad_id: id,
      folio_afectado: folio,
      valor_anterior: null,
      valor_nuevo: 'RECIBIDA',
      detalles: `Tipo: ${tipo_solicitud}. ${descripcion.substring(0, 60)}`
    });
  });

  tx();

  res.status(201).json({
    success: true,
    folio,
    id,
    mensaje: 'Solicitud generada con éxito'
  });
});

// 6. Crear Queja Pública (Independiente)
router.post('/quejas', (req: Request, res: Response) => {
  const {
    carrera_id,
    categoria,
    ubicacion_id,
    descripcion,
    es_anonimo = true,
    contacto_nombre,
    contacto_email,
    prioridad = 'MEDIA',
    evidencia_url
  } = req.body;

  if (!carrera_id || !descripcion) {
    return res.status(400).json({ error: 'La carrera y descripción son obligatorias para registrar una queja.' });
  }

  const id = 'que-' + crypto.randomUUID();
  const folio = generarFolio('QUE', carrera_id);

  db.prepare(`
    INSERT INTO quejas (
      id, folio, carrera_id, categoria, ubicacion_id, descripcion,
      evidencia_url, es_anonimo, contacto_nombre, contacto_email,
      prioridad, estado, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'RECIBIDA', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `).run(
    id, folio, carrera_id, categoria || 'SERVICIO', ubicacion_id || null, descripcion,
    evidencia_url || null, es_anonimo ? 1 : 0,
    es_anonimo ? null : contacto_nombre, es_anonimo ? null : contacto_email,
    prioridad
  );

  registrarBitacora({
    carrera_id,
    usuario_nombre: es_anonimo ? 'Usuario anónimo' : (contacto_nombre || 'Comunidad'),
    accion: 'Queja recibida',
    entidad: 'QUEJA',
    entidad_id: id,
    folio_afectado: folio,
    valor_anterior: null,
    valor_nuevo: 'RECIBIDA',
    detalles: `Categoría: ${categoria}`
  });

  res.status(201).json({
    success: true,
    folio,
    id,
    mensaje: 'Queja registrada con éxito'
  });
});

// 7. Consulta y Seguimiento por Folio (VISTA PROTEGIDA PÚBLICA)
// Regla estricta: NUNCA mostrar notas internas, datos personales de terceros ni bitácora administrativa confidencial
router.get('/seguimiento/:folio', (req: Request, res: Response) => {
  const folioRaw = req.params.folio.trim();

  // Buscar en reportes
  const reporte = db.prepare(`
    SELECT r.id, r.folio, r.tipo_reporte, r.titulo_asunto, r.estado, r.prioridad,
           r.created_at, r.updated_at, r.fecha_solucion, r.solucion_texto,
           c.nombre as carrera_nombre, u.nombre as ubicacion_nombre,
           i.nombre as equipo_nombre, i.codigo_patrimonial as equipo_codigo
    FROM reportes r
    JOIN carreras c ON r.carrera_id = c.id
    LEFT JOIN ubicaciones u ON r.ubicacion_id = u.id
    LEFT JOIN inventario i ON r.inventario_id = i.id
    WHERE r.folio = ? OR r.folio LIKE ?
  `).get(folioRaw, `${folioRaw}%`) as any;

  if (reporte) {
    // Generar timeline público seguro
    const timeline = [
      { paso: 1, nombre: 'Recibido', descripcion: 'Reporte registrado en el sistema', fecha: reporte.created_at, completado: true },
      { paso: 2, nombre: 'En revisión', descripcion: 'Caso clasificado y verificado por coordinación', completado: ['EN_REVISION', 'ASIGNADO', 'EN_ATENCION', 'RESUELTO', 'CERRADO'].includes(reporte.estado) },
      { paso: 3, nombre: 'En atención', descripcion: 'Área de soporte trabajando activamente en la solución', completado: ['EN_ATENCION', 'RESUELTO', 'CERRADO'].includes(reporte.estado) },
      { paso: 4, nombre: 'Resuelto', descripcion: reporte.solucion_texto ? 'Solución aplicada formalmente' : 'Pendiente de resolución final', completado: ['RESUELTO', 'CERRADO'].includes(reporte.estado) },
    ];

    return res.json({
      tipo: 'REPORTE',
      folio: reporte.folio,
      titulo: reporte.titulo_asunto,
      carrera: reporte.carrera_nombre,
      ubicacion: reporte.ubicacion_nombre,
      equipo: reporte.equipo_nombre ? `${reporte.equipo_codigo} · ${reporte.equipo_nombre}` : null,
      estado: reporte.estado,
      prioridad: reporte.prioridad,
      fecha_registro: reporte.created_at,
      ultima_actualizacion: reporte.updated_at,
      timeline,
      solucion: reporte.solucion_texto || null,
      mensaje_publico: reporte.estado === 'RESUELTO'
        ? 'El caso ha sido resuelto satisfactoriamente por el área técnica.'
        : reporte.estado === 'EN_ATENCION'
        ? 'El área responsable está atendiendo el caso. Se está revisando el equipo reportado.'
        : 'Tu reporte se encuentra en proceso de validación y asignación de turno.'
    });
  }

  // Buscar en solicitudes
  const solicitud = db.prepare(`
    SELECT s.id, s.folio, s.tipo_solicitud, s.descripcion, s.estado, s.prioridad,
           s.created_at, s.updated_at, c.nombre as carrera_nombre, u.nombre as ubicacion_nombre
    FROM solicitudes s
    JOIN carreras c ON s.carrera_id = c.id
    LEFT JOIN ubicaciones u ON s.ubicacion_id = u.id
    WHERE s.folio = ? OR s.folio LIKE ?
  `).get(folioRaw, `${folioRaw}%`) as any;

  if (solicitud) {
    const timeline = [
      { paso: 1, nombre: 'Recibida', descripcion: 'Solicitud registrada', fecha: solicitud.created_at, completado: true },
      { paso: 2, nombre: 'En revisión', descripcion: 'Evaluación de disponibilidad por coordinación', completado: ['EN_REVISION', 'APROBADA', 'EN_PREPARACION', 'ENTREGADA', 'CERRADA'].includes(solicitud.estado) },
      { paso: 3, nombre: 'Aprobada / Despacho', descripcion: 'Preparación de material en almacén', completado: ['APROBADA', 'EN_PREPARACION', 'ENTREGADA', 'CERRADA'].includes(solicitud.estado) },
      { paso: 4, nombre: 'Entregada', descripcion: 'Material despachado al solicitante', completado: ['ENTREGADA', 'CERRADA'].includes(solicitud.estado) },
    ];

    return res.json({
      tipo: 'SOLICITUD',
      folio: solicitud.folio,
      titulo: `Solicitud de ${solicitud.tipo_solicitud.toLowerCase()}`,
      carrera: solicitud.carrera_nombre,
      ubicacion: solicitud.ubicacion_nombre,
      estado: solicitud.estado,
      prioridad: solicitud.prioridad,
      fecha_registro: solicitud.created_at,
      ultima_actualizacion: solicitud.updated_at,
      timeline,
      mensaje_publico: solicitud.estado === 'ENTREGADA'
        ? 'El material solicitado fue entregado en su totalidad.'
        : solicitud.estado === 'APROBADA'
        ? 'Tu solicitud ha sido aprobada. El almacén prepara los ítems solicitados.'
        : 'La solicitud se encuentra en revisión de existencias y agenda.'
    });
  }

  // Buscar en quejas
  const queja = db.prepare(`
    SELECT q.id, q.folio, q.categoria, q.estado, q.prioridad, q.created_at, q.updated_at,
           q.resolucion_texto, c.nombre as carrera_nombre
    FROM quejas q
    JOIN carreras c ON q.carrera_id = c.id
    WHERE q.folio = ? OR q.folio LIKE ?
  `).get(folioRaw, `${folioRaw}%`) as any;

  if (queja) {
    const timeline = [
      { paso: 1, nombre: 'Recibida', descripcion: 'Inconformidad registrada confidencialmente', completado: true },
      { paso: 2, nombre: 'En revisión', descripcion: 'Canalizada a la dirección correspondiente', completado: ['EN_REVISION', 'EN_ATENCION', 'RESUELTA', 'CERRADA'].includes(queja.estado) },
      { paso: 3, nombre: 'En atención', descripcion: 'Medidas correctivas en curso', completado: ['EN_ATENCION', 'RESUELTA', 'CERRADA'].includes(queja.estado) },
      { paso: 4, nombre: 'Resuelta', descripcion: 'Caso atendido institucionalmente', completado: ['RESUELTA', 'CERRADA'].includes(queja.estado) },
    ];

    return res.json({
      tipo: 'QUEJA',
      folio: queja.folio,
      titulo: `Atención a queja de ${queja.categoria.toLowerCase()}`,
      carrera: queja.carrera_nombre,
      estado: queja.estado,
      prioridad: queja.prioridad,
      fecha_registro: queja.created_at,
      ultima_actualizacion: queja.updated_at,
      timeline,
      mensaje_publico: queja.resolucion_texto || 'Tu queja está siendo atendida conforme al protocolo de calidad institucional.'
    });
  }

  return res.status(404).json({
    error: 'No encontramos ese folio. Revisa que lo hayas copiado completo, sin espacios adicionales, e inténtalo otra vez.'
  });
});

export default router;
