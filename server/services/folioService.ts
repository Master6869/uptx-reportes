import { db } from '../database/db.js';

export type TipoFolio = 'SOL' | 'REP' | 'QUE' | 'MNT';

export function generarFolio(tipo: TipoFolio, carreraId: string): string {
  // Obtener código de carrera
  const carrera = db.prepare('SELECT codigo FROM carreras WHERE id = ?').get(carreraId) as { codigo: string } | undefined;
  const codCarrera = carrera ? carrera.codigo : 'GEN';
  const anio = new Date().getFullYear();

  let count = 0;
  if (tipo === 'SOL') {
    const res = db.prepare('SELECT COUNT(*) as c FROM solicitudes WHERE carrera_id = ?').get(carreraId) as { c: number };
    count = res.c + 1;
  } else if (tipo === 'REP') {
    const res = db.prepare('SELECT COUNT(*) as c FROM reportes WHERE carrera_id = ?').get(carreraId) as { c: number };
    count = res.c + 1;
  } else if (tipo === 'QUE') {
    const res = db.prepare('SELECT COUNT(*) as c FROM quejas WHERE carrera_id = ?').get(carreraId) as { c: number };
    count = res.c + 1;
  } else if (tipo === 'MNT') {
    const res = db.prepare('SELECT COUNT(*) as c FROM mantenimientos WHERE carrera_id = ?').get(carreraId) as { c: number };
    count = res.c + 1;
  }

  const correlativo = String(count).padStart(5, '0');
  return `${tipo}-${codCarrera}-${anio}-${correlativo}`;
}
