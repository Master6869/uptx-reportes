import assert from 'node:assert/strict';
import express from 'express';
import { db } from './database/db.js';
import { generateToken } from './middleware/auth.js';
import publicRoutes from './routes/public.routes.js';
import quejasRoutes from './routes/quejas.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';

// Revert all test records, including audit entries, without reseeding the database.
const app = express();
app.use(express.json());
app.use('/api/public', publicRoutes);
app.use('/api/quejas', quejasRoutes);
app.use('/api/dashboard', dashboardRoutes);
const server = app.listen(0, '127.0.0.1');
await new Promise<void>((resolve) => server.once('listening', resolve));
const address = server.address() as { port: number };
const base = `http://127.0.0.1:${address.port}`;
const user = db.prepare('SELECT * FROM usuarios WHERE carrera_id = ? LIMIT 1').get('car-ti') as any;
assert.ok(user, 'Requires a TI demo user');
const token = generateToken({ ...user, rol_codigo: 'COORDINADOR_CARRERA' });
const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
db.exec('BEGIN');
try {
  const createdResponse = await fetch(`${base}/api/public/quejas`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ carrera_id: 'car-ti', categoria: 'SERVICIO', descripcion: 'regression-queja-visible', es_anonimo: true, prioridad: 'CRITICA' }),
  });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json() as any;
  const list = await fetch(`${base}/api/quejas?carrera_id=car-ti&estado=RECIBIDA&buscar=${created.folio}`, { headers });
  assert.equal(list.status, 200);
  const rows = await list.json() as any[];
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, created.id);
  const detail = await fetch(`${base}/api/quejas/${created.id}`, { headers });
  assert.equal(detail.status, 200);
  assert.equal((await detail.json() as any).descripcion, 'regression-queja-visible');
  const wrongSearch = await fetch(`${base}/api/quejas?buscar=nonexistent-unique-regression`, { headers });
  assert.deepEqual(await wrongSearch.json(), []);
  const summary = await fetch(`${base}/api/dashboard/resumen?carrera_id=car-ti`, { headers });
  assert.equal(summary.status, 200);
  assert.ok(Array.isArray((await summary.json() as any).prioridad_atencion));
  const invalid = await fetch(`${base}/api/quejas/${created.id}/resolver`, { method: 'PATCH', headers, body: JSON.stringify({ estado: 'INVALIDO', resolucion_texto: '' }) });
  assert.equal(invalid.status, 400);
  const saved = await fetch(`${base}/api/quejas/${created.id}/resolver`, { method: 'PATCH', headers, body: JSON.stringify({ estado: 'RESUELTA', resolucion_texto: 'Respuesta de prueba' }) });
  assert.equal(saved.status, 200);
  const resolved = await fetch(`${base}/api/quejas?estado=RESUELTA&buscar=${created.folio}`, { headers });
  assert.equal((await resolved.json() as any[])[0].estado, 'RESUELTA');
  const tracking = await fetch(`${base}/api/public/seguimiento/${created.folio}`);
  const result = await tracking.json() as any;
  assert.equal(result.estado, 'RESUELTA');
  assert.equal(result.mensaje_publico, 'Respuesta de prueba');
  const unauthenticated = await fetch(`${base}/api/quejas`);
  assert.equal(unauthenticated.status, 401);
  console.log('PASS: public submission, administrative list/search/filter/detail, summary, resolution, public tracking and authentication');
} finally {
  db.exec('ROLLBACK');
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  db.close();
}
