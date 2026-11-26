import { db } from '../database/db.js';
import crypto from 'crypto';
import { registrarBitacora } from './bitacoraService.js';
import { crearAlerta } from './alertaService.js';

export type TipoMovimiento = 'ENTRADA' | 'SALIDA' | 'AJUSTE' | 'TRASLADO' | 'BAJA' | 'DEVOLUCION';

export interface RegistrarMovimientoDTO {
  inventario_id: string;
  carrera_id: string;
  tipo_movimiento: TipoMovimiento;
  cantidad: number;
  motivo: string;
  referencia_folio?: string;
  ubicacion_destino_id?: string;
  usuario_id: string;
  usuario_nombre: string;
}

export function registrarMovimientoKardex(dto: RegistrarMovimientoDTO) {
  if (dto.cantidad <= 0) {
    throw new Error('La cantidad de movimiento debe ser mayor a cero.');
  }

  // Ejecutar dentro de una transacción SQLite estricta
  const runTx = db.transaction(() => {
    // 1. Obtener estado actual del activo
    const item = db.prepare(`
      SELECT id, nombre, codigo_patrimonial, stock_actual, stock_minimo, ubicacion_id, carrera_id
      FROM inventario
      WHERE id = ?
    `).get(dto.inventario_id) as any;

    if (!item) {
      throw new Error(`Ítem de inventario con ID ${dto.inventario_id} no encontrado.`);
    }

    const stockAnterior = item.stock_actual;
    let stockPosterior = stockAnterior;

    if (dto.tipo_movimiento === 'ENTRADA' || dto.tipo_movimiento === 'DEVOLUCION') {
      stockPosterior = stockAnterior + dto.cantidad;
    } else if (dto.tipo_movimiento === 'SALIDA' || dto.tipo_movimiento === 'BAJA') {
      if (stockAnterior < dto.cantidad) {
        throw new Error(
          `Existencia insuficiente. Stock actual: ${stockAnterior}, requerido: ${dto.cantidad}`
        );
      }
      stockPosterior = stockAnterior - dto.cantidad;
    } else if (dto.tipo_movimiento === 'AJUSTE') {
      // En ajuste la cantidad representa el nuevo valor real de auditoría física
      stockPosterior = dto.cantidad;
    } else if (dto.tipo_movimiento === 'TRASLADO') {
      // El stock global no cambia, pero actualiza ubicación
      if (!dto.ubicacion_destino_id) {
        throw new Error('Debe especificar la ubicación de destino para un traslado.');
      }
      db.prepare(`
        UPDATE inventario
        SET ubicacion_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(dto.ubicacion_destino_id, item.id);
    }

    // 2. Si hubo cambio en stock, actualizar tabla inventario
    if (stockAnterior !== stockPosterior) {
      const updateStmt = db.prepare(`
        UPDATE inventario
        SET stock_actual = ?,
            condicion = CASE WHEN ? = 'BAJA' THEN 'DE_BAJA' ELSE condicion END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `);
      updateStmt.run(stockPosterior, dto.tipo_movimiento, item.id);
    }

    // 3. Registrar en movimientos_inventario (Kardex)
    const movId = 'mov-' + crypto.randomUUID();
    db.prepare(`
      INSERT INTO movimientos_inventario (
        id, inventario_id, carrera_id, tipo_movimiento, cantidad,
        stock_anterior, stock_posterior, motivo, referencia_folio,
        ubicacion_origen_id, ubicacion_destino_id, usuario_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `).run(
      movId,
      item.id,
      dto.carrera_id,
      dto.tipo_movimiento,
      dto.cantidad,
      stockAnterior,
      stockPosterior,
      dto.motivo,
      dto.referencia_folio || null,
      item.ubicacion_id,
      dto.ubicacion_destino_id || null,
      dto.usuario_id
    );

    // 4. Registrar en Bitácora inmutable
    registrarBitacora({
      carrera_id: dto.carrera_id,
      usuario_nombre: dto.usuario_nombre,
      usuario_id: dto.usuario_id,
      accion: `Movimiento de inventario: ${dto.tipo_movimiento}`,
      entidad: 'INVENTARIO',
      entidad_id: item.id,
      folio_afectado: dto.referencia_folio || item.codigo_patrimonial,
      valor_anterior: `Stock: ${stockAnterior}`,
      valor_nuevo: `Stock: ${stockPosterior}`,
      detalles: `Cantidad: ${dto.cantidad}. Motivo: ${dto.motivo}`
    });

    // 5. Verificar regla de stock mínimo para generar alerta
    if (stockPosterior <= item.stock_minimo) {
      const agotado = stockPosterior <= 0;
      crearAlerta({
        carrera_id: dto.carrera_id,
        tipo_alerta: agotado ? 'STOCK_AGOTADO' : 'STOCK_BAJO',
        mensaje: `${agotado ? 'Stock agotado' : 'Stock bajo'} para "${item.nombre}" (${item.codigo_patrimonial}): ${stockPosterior} restantes.`,
        entidad_tipo: 'INVENTARIO',
        entidad_id: item.id,
        folio_referencia: item.codigo_patrimonial,
        nivel: agotado ? 'CRITICAL' : 'WARNING'
      });
    }

    return {
      movimiento_id: movId,
      stock_anterior: stockAnterior,
      stock_posterior: stockPosterior,
      item_id: item.id
    };
  });

  return runTx();
}
