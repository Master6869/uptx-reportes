import { db } from '../database/db.js';
import crypto from 'crypto';

export interface BitacoraParams {
  carrera_id?: string | null;
  usuario_nombre: string;
  usuario_id?: string | null;
  accion: string;
  entidad: 'REPORTE' | 'SOLICITUD' | 'INVENTARIO' | 'MANTENIMIENTO' | 'QUEJA';
  entidad_id: string;
  folio_afectado?: string | null;
  valor_anterior?: string | null;
  valor_nuevo?: string | null;
  detalles?: string | null;
  ip_address?: string | null;
}

export function registrarBitacora(params: BitacoraParams): void {
  const id = 'bit-' + crypto.randomUUID();
  const stmt = db.prepare(`
    INSERT INTO bitacora (
      id, carrera_id, usuario_nombre, usuario_id, accion,
      entidad, entidad_id, folio_afectado, valor_anterior,
      valor_nuevo, detalles, ip_address, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `);

  stmt.run(
    id,
    params.carrera_id || null,
    params.usuario_nombre,
    params.usuario_id || null,
    params.accion,
    params.entidad,
    params.entidad_id,
    params.folio_afectado || null,
    params.valor_anterior || null,
    params.valor_nuevo || null,
    params.detalles || null,
    params.ip_address || null
  );
}
