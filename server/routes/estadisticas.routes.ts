import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req: Request, res: Response) => {
  const carreraId = req.query.carrera_id as string || (req.user?.rol_codigo !== 'ADMIN_GENERAL' ? req.user?.carrera_id : undefined);
  const filtroCarrera = carreraId ? 'WHERE carrera_id = ?' : '';
  const paramsCarrera = carreraId ? [carreraId] : [];

  // 1. Reportes por estado
  const porEstado = db.prepare(`
    SELECT estado, COUNT(*) as cantidad
    FROM reportes
    ${filtroCarrera}
    GROUP BY estado
  `).all(...paramsCarrera);

  // 2. Reportes por tipo
  const porTipo = db.prepare(`
    SELECT tipo_reporte, COUNT(*) as cantidad
    FROM reportes
    ${filtroCarrera}
    GROUP BY tipo_reporte
  `).all(...paramsCarrera);

  // 3. Inventario por condición
  const inventarioPorCondicion = db.prepare(`
    SELECT condicion, COUNT(*) as cantidad
    FROM inventario
    ${filtroCarrera}
    GROUP BY condicion
  `).all(...paramsCarrera);

  // 4. Materiales más solicitados (Top movimientos de SALIDA)
  const filtroKardex = carreraId ? 'WHERE m.carrera_id = ? AND m.tipo_movimiento = "SALIDA"' : 'WHERE m.tipo_movimiento = "SALIDA"';
  const topMateriales = db.prepare(`
    SELECT i.nombre, i.codigo_patrimonial, SUM(m.cantidad) as total_entregado
    FROM movimientos_inventario m
    JOIN inventario i ON m.inventario_id = i.id
    ${filtroKardex}
    GROUP BY i.id
    ORDER BY total_entregado DESC
    LIMIT 5
  `).all(...paramsCarrera);

  // 5. Total de casos por tipo global (Reportes, Solicitudes, Quejas)
  const totalReportes = db.prepare(`SELECT COUNT(*) as c FROM reportes ${filtroCarrera}`).get(...paramsCarrera) as any;
  const totalSolicitudes = db.prepare(`SELECT COUNT(*) as c FROM solicitudes ${filtroCarrera}`).get(...paramsCarrera) as any;
  const totalQuejas = db.prepare(`SELECT COUNT(*) as c FROM quejas ${filtroCarrera}`).get(...paramsCarrera) as any;
  const totalMantenimientos = db.prepare(`SELECT COUNT(*) as c FROM mantenimientos ${filtroCarrera}`).get(...paramsCarrera) as any;

  res.json({
    totales_globales: {
      reportes: totalReportes?.c || 0,
      solicitudes: totalSolicitudes?.c || 0,
      quejas: totalQuejas?.c || 0,
      mantenimientos: totalMantenimientos?.c || 0,
    },
    por_estado: porEstado,
    por_tipo: porTipo,
    inventario_condicion: inventarioPorCondicion,
    top_materiales: topMateriales,
  });
});

export default router;
