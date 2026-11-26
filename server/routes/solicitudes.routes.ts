import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';
import { registrarBitacora } from '../services/bitacoraService.js';
import { registrarMovimientoKardex } from '../services/kardexService.js';

const router = Router();
router.use(requireAuth);

// 1. Listar solicitudes con filtros
router.get('/', (req: Request, res: Response) => {
  const { carrera_id, estado, prioridad, buscar } = req.query;
  let query = `
    SELECT s.id, s.folio, s.tipo_solicitud, s.solicitante_nombre, s.solicitante_tipo,
           s.prioridad, s.estado, s.fecha_limite, s.created_at, s.updated_at,
           c.nombre as carrera_nombre, c.codigo as carrera_codigo,
           u.nombre as ubicacion_nombre,
           usr.nombre as responsable_nombre,
           COUNT(sd.id) as total_items
    FROM solicitudes s
    JOIN carreras c ON s.carrera_id = c.id
    LEFT JOIN ubicaciones u ON s.ubicacion_id = u.id
    LEFT JOIN usuarios usr ON s.responsable_id = usr.id
    LEFT JOIN solicitud_detalles sd ON s.id = sd.solicitud_id
    WHERE 1=1
  `;
  const params: any[] = [];

  const userCarrera = req.user?.rol_codigo === 'ADMIN_GENERAL' ? carrera_id : (req.user?.carrera_id || carrera_id);
  if (userCarrera) {
    query += ' AND s.carrera_id = ?';
    params.push(userCarrera);
  }
  if (estado && estado !== 'Todos los estados') {
    query += ' AND s.estado = ?';
    params.push(estado);
  }
  if (prioridad && prioridad !== 'Todas') {
    query += ' AND s.prioridad = ?';
    params.push(prioridad);
  }
  if (buscar) {
    query += ' AND (s.folio LIKE ? OR s.solicitante_nombre LIKE ? OR s.descripcion LIKE ?)';
    const term = `%${buscar}%`;
    params.push(term, term, term);
  }

  query += ' GROUP BY s.id ORDER BY s.created_at DESC';
  const solicitudes = db.prepare(query).all(...params);
  res.json(solicitudes);
});

// 2. Detalle de solicitud con líneas de material y stock disponible
router.get('/:id', (req: Request, res: Response) => {
  const solicitud = db.prepare(`
    SELECT s.*,
           c.nombre as carrera_nombre,
           u.nombre as ubicacion_nombre,
           usr.nombre as responsable_nombre
    FROM solicitudes s
    JOIN carreras c ON s.carrera_id = c.id
    LEFT JOIN ubicaciones u ON s.ubicacion_id = u.id
    LEFT JOIN usuarios usr ON s.responsable_id = usr.id
    WHERE s.id = ? OR s.folio = ?
  `).get(req.params.id, req.params.id) as any;

  if (!solicitud) {
    return res.status(404).json({ error: 'Solicitud no encontrada' });
  }

  // Items solicitados con datos de inventario y stock actual
  const items = db.prepare(`
    SELECT sd.id as detalle_id, sd.cantidad_solicitada, sd.cantidad_entregada,
           i.id as inventario_id, i.codigo_patrimonial, i.nombre as item_nombre,
           i.stock_actual, i.stock_minimo, i.condicion, i.unidad_medida
    FROM solicitud_detalles sd
    JOIN inventario i ON sd.inventario_id = i.id
    WHERE sd.solicitud_id = ?
  `).all(solicitud.id);

  // Bitácora para esta solicitud
  const bitacora = db.prepare(`
    SELECT id, usuario_nombre, accion, valor_anterior, valor_nuevo, detalles, created_at
    FROM bitacora
    WHERE entidad = 'SOLICITUD' AND (entidad_id = ? OR folio_afectado = ?)
    ORDER BY created_at ASC
  `).all(solicitud.id, solicitud.folio);

  res.json({
    solicitud,
    items,
    bitacora
  });
});

