import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';
import { registrarBitacora } from '../services/bitacoraService.js';
import { generarFolio } from '../services/folioService.js';
import crypto from 'crypto';

const router = Router();
router.use(requireAuth);

// 1. Listar reportes con filtros
router.get('/', (req: Request, res: Response) => {
  const { carrera_id, estado, tipo, buscar } = req.query;
  let query = `
    SELECT r.id, r.folio, r.titulo_asunto, r.tipo_reporte, r.estado, r.prioridad,
           r.fecha_limite, r.created_at, r.updated_at,
           c.nombre as carrera_nombre, c.codigo as carrera_codigo,
           u.nombre as ubicacion_nombre,
           i.codigo_patrimonial as equipo_codigo, i.nombre as equipo_nombre,
           usr.nombre as responsable_nombre
    FROM reportes r
    JOIN carreras c ON r.carrera_id = c.id
    LEFT JOIN ubicaciones u ON r.ubicacion_id = u.id
    LEFT JOIN inventario i ON r.inventario_id = i.id
    LEFT JOIN usuarios usr ON r.responsable_id = usr.id
    WHERE 1=1
  `;
  const params: any[] = [];

  // Filtro por carrera si no es admin general o si selecciona una específica
  const userCarrera = req.user?.rol_codigo === 'ADMIN_GENERAL' ? carrera_id : (req.user?.carrera_id || carrera_id);
  if (userCarrera) {
    query += ' AND r.carrera_id = ?';
    params.push(userCarrera);
  }
  if (estado && estado !== 'Todos los estados') {
    query += ' AND r.estado = ?';
    params.push(estado);
  }
  if (tipo && tipo !== 'Todos los tipos') {
    query += ' AND r.tipo_reporte = ?';
    params.push(tipo);
  }
  if (buscar) {
    query += ' AND (r.folio LIKE ? OR r.titulo_asunto LIKE ? OR u.nombre LIKE ?)';
    const term = `%${buscar}%`;
    params.push(term, term, term);
  }

  query += ' ORDER BY r.created_at DESC';
  const reportes = db.prepare(query).all(...params);
  res.json(reportes);
});

// 2. Detalle de reporte con bitácora e inventario vinculado
router.get('/:id', (req: Request, res: Response) => {
  const reporte = db.prepare(`
    SELECT r.*,
           c.nombre as carrera_nombre,
           u.nombre as ubicacion_nombre,
           i.id as equipo_id, i.codigo_patrimonial as equipo_codigo, i.nombre as equipo_nombre, i.condicion as equipo_condicion,
           usr.nombre as responsable_nombre, usr.cargo as responsable_cargo
    FROM reportes r
    JOIN carreras c ON r.carrera_id = c.id
    LEFT JOIN ubicaciones u ON r.ubicacion_id = u.id
    LEFT JOIN inventario i ON r.inventario_id = i.id
    LEFT JOIN usuarios usr ON r.responsable_id = usr.id
    WHERE r.id = ? OR r.folio = ?
  `).get(req.params.id, req.params.id) as any;

  if (!reporte) {
    return res.status(404).json({ error: 'Reporte no encontrado' });
  }

  // Bitácora de cambios para este reporte
  const bitacora = db.prepare(`
    SELECT id, usuario_nombre, accion, valor_anterior, valor_nuevo, detalles, created_at
    FROM bitacora
    WHERE entidad = 'REPORTE' AND (entidad_id = ? OR folio_afectado = ?)
    ORDER BY created_at ASC
  `).all(reporte.id, reporte.folio);

  // Mantenimientos derivados si existen
  const mantenimientos = db.prepare(`
    SELECT m.*, u.nombre as tecnico_nombre
    FROM mantenimientos m
    LEFT JOIN usuarios u ON m.tecnico_id = u.id
    WHERE m.reporte_id = ?
    ORDER BY m.created_at DESC
  `).all(reporte.id);

  res.json({
    reporte,
    bitacora,
    mantenimientos
  });
});

