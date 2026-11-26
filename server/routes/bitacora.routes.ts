import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// Bitácora inmutable de solo lectura con filtros
router.get('/', (req: Request, res: Response) => {
  const { carrera_id, entidad, buscar } = req.query;
  let query = `
    SELECT b.*, c.nombre as carrera_nombre
    FROM bitacora b
    LEFT JOIN carreras c ON b.carrera_id = c.id
    WHERE 1=1
  `;
  const params: any[] = [];

  const userCarrera = req.user?.rol_codigo === 'ADMIN_GENERAL' ? carrera_id : (req.user?.carrera_id || carrera_id);
  if (userCarrera) {
    query += ' AND b.carrera_id = ?';
    params.push(userCarrera);
  }
  if (entidad && entidad !== 'Todas') {
    query += ' AND b.entidad = ?';
    params.push(entidad);
  }
  if (buscar) {
    query += ' AND (b.folio_afectado LIKE ? OR b.accion LIKE ? OR b.usuario_nombre LIKE ? OR b.detalles LIKE ?)';
    const term = `%${buscar}%`;
    params.push(term, term, term, term);
  }

  query += ' ORDER BY b.created_at DESC LIMIT 100';
  const logs = db.prepare(query).all(...params);
  res.json(logs);
});

export default router;
