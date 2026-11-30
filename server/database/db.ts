import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'uptx_sistema.sqlite');

export const db = new Database(DB_PATH);

// Habilitar WAL mode y foreign keys para máxima integridad y concurrencia
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);
  ensureInstitutionalLocations();
  console.log('✅ Base de datos SQLite inicializada con éxito (WAL + FKs habilitados)');
}

// Catálogo confirmado para la presentación beta; conservar registros históricos.
export function ensureInstitutionalLocations() {
  const insert = db.prepare(`
    INSERT INTO ubicaciones (id, carrera_id, nombre, edificio)
    SELECT 'ub-' || c.id || '-beta-' || @clave, c.id, @nombre, 'Edificio de Tecnologías de la Información'
    FROM carreras c WHERE c.codigo = 'TI'
    ON CONFLICT(id) DO UPDATE SET nombre = excluded.nombre, activo = 1
  `);
  db.transaction(() => {
    db.prepare(`
      UPDATE ubicaciones SET activo = 0
      WHERE carrera_id IN (SELECT id FROM carreras WHERE codigo = 'TI')
         OR id = 'ub-' || carrera_id || '-ud' || substr(nombre, 3)
    `).run();
    for (const [clave, nombre] of [
      ['cisco', 'Laboratorio de CISCO'],
      ['open-code', 'Laboratorio de Open Code'],
      ['mac', 'Laboratorio de MAC'],
      ['planta-baja', 'Salones de planta baja'],
      ['planta-alta', 'Salones de planta alta'],
    ]) {
      insert.run({ clave, nombre });
    }
    // Distribución de ejemplo autorizada para la beta, solo en activos con ubicación antigua.
    const activos = db.prepare(`
      SELECT i.id, i.carrera_id FROM inventario i
      JOIN ubicaciones u ON u.id = i.ubicacion_id
      JOIN carreras c ON c.id = i.carrera_id
      WHERE c.codigo = 'TI' AND u.activo = 0 ORDER BY i.codigo_patrimonial
    `).all() as { id: string; carrera_id: string }[];
    const claves = ['cisco', 'open-code', 'mac', 'planta-baja', 'planta-alta'];
    const actualizar = db.prepare('UPDATE inventario SET ubicacion_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    activos.forEach((activo, index) => {
      actualizar.run(`ub-${activo.carrera_id}-beta-${claves[index % claves.length]}`, activo.id);
    });
  })();
}

export default db;