// 3. Asignar responsable y fecha límite
router.patch('/:id/asignar', (req: Request, res: Response) => {
  const { responsable_id, fecha_limite, estado = 'ASIGNADO' } = req.body;
  const reporteId = req.params.id;

  const reporte = db.prepare('SELECT * FROM reportes WHERE id = ?').get(reporteId) as any;
  if (!reporte) return res.status(404).json({ error: 'Reporte no encontrado' });

  const responsable = db.prepare('SELECT nombre FROM usuarios WHERE id = ?').get(responsable_id) as any;
  const nombreResp = responsable ? responsable.nombre : 'Técnico asignado';

  db.prepare(`
    UPDATE reportes
    SET responsable_id = ?, fecha_limite = COALESCE(?, fecha_limite), estado = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(responsable_id, fecha_limite || null, estado, reporteId);

  registrarBitacora({
    carrera_id: reporte.carrera_id,
    usuario_nombre: req.user?.nombre || 'Coordinación',
    usuario_id: req.user?.id,
    accion: 'Caso asignado',
    entidad: 'REPORTE',
    entidad_id: reporte.id,
    folio_afectado: reporte.folio,
    valor_anterior: reporte.responsable_id ? 'Responsable anterior' : 'Sin responsable',
    valor_nuevo: nombreResp,
    detalles: `Asignado a ${nombreResp}. Nuevo estado: ${estado}`
  });

  res.json({ success: true, mensaje: 'Caso asignado correctamente' });
});

// 4. Cambiar estado simple (ej: En atención)
router.patch('/:id/estado', (req: Request, res: Response) => {
  const { nuevo_estado } = req.body;
  const reporte = db.prepare('SELECT * FROM reportes WHERE id = ?').get(req.params.id) as any;
  if (!reporte) return res.status(404).json({ error: 'Reporte no encontrado' });

  db.prepare(`
    UPDATE reportes
    SET estado = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(nuevo_estado, reporte.id);

  registrarBitacora({
    carrera_id: reporte.carrera_id,
    usuario_nombre: req.user?.nombre || 'Personal autorizado',
    usuario_id: req.user?.id,
    accion: 'Estado cambiado',
    entidad: 'REPORTE',
    entidad_id: reporte.id,
    folio_afectado: reporte.folio,
    valor_anterior: reporte.estado,
    valor_nuevo: nuevo_estado,
    detalles: `Transición de estado a ${nuevo_estado}`
  });

  res.json({ success: true, nuevo_estado });
});

// 5. Registrar solución técnica (Fiel a pág 15 del PDF)
router.post('/:id/solucion', (req: Request, res: Response) => {
  const { solucion_texto, reactivar_equipo = true } = req.body;
  if (!solucion_texto) {
    return res.status(400).json({ error: 'Debe ingresar el detalle de la solución realizada.' });
  }

  const reporte = db.prepare('SELECT * FROM reportes WHERE id = ?').get(req.params.id) as any;
  if (!reporte) return res.status(404).json({ error: 'Reporte no encontrado' });

  const tx = db.transaction(() => {
    // Actualizar reporte
    db.prepare(`
      UPDATE reportes
      SET estado = 'RESUELTO', solucion_texto = ?, fecha_solucion = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(solucion_texto, reporte.id);

    // Si había equipo vinculado y se solicita reactivar, volver a OPERATIVO
    if (reporte.inventario_id && reactivar_equipo) {
      db.prepare(`
        UPDATE inventario
        SET condicion = 'OPERATIVO', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(reporte.inventario_id);
    }

    // Registrar en bitácora inmutable
    registrarBitacora({
      carrera_id: reporte.carrera_id,
      usuario_nombre: req.user?.nombre || 'Soporte de TI',
      usuario_id: req.user?.id,
      accion: 'Solución registrada',
      entidad: 'REPORTE',
      entidad_id: reporte.id,
      folio_afectado: reporte.folio,
      valor_anterior: reporte.estado,
      valor_nuevo: 'RESUELTO',
      detalles: solucion_texto
    });
  });

  tx();

  res.json({
    success: true,
    mensaje: 'Solución registrada y caso cerrado con éxito',
    estado: 'RESUELTO'
  });
});

// 6. Derivar a mantenimiento técnico
router.post('/:id/derivar-mantenimiento', (req: Request, res: Response) => {
  const { tipo_mantenimiento = 'CORRECTIVO', diagnostico_inicial, tecnico_id } = req.body;
  const reporte = db.prepare('SELECT * FROM reportes WHERE id = ?').get(req.params.id) as any;
  if (!reporte) return res.status(404).json({ error: 'Reporte no encontrado' });
  if (!reporte.inventario_id) {
    return res.status(400).json({ error: 'Este reporte no tiene un equipo de inventario asociado para derivar a mantenimiento.' });
  }

  const mntId = 'mnt-' + crypto.randomUUID();
  const folioMnt = generarFolio('MNT', reporte.carrera_id);

  const tx = db.transaction(() => {
    // Crear orden de mantenimiento
    db.prepare(`
      INSERT INTO mantenimientos (
        id, folio, reporte_id, inventario_id, carrera_id, tipo_mantenimiento,
        estado, diagnostico, tecnico_id, fecha_inicio, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'EN_DIAGNOSTICO', ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `).run(
      mntId, folioMnt, reporte.id, reporte.inventario_id, reporte.carrera_id,
      tipo_mantenimiento, diagnostico_inicial || reporte.descripcion, tecnico_id || req.user?.id || null
    );

    // Cambiar condición del inventario a EN_REPARACION
    db.prepare(`
      UPDATE inventario
      SET condicion = 'EN_REPARACION', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(reporte.inventario_id);

    // Actualizar reporte
    db.prepare(`
      UPDATE reportes
      SET estado = 'EN_ATENCION', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(reporte.id);

    registrarBitacora({
      carrera_id: reporte.carrera_id,
      usuario_nombre: req.user?.nombre || 'Personal autorizado',
      usuario_id: req.user?.id,
      accion: 'Derivado a mantenimiento',
      entidad: 'MANTENIMIENTO',
      entidad_id: mntId,
      folio_afectado: folioMnt,
      valor_anterior: reporte.folio,
      valor_nuevo: 'EN_DIAGNOSTICO',
      detalles: `Equipo enviado a taller. Orden: ${folioMnt}`
    });
  });

  tx();

  res.status(201).json({
    success: true,
    folio_mantenimiento: folioMnt,
    mantenimiento_id: mntId
  });
});

export default router;
