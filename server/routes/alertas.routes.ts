import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';
import { verificarAlertasAutomaticas } from '../services/alertaService.js';

const router = Router();
router.use(requireAuth);

// Listar alertas (Fiel a pág 18 del PDF: ej. "2 casos fuera de plazo")
router.get('/', (req: Request, res: Response) => {
  const carreraId = req.query.carrera_id as string || (req.user?.rol_codigo !== 'ADMIN_GENERAL' ? req.user?.carrera_id : undefined);

  // Escanear antes de responder
  verificarAlertasAutomaticas(carreraId || undefined);

  let query = `
    SELECT a.*, c.nombre as carrera_nombre
    FROM alertas a
    JOIN carreras c ON a.carrera_id = c.id
    WHERE a.leida = 0
  `;
  const params: any[] = [];

  if (carreraId) {
    query += ' AND a.carrera_id = ?';
    params.push(carreraId);
  }

  query += ' ORDER BY a.nivel DESC, a.created_at DESC';
  const alertas = db.prepare(query).all(...params);
  res.json(alertas);
});

// Marcar como leída
router.patch('/:id/leida', (req: Request, res: Response) => {
  db.prepare('UPDATE alertas SET leida = 1 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
