import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';
import { registrarBitacora } from '../services/bitacoraService.js';

const router = Router();
router.use(requireAuth);

router.get('/', (req: Request, res: Response) => {
  const { carrera_id, estado, categoria, buscar } = req.query;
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

  if (buscar) {
    query += ' AND (q.folio LIKE ? OR q.descripcion LIKE ? OR u.nombre LIKE ?)';
    const termino = `%${buscar}%`;
    params.push(termino, termino, termino);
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
  `).get(req.params.id, req.params.id) as any;

  if (!queja) return res.status(404).json({ error: 'Queja no encontrada' });
  if (req.user?.rol_codigo !== 'ADMIN_GENERAL' && queja.carrera_id !== req.user?.carrera_id) {
    return res.status(403).json({ error: 'La queja pertenece a otra carrera.' });
  }
  res.json(queja);
});

router.patch('/:id/resolver', (req: Request, res: Response) => {
  const { resolucion_texto, estado = 'RESUELTA' } = req.body;
  if (!['RECIBIDA', 'EN_REVISION', 'EN_ATENCION', 'RESUELTA', 'CERRADA'].includes(estado)) {
    return res.status(400).json({ error: 'Estado de queja inválido.' });
  }
  if (typeof resolucion_texto !== 'string' || (['RESUELTA', 'CERRADA'].includes(estado) && !resolucion_texto.trim())) {
    return res.status(400).json({ error: 'Escribe una respuesta para resolver o cerrar la queja.' });
  }
  const queja = db.prepare('SELECT * FROM quejas WHERE id = ?').get(req.params.id) as any;
  if (!queja) return res.status(404).json({ error: 'Queja no encontrada' });
  if (req.user?.rol_codigo !== 'ADMIN_GENERAL' && queja.carrera_id !== req.user?.carrera_id) {
    return res.status(403).json({ error: 'La queja pertenece a otra carrera.' });
  }

  db.prepare(`
    UPDATE quejas
    SET resolucion_texto = ?, estado = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(resolucion_texto, estado, queja.id);

  registrarBitacora({
    carrera_id: queja.carrera_id,
    usuario_nombre: req.user?.nombre || 'Coordinación',
    usuario_id: req.user?.id,
    accion: estado === 'RESUELTA' ? 'Queja resuelta' : 'Atención de queja actualizada',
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
