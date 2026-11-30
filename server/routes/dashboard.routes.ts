import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';
import { verificarAlertasAutomaticas } from '../services/alertaService.js';

const router = Router();
router.use(requireAuth);

router.get('/resumen', (req: Request, res: Response) => {
  const carreraId = req.query.carrera_id as string || (req.user?.rol_codigo !== 'ADMIN_GENERAL' ? req.user?.carrera_id : undefined);

  // Ejecutar verificación de alertas en segundo plano
  verificarAlertasAutomaticas(carreraId || undefined);

  const filtroCarrera = carreraId ? 'AND carrera_id = ?' : '';
  const paramsCarrera = carreraId ? [carreraId] : [];

  // 1. Casos abiertos (Reportes no cerrados ni resueltos)
  const abiertosReportes = db.prepare(`
    SELECT COUNT(*) as c FROM reportes
    WHERE estado NOT IN ('RESUELTO', 'CERRADO') ${filtroCarrera}
  `).get(...paramsCarrera) as any;

  const abiertosSolicitudes = db.prepare(`
    SELECT COUNT(*) as c FROM solicitudes
    WHERE estado NOT IN ('ENTREGADA', 'RECHAZADA', 'CERRADA') ${filtroCarrera}
  `).get(...paramsCarrera) as any;

  const abiertosQuejas = db.prepare(`
    SELECT COUNT(*) as c FROM quejas
    WHERE estado NOT IN ('RESUELTA', 'CERRADA') ${filtroCarrera}
  `).get(...paramsCarrera) as any;

  const totalAbiertos = (abiertosReportes?.c || 0) + (abiertosSolicitudes?.c || 0) + (abiertosQuejas?.c || 0);

  // 2. Fuera de plazo (SLA vencido)
  const fueraPlazo = db.prepare(`
    SELECT COUNT(*) as c FROM reportes
    WHERE estado NOT IN ('RESUELTO', 'CERRADO')
      AND fecha_limite IS NOT NULL
      AND datetime(fecha_limite) < datetime('now')
      ${filtroCarrera}
  `).get(...paramsCarrera) as any;

  // 3. Por vencer (Dentro de las próximas 48 horas)
  const porVencer = db.prepare(`
    SELECT COUNT(*) as c FROM reportes
    WHERE estado NOT IN ('RESUELTO', 'CERRADO')
      AND fecha_limite IS NOT NULL
      AND datetime(fecha_limite) >= datetime('now')
      AND datetime(fecha_limite) <= datetime('now', '+48 hours')
      ${filtroCarrera}
  `).get(...paramsCarrera) as any;

  // 4. Inventario con daño o en reparación
  const itemsDanados = db.prepare(`
    SELECT COUNT(*) as c FROM inventario
    WHERE condicion IN ('CON_DANO', 'EN_REPARACION') ${filtroCarrera}
  `).get(...paramsCarrera) as any;

  // 5. Materiales con bajo stock
  const stockCritico = db.prepare(`
    SELECT COUNT(*) as c FROM inventario
    WHERE tipo_activo IN ('MATERIAL', 'CONSUMIBLE')
      AND stock_actual <= stock_minimo ${filtroCarrera}
  `).get(...paramsCarrera) as any;

  // 6. Lista de "Prioridad de atención" (Fiel a pág 12 del PDF)
  const prioridadAtencion = db.prepare(`
    SELECT * FROM (
    SELECT r.id, r.folio, r.titulo_asunto as asunto, r.estado, r.prioridad,
           r.fecha_limite, datetime(r.fecha_limite) < datetime('now') as es_vencido,
           'REPORTE' as tipo_caso, r.created_at
    FROM reportes r
    WHERE r.estado NOT IN ('RESUELTO', 'CERRADO') ${filtroCarrera}
    UNION ALL
    SELECT id, folio, descripcion as asunto, estado, prioridad,
           NULL as fecha_limite, 0 as es_vencido, 'QUEJA' as tipo_caso, created_at
    FROM quejas
    WHERE estado NOT IN ('RESUELTA', 'CERRADA') ${filtroCarrera}
    )
    ORDER BY
      CASE
        WHEN es_vencido = 1 THEN 1
        WHEN prioridad = 'CRITICA' THEN 2
        WHEN prioridad = 'ALTA' THEN 3
        ELSE 4
      END,
      created_at ASC
    LIMIT 6
  `).all(...paramsCarrera, ...paramsCarrera);

  // 7. Actividad reciente de bitácora
  const actividadReciente = db.prepare(`
    SELECT b.id, b.usuario_nombre, b.accion, b.entidad, b.folio_afectado, b.created_at
    FROM bitacora b
    WHERE 1=1 ${filtroCarrera}
    ORDER BY b.created_at DESC
    LIMIT 5
  `).all(...paramsCarrera);

  res.json({
    kpis: {
      casos_abiertos: totalAbiertos,
      por_vencer: porVencer?.c || 0,
      fuera_de_plazo: fueraPlazo?.c || 0,
      equipos_danados: itemsDanados?.c || 0,
      stock_bajo: stockCritico?.c || 0
    },
    prioridad_atencion: prioridadAtencion,
    actividad_reciente: actividadReciente
  });
});

export default router;
