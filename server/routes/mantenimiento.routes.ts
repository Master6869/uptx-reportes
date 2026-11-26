import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';
import { registrarBitacora } from '../services/bitacoraService.js';
import { registrarMovimientoKardex } from '../services/kardexService.js';

const router = Router();
router.use(requireAuth);

// 1. Listar órdenes de mantenimiento
router.get('/', (req: Request, res: Response) => {
  const { carrera_id, estado, tipo } = req.query;
  let query = `
    SELECT m.*,
           i.codigo_patrimonial, i.nombre as equipo_nombre,
           c.nombre as carrera_nombre,
           u.nombre as tecnico_nombre,
           r.folio as reporte_folio
    FROM mantenimientos m
    JOIN inventario i ON m.inventario_id = i.id
    JOIN carreras c ON m.carrera_id = c.id
    LEFT JOIN usuarios u ON m.tecnico_id = u.id
    LEFT JOIN reportes r ON m.reporte_id = r.id
    WHERE 1=1
  `;
  const params: any[] = [];

  const userCarrera = req.user?.rol_codigo === 'ADMIN_GENERAL' ? carrera_id : (req.user?.carrera_id || carrera_id);
  if (userCarrera) {
    query += ' AND m.carrera_id = ?';
    params.push(userCarrera);
  }
  if (estado && estado !== 'Todos') {
    query += ' AND m.estado = ?';
    params.push(estado);
  }
  if (tipo && tipo !== 'Todos') {
    query += ' AND m.tipo_mantenimiento = ?';
    params.push(tipo);
  }

  query += ' ORDER BY m.created_at DESC';
  const ordenes = db.prepare(query).all(...params);
  res.json(ordenes);
});

// 2. Detalle de orden de mantenimiento
router.get('/:id', (req: Request, res: Response) => {
  const orden = db.prepare(`
    SELECT m.*,
           i.codigo_patrimonial, i.nombre as equipo_nombre, i.condicion as equipo_condicion,
           c.nombre as carrera_nombre,
           u.nombre as tecnico_nombre,
           r.folio as reporte_folio, r.titulo_asunto as reporte_asunto
    FROM mantenimientos m
    JOIN inventario i ON m.inventario_id = i.id
    JOIN carreras c ON m.carrera_id = c.id
    LEFT JOIN usuarios u ON m.tecnico_id = u.id
    LEFT JOIN reportes r ON m.reporte_id = r.id
    WHERE m.id = ? OR m.folio = ?
  `).get(req.params.id, req.params.id);

  if (!orden) return res.status(404).json({ error: 'Orden de mantenimiento no encontrada' });
  res.json(orden);
});

// 3. Actualizar estado y dictamen técnico
router.patch('/:id', (req: Request, res: Response) => {
  const {
    estado,
    diagnostico,
    acciones_realizadas,
    costo_estimado,
    es_reparable = 1,
    tecnico_id
  } = req.body;

  const orden = db.prepare('SELECT * FROM mantenimientos WHERE id = ?').get(req.params.id) as any;
  if (!orden) return res.status(404).json({ error: 'Orden de mantenimiento no encontrada' });

  const tx = db.transaction(() => {
    const fechaFin = ['REPARADO', 'NO_REPARABLE', 'REEMPLAZADO', 'CERRADO'].includes(estado)
      ? new Date().toISOString().replace('T', ' ').substring(0, 19)
      : null;

    db.prepare(`
      UPDATE mantenimientos
      SET estado = COALESCE(?, estado),
          diagnostico = COALESCE(?, diagnostico),
          acciones_realizadas = COALESCE(?, acciones_realizadas),
          costo_estimado = COALESCE(?, costo_estimado),
          es_reparable = COALESCE(?, es_reparable),
          tecnico_id = COALESCE(?, tecnico_id),
          fecha_fin = COALESCE(?, fecha_fin),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      estado || null, diagnostico || null, acciones_realizadas || null,
      costo_estimado !== undefined ? costo_estimado : null,
      es_reparable !== undefined ? es_reparable : null,
      tecnico_id || null, fechaFin, orden.id
    );

    // LÓGICA DE NEGOCIO: Si el equipo fue reparado exitosamente -> Vuelve a OPERATIVO
    if (estado === 'REPARADO' || (estado === 'CERRADO' && es_reparable === 1)) {
      db.prepare(`
        UPDATE inventario
        SET condicion = 'OPERATIVO', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(orden.inventario_id);

      // Si había reporte asociado, cerrarlo como RESUELTO
      if (orden.reporte_id) {
        db.prepare(`
          UPDATE reportes
          SET estado = 'RESUELTO', solucion_texto = ?, fecha_solucion = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).run(acciones_realizadas || 'Mantenimiento preventivo/correctivo concluido con éxito.', orden.reporte_id);
      }
    }

    // Si NO ES REPARABLE -> Genera baja de activo en inventario y Kardex
    if (estado === 'NO_REPARABLE' || es_reparable === 0) {
      db.prepare(`
        UPDATE inventario
        SET condicion = 'DE_BAJA', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(orden.inventario_id);

      registrarMovimientoKardex({
        inventario_id: orden.inventario_id,
        carrera_id: orden.carrera_id,
        tipo_movimiento: 'BAJA',
        cantidad: 1,
        motivo: `Baja técnica por dictamen de mantenimiento irreparable (${orden.folio})`,
        referencia_folio: orden.folio,
        usuario_id: req.user?.id || 'usr-admin',
        usuario_nombre: req.user?.nombre || 'Técnico de mantenimiento'
      });
    }

    registrarBitacora({
      carrera_id: orden.carrera_id,
      usuario_nombre: req.user?.nombre || 'Técnico de mantenimiento',
      usuario_id: req.user?.id,
      accion: 'Mantenimiento actualizado',
      entidad: 'MANTENIMIENTO',
      entidad_id: orden.id,
      folio_afectado: orden.folio,
      valor_anterior: orden.estado,
      valor_nuevo: estado || orden.estado,
      detalles: acciones_realizadas || diagnostico
    });
  });

  tx();

  res.json({ success: true, mensaje: 'Orden de mantenimiento actualizada correctamente' });
});

export default router;
