import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';
import { registrarMovimientoKardex, TipoMovimiento } from '../services/kardexService.js';
import { registrarBitacora } from '../services/bitacoraService.js';
import crypto from 'crypto';

const router = Router();
router.use(requireAuth);

// 1. Listar inventario (Fiel a pág 16 del PDF)
router.get('/', (req: Request, res: Response) => {
  const { carrera_id, condicion, categoria, tipo_activo, buscar } = req.query;
  let query = `
    SELECT i.id, i.codigo_patrimonial, i.nombre, i.tipo_activo, i.condicion,
           i.stock_actual, i.stock_minimo, i.unidad_medida, i.marca_modelo,
           c.nombre as categoria_nombre,
           car.nombre as carrera_nombre, car.codigo as carrera_codigo,
           u.nombre as ubicacion_nombre, u.edificio as ubicacion_edificio
    FROM inventario i
    JOIN categorias c ON i.categoria_id = c.id
    JOIN carreras car ON i.carrera_id = car.id
    JOIN ubicaciones u ON i.ubicacion_id = u.id
    WHERE 1=1
  `;
  const params: any[] = [];

  const userCarrera = req.user?.rol_codigo === 'ADMIN_GENERAL' ? carrera_id : (req.user?.carrera_id || carrera_id);
  if (userCarrera) {
    query += ' AND i.carrera_id = ?';
    params.push(userCarrera);
  }
  if (condicion && condicion !== 'Todas las condiciones') {
    query += ' AND i.condicion = ?';
    params.push(condicion);
  }
  if (tipo_activo && tipo_activo !== 'Todos') {
    query += ' AND i.tipo_activo = ?';
    params.push(tipo_activo);
  }
  if (categoria) {
    query += ' AND i.categoria_id = ?';
    params.push(categoria);
  }
  if (buscar) {
    query += ' AND (i.codigo_patrimonial LIKE ? OR i.nombre LIKE ? OR u.nombre LIKE ?)';
    const term = `%${buscar}%`;
    params.push(term, term, term);
  }

  query += ' ORDER BY i.codigo_patrimonial ASC';
  const items = db.prepare(query).all(...params);
  res.json(items);
});

// 2. Ficha del objeto (Fiel a pág 17 del PDF)
router.get('/:id', (req: Request, res: Response) => {
  const item = db.prepare(`
    SELECT i.*,
           c.nombre as categoria_nombre,
           car.nombre as carrera_nombre, car.codigo as carrera_codigo,
           u.nombre as ubicacion_nombre, u.edificio as ubicacion_edificio,
           usr.nombre as responsable_nombre
    FROM inventario i
    JOIN categorias c ON i.categoria_id = c.id
    JOIN carreras car ON i.carrera_id = car.id
    JOIN ubicaciones u ON i.ubicacion_id = u.id
    LEFT JOIN usuarios usr ON i.responsable_id = usr.id
    WHERE i.id = ? OR i.codigo_patrimonial = ?
  `).get(req.params.id, req.params.id) as any;

  if (!item) {
    return res.status(404).json({ error: 'Ítem de inventario no encontrado' });
  }

  // Historial de fallas y mantenimiento (Pág 17 del PDF)
  // Combina reportes asociados y mantenimientos realizados
  const historialFallas = db.prepare(`
    SELECT
      m.id as mantenimiento_id,
      m.folio as mantenimiento_folio,
      m.tipo_mantenimiento,
      m.estado,
      COALESCE(m.acciones_realizadas, m.diagnostico, r.titulo_asunto, 'Mantenimiento') as descripcion,
      m.created_at,
      m.fecha_fin,
      r.folio as reporte_folio,
      u.nombre as tecnico_nombre
    FROM mantenimientos m
    LEFT JOIN reportes r ON m.reporte_id = r.id
    LEFT JOIN usuarios u ON m.tecnico_id = u.id
    WHERE m.inventario_id = ?
    ORDER BY m.created_at DESC
  `).all(item.id) as any[];

  // Reportes recientes vinculados
  const reportes = db.prepare(`
    SELECT r.id, r.folio, r.titulo_asunto, r.descripcion, r.estado, r.prioridad, r.created_at
    FROM reportes r
    WHERE r.inventario_id = ?
    ORDER BY r.created_at DESC
  `).all(item.id);

  // Historial de movimientos Kardex
  const movimientos = db.prepare(`
    SELECT m.*, u.nombre as usuario_nombre,
           uor.nombre as ubicacion_origen_nombre,
           udes.nombre as ubicacion_destino_nombre
    FROM movimientos_inventario m
    JOIN usuarios u ON m.usuario_id = u.id
    LEFT JOIN ubicaciones uor ON m.ubicacion_origen_id = uor.id
    LEFT JOIN ubicaciones udes ON m.ubicacion_destino_id = udes.id
    WHERE m.inventario_id = ?
    ORDER BY m.created_at DESC
  `).all(item.id);

  res.json({
    item,
    historial_fallas: historialFallas,
    reportes,
    movimientos
  });
});

