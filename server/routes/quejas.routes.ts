import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';
import { registrarBitacora } from '../services/bitacoraService.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req: Request, res: Response) => {
  const { carrera_id, estado, categoria } = req.query;
  let query = `
    SELECT q.*, c.nombre as carrera_nombre, u.nombre as ubicacion_nombre,
           usr.nombre as responsable_nombre
    FROM quejas q
    JOIN carreras c ON q.carrera_id = c.id
    LEFT JOIN ubicaciones u ON q.ubicacion_id = u.id
    LEFT JOIN usuarios usr ON q.responsable_id = usr.id
    WHERE 1=1
  `;
  const params: any[] = [];

  const userCarrera = req.user?.rol_codigo === 'ADMIN_GENERAL' ? carrera_id : (req.user?.carrera_id || carrera_id);
  if (userCarrera) {
    query += ' AND q.carrera_id = ?';
    params.push(userCarrera);
  }
  if (estado && estado !== 'Todos') {
    query += ' AND q.estado = ?';
    params.push(estado);
  }
  if (categoria && categoria !== 'Todas') {
    query += ' AND q.categoria = ?';
    params.push(categoria);
  }

  query += ' ORDER BY q.created_at DESC';
  const quejas = db.prepare(query).all(...params);
  res.json(quejas);
});

router.get('/:id', (req: Request, res: Response) => {
  const queja = db.prepare(`
    SELECT q.*, c.nombre as carrera_nombre, u.nombre as ubicacion_nombre,
           usr.nombre as responsable_nombre
    FROM quejas q
    JOIN carreras c ON q.carrera_id = c.id
    LEFT JOIN ubicaciones u ON q.ubicacion_id = u.id
    LEFT JOIN usuarios usr ON q.responsable_id = usr.id
    WHERE q.id = ? OR q.folio = ?
  `).get(req.params.id, req.params.id);

  if (!queja) return res.status(404).json({ error: 'Queja no encontrada' });
  res.json(queja);
});

router.patch('/:id/resolver', (req: Request, res: Response) => {
  const { resolucion_texto, estado = 'RESUELTA' } = req.body;
  const queja = db.prepare('SELECT * FROM quejas WHERE id = ?').get(req.params.id) as any;
  if (!queja) return res.status(404).json({ error: 'Queja no encontrada' });

  db.prepare(`
    UPDATE quejas
    SET resolucion_texto = ?, estado = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(resolucion_texto, estado, queja.id);

  registrarBitacora({
    carrera_id: queja.carrera_id,
    usuario_nombre: req.user?.nombre || 'Coordinación',
    usuario_id: req.user?.id,
    accion: 'Queja resuelta',
    entidad: 'QUEJA',
    entidad_id: queja.id,
    folio_afectado: queja.folio,
    valor_anterior: queja.estado,
    valor_nuevo: estado,
    detalles: resolucion_texto
  });

  res.json({ success: true, estado });
});

export default router;
