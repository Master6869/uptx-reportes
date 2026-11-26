import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../database/db.js';
import { generateToken, requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Correo institucional y contraseña requeridos' });
  }

  const user = db.prepare(`
    SELECT u.id, u.nombre, u.email, u.password_hash, u.cargo, u.carrera_id,
           r.codigo as rol_codigo, r.nombre as rol_nombre,
           c.codigo as carrera_codigo, c.nombre as carrera_nombre
    FROM usuarios u
    JOIN roles r ON u.rol_id = r.id
    LEFT JOIN carreras c ON u.carrera_id = c.id
    WHERE u.email = ? AND u.activo = 1
  `).get(email.trim().toLowerCase()) as any;

  if (!user) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  const validPassword = bcrypt.compareSync(password, user.password_hash);
  if (!validPassword) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  const payload = {
    id: user.id,
    email: user.email,
    nombre: user.nombre,
    cargo: user.cargo,
    carrera_id: user.carrera_id,
    carrera_codigo: user.carrera_codigo,
    carrera_nombre: user.carrera_nombre,
    rol_codigo: user.rol_codigo,
    rol_nombre: user.rol_nombre,
  };

  const token = generateToken(payload);

  res.json({
    token,
    user: payload,
  });
});

router.get('/me', requireAuth, (req: Request, res: Response) => {
  res.json({ user: req.user });
});

export default router;