// 3. Crear nuevo activo en inventario
router.post('/', (req: Request, res: Response) => {
  const {
    codigo_patrimonial,
    nombre,
    tipo_activo,
    categoria_id,
    carrera_id,
    ubicacion_id,
    condicion = 'OPERATIVO',
    stock_inicial = 1,
    stock_minimo = 0,
    unidad_medida = 'pieza',
    marca_modelo,
    numero_serie,
    observaciones
  } = req.body;

  if (!codigo_patrimonial || !nombre || !tipo_activo || !categoria_id || !carrera_id || !ubicacion_id) {
    return res.status(400).json({ error: 'Faltan campos obligatorios para registrar el activo.' });
  }

  const id = 'inv-' + crypto.randomUUID();

  const ubicacion = db.prepare('SELECT id FROM ubicaciones WHERE id = ? AND carrera_id = ? AND activo = 1').get(ubicacion_id, carrera_id);
  if (!ubicacion) {
    return res.status(400).json({ error: 'Selecciona una ubicación vigente de la carrera.' });
  }

  try {
    const tx = db.transaction(() => {
      db.prepare(`
        INSERT INTO inventario (
          id, codigo_patrimonial, nombre, tipo_activo, categoria_id, carrera_id,
          ubicacion_id, condicion, stock_actual, stock_minimo, unidad_medida,
          marca_modelo, numero_serie, observaciones, responsable_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `).run(
        id, codigo_patrimonial.toUpperCase().trim(), nombre.trim(), tipo_activo,
        categoria_id, carrera_id, ubicacion_id, condicion, stock_inicial, stock_minimo,
        unidad_medida, marca_modelo || null, numero_serie || null, observaciones || null,
        req.user?.id || null
      );

      // Movimiento inicial de entrada en Kardex
      registrarMovimientoKardex({
        inventario_id: id,
        carrera_id,
        tipo_movimiento: 'ENTRADA',
        cantidad: stock_inicial,
        motivo: 'Alta inicial de inventario',
        referencia_folio: codigo_patrimonial,
        usuario_id: req.user?.id || 'usr-admin',
        usuario_nombre: req.user?.nombre || 'Administrador'
      });
    });

    tx();

    res.status(201).json({ success: true, id, mensaje: 'Activo registrado exitosamente con movimiento de apertura en Kardex.' });
  } catch (err: any) {
    if (err.message && err.message.includes('UNIQUE constraint failed')) {
      return res.status(400).json({ error: `El código patrimonial "${codigo_patrimonial}" ya existe en el sistema.` });
    }
    res.status(500).json({ error: err.message });
  }
});

// 4. Modificar condición física o ubicación
router.patch('/:id/condicion', (req: Request, res: Response) => {
  const { condicion, observaciones } = req.body;
  const item = db.prepare('SELECT * FROM inventario WHERE id = ?').get(req.params.id) as any;
  if (!item) return res.status(404).json({ error: 'Ítem no encontrado' });

  db.prepare(`
    UPDATE inventario
    SET condicion = ?, observaciones = COALESCE(?, observaciones), updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(condicion, observaciones || null, item.id);

  registrarBitacora({
    carrera_id: item.carrera_id,
    usuario_nombre: req.user?.nombre || 'Personal autorizado',
    usuario_id: req.user?.id,
    accion: 'Condición de activo modificada',
    entidad: 'INVENTARIO',
    entidad_id: item.id,
    folio_afectado: item.codigo_patrimonial,
    valor_anterior: item.condicion,
    valor_nuevo: condicion,
    detalles: observaciones
  });

  res.json({ success: true, condicion });
});

// 5. Registrar movimiento manual (Entrada, Ajuste, Baja, etc.)
router.post('/:id/movimiento', (req: Request, res: Response) => {
  const {
    tipo_movimiento,
    cantidad,
    motivo,
    referencia_folio,
    ubicacion_destino_id
  } = req.body;

  const item = db.prepare('SELECT * FROM inventario WHERE id = ?').get(req.params.id) as any;
  if (!item) return res.status(404).json({ error: 'Ítem no encontrado' });

  try {
    const resultado = registrarMovimientoKardex({
      inventario_id: item.id,
      carrera_id: item.carrera_id,
      tipo_movimiento: tipo_movimiento as TipoMovimiento,
      cantidad: Number(cantidad),
      motivo,
      referencia_folio,
      ubicacion_destino_id,
      usuario_id: req.user?.id || 'usr-admin',
      usuario_nombre: req.user?.nombre || 'Usuario autorizado'
    });

    res.json({
      success: true,
      mensaje: 'Movimiento registrado correctamente en el Kardex.',
      resultado
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