// 3. Cambiar estado (Aprobar, Rechazar, En revisión)
router.patch('/:id/estado', (req: Request, res: Response) => {
  const { nuevo_estado, motivo_rechazo, responsable_id } = req.body;
  const solicitud = db.prepare('SELECT * FROM solicitudes WHERE id = ?').get(req.params.id) as any;
  if (!solicitud) return res.status(404).json({ error: 'Solicitud no encontrada' });

  db.prepare(`
    UPDATE solicitudes
    SET estado = ?, motivo_rechazo = COALESCE(?, motivo_rechazo),
        responsable_id = COALESCE(?, responsable_id), updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(nuevo_estado, motivo_rechazo || null, responsable_id || null, solicitud.id);

  registrarBitacora({
    carrera_id: solicitud.carrera_id,
    usuario_nombre: req.user?.nombre || 'Personal autorizado',
    usuario_id: req.user?.id,
    accion: `Solicitud ${nuevo_estado.toLowerCase()}`,
    entidad: 'SOLICITUD',
    entidad_id: solicitud.id,
    folio_afectado: solicitud.folio,
    valor_anterior: solicitud.estado,
    valor_nuevo: nuevo_estado,
    detalles: motivo_rechazo ? `Motivo: ${motivo_rechazo}` : undefined
  });

  res.json({ success: true, estado: nuevo_estado });
});

// 4. DESPACHAR SOLICITUD (Salida real de inventario + Kardex + Alerta si aplica)
router.post('/:id/despachar', (req: Request, res: Response) => {
  const solicitudId = req.params.id;
  const solicitud = db.prepare('SELECT * FROM solicitudes WHERE id = ?').get(solicitudId) as any;
  if (!solicitud) return res.status(404).json({ error: 'Solicitud no encontrada' });

  if (solicitud.estado === 'ENTREGADA') {
    return res.status(400).json({ error: 'Esta solicitud ya ha sido despachada previamente.' });
  }

  const items = db.prepare(`
    SELECT sd.id as detalle_id, sd.inventario_id, sd.cantidad_solicitada,
           i.stock_actual, i.nombre
    FROM solicitud_detalles sd
    JOIN inventario i ON sd.inventario_id = i.id
    WHERE sd.solicitud_id = ?
  `).all(solicitud.id) as any[];

  if (items.length === 0) {
    return res.status(400).json({ error: 'La solicitud no contiene ítems de inventario para despachar.' });
  }

  // Comprobar existencias antes de despachar
  for (const item of items) {
    if (item.stock_actual < item.cantidad_solicitada) {
      return res.status(400).json({
        error: `Existencia insuficiente para "${item.nombre}". Stock actual: ${item.stock_actual}, Solicitado: ${item.cantidad_solicitada}`
      });
    }
  }

  try {
    const tx = db.transaction(() => {
      // Para cada ítem, registrar salida en el Kardex
      for (const item of items) {
        registrarMovimientoKardex({
          inventario_id: item.inventario_id,
          carrera_id: solicitud.carrera_id,
          tipo_movimiento: 'SALIDA',
          cantidad: item.cantidad_solicitada,
          motivo: `Despacho de solicitud ${solicitud.folio} para ${solicitud.solicitante_nombre}`,
          referencia_folio: solicitud.folio,
          usuario_id: req.user?.id || 'usr-admin',
          usuario_nombre: req.user?.nombre || 'Encargado de inventario'
        });

        // Actualizar detalle de solicitud
        db.prepare(`
          UPDATE solicitud_detalles
          SET cantidad_entregada = cantidad_solicitada
          WHERE id = ?
        `).run(item.detalle_id);
      }

      // Marcar solicitud como ENTREGADA
      db.prepare(`
        UPDATE solicitudes
        SET estado = 'ENTREGADA', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(solicitud.id);

      registrarBitacora({
        carrera_id: solicitud.carrera_id,
        usuario_nombre: req.user?.nombre || 'Encargado de inventario',
        usuario_id: req.user?.id,
        accion: 'Solicitud despachada',
        entidad: 'SOLICITUD',
        entidad_id: solicitud.id,
        folio_afectado: solicitud.folio,
        valor_anterior: solicitud.estado,
        valor_nuevo: 'ENTREGADA',
        detalles: `Material entregado exitosamente a ${solicitud.solicitante_nombre}`
      });
    });

    tx();

    res.json({
      success: true,
      mensaje: 'Material despachado con éxito. El inventario ha sido actualizado y registrado en Kardex.',
      estado: 'ENTREGADA'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al procesar el despacho de inventario.' });
  }
});

export default router;
