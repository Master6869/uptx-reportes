import { db } from '../database/db.js';
import crypto from 'crypto';

export type TipoAlerta =
  | 'STOCK_BAJO'
  | 'STOCK_AGOTADO'
  | 'SLA_VENCIDO'
  | 'SLA_POR_VENCER'
  | 'SIN_RESPONSABLE'
  | 'MULTIPLE_FALLA'
  | 'CASO_CRITICO';

export interface AlertaParams {
  carrera_id: string;
  tipo_alerta: TipoAlerta;
  mensaje: string;
  entidad_tipo?: 'INVENTARIO' | 'REPORTE' | 'SOLICITUD' | 'MANTENIMIENTO';
  entidad_id?: string;
  folio_referencia?: string;
  nivel?: 'INFO' | 'WARNING' | 'CRITICAL';
}

export function crearAlerta(params: AlertaParams): void {
  // Evitar duplicar alertas idénticas no leídas
  const existe = db.prepare(`
    SELECT id FROM alertas
    WHERE carrera_id = ? AND tipo_alerta = ? AND entidad_id = ? AND leida = 0
  `).get(params.carrera_id, params.tipo_alerta, params.entidad_id || '');

  if (existe) return;

  const id = 'alt-' + crypto.randomUUID();
  db.prepare(`
    INSERT INTO alertas (
      id, carrera_id, tipo_alerta, mensaje, entidad_tipo,
      entidad_id, folio_referencia, nivel, leida, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
  `).run(
    id,
    params.carrera_id,
    params.tipo_alerta,
    params.mensaje,
    params.entidad_tipo || null,
    params.entidad_id || null,
    params.folio_referencia || null,
    params.nivel || 'WARNING'
  );
}

// Escáner automático de SLAs y condiciones de alerta
export function verificarAlertasAutomaticas(carreraId?: string) {
  const queryCarrera = carreraId ? 'AND carrera_id = ?' : '';
  const paramsCarrera = carreraId ? [carreraId] : [];

  // 1. Reportes y Solicitudes fuera de plazo
  const reportesVencidos = db.prepare(`
    SELECT id, folio, titulo_asunto, fecha_limite, carrera_id
    FROM reportes
    WHERE estado NOT IN ('RESUELTO', 'CERRADO')
      AND fecha_limite IS NOT NULL
      AND datetime(fecha_limite) < datetime('now')
      ${queryCarrera}
  `).all(...paramsCarrera) as any[];

  for (const rep of reportesVencidos) {
    crearAlerta({
      carrera_id: rep.carrera_id,
      tipo_alerta: 'SLA_VENCIDO',
      mensaje: `El reporte ${rep.folio} (${rep.titulo_asunto}) está fuera de plazo.`,
      entidad_tipo: 'REPORTE',
      entidad_id: rep.id,
      folio_referencia: rep.folio,
      nivel: 'CRITICAL',
    });
  }

  // 2. Inventario bajo stock mínimo
  const itemsBajoStock = db.prepare(`
    SELECT id, codigo_patrimonial, nombre, stock_actual, stock_minimo, carrera_id
    FROM inventario
    WHERE tipo_activo IN ('MATERIAL', 'CONSUMIBLE')
      AND stock_actual <= stock_minimo
      ${queryCarrera}
  `).all(...paramsCarrera) as any[];

  for (const item of itemsBajoStock) {
    const agotado = item.stock_actual <= 0;
    crearAlerta({
      carrera_id: item.carrera_id,
      tipo_alerta: agotado ? 'STOCK_AGOTADO' : 'STOCK_BAJO',
      mensaje: `${agotado ? 'Stock agotado' : 'Stock bajo'} para "${item.nombre}" (${item.codigo_patrimonial}): Actual ${item.stock_actual}, Mínimo ${item.stock_minimo}`,
      entidad_tipo: 'INVENTARIO',
      entidad_id: item.id,
      folio_referencia: item.codigo_patrimonial,
      nivel: agotado ? 'CRITICAL' : 'WARNING',
    });
  }
}
