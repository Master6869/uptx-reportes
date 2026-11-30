import bcrypt from 'bcryptjs';
import { db, initDatabase, ensureInstitutionalLocations } from './db.js';

export function runSeed() {
  console.log('🌱 Inicializando esquema y sembrando datos UPTx...');
  initDatabase();

  const clear = () => {
    // Limpiar en orden respetando FKs
    const tables = [
      'bitacora', 'alertas', 'mantenimientos', 'quejas', 'reportes',
      'solicitud_detalles', 'solicitudes', 'movimientos_inventario',
      'inventario', 'usuarios', 'roles', 'categorias', 'ubicaciones', 'carreras'
    ];
    for (const t of tables) {
      db.prepare(`DELETE FROM ${t}`).run();
    }
  };

  clear();

  // 1. Carreras
  const insertCarrera = db.prepare(`
    INSERT INTO carreras (id, codigo, nombre, color_hex, activo)
    VALUES (?, ?, ?, ?, 1)
  `);
  insertCarrera.run('car-ti', 'TI', 'Tecnologías de la Información', '#A7250D');
  insertCarrera.run('car-im', 'IM', 'Ingeniería Mecatrónica', '#1E40AF');
  insertCarrera.run('car-ii', 'II', 'Ingeniería Industrial', '#047857');
  insertCarrera.run('car-ib', 'IB', 'Ingeniería en Biotecnología', '#7C2D12');
  insertCarrera.run('car-iq', 'IQ', 'Ingeniería Química', '#4338CA');
  insertCarrera.run('car-isa', 'ISA', 'Sistemas Automotrices', '#B45309');

  // 2. Roles
  const insertRol = db.prepare(`
    INSERT INTO roles (id, codigo, nombre, descripcion)
    VALUES (?, ?, ?, ?)
  `);
  insertRol.run('rol-admin', 'ADMIN_GENERAL', 'Administrador General', 'Acceso global a todas las carreras y auditoría');
  insertRol.run('rol-coord', 'COORDINADOR_CARRERA', 'Coordinador de Carrera', 'Gestión, asignación y aprobación dentro de su carrera');
  insertRol.run('rol-inv', 'RESP_INVENTARIO', 'Responsable de Inventario', 'Control de existencias, almacén y movimientos Kardex');
  insertRol.run('rol-tec', 'TECNICO_MANTENIMIENTO', 'Técnico de Mantenimiento', 'Diagnóstico, reparaciones y resoluciones técnicas');

  // 3. Usuarios
  const passwordHash = bcrypt.hashSync('admin123', 10);
  const insertUsuario = db.prepare(`
    INSERT INTO usuarios (id, carrera_id, rol_id, nombre, email, password_hash, cargo)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertUsuario.run('usr-admin', null, 'rol-admin', 'Julio César Báez Silverio', 'admin@uptlax.edu.mx', passwordHash, 'Administrador del Sistema');
  insertUsuario.run('usr-coord-ti', 'car-ti', 'rol-coord', 'Coordinación TI', 'coordinador.ti@uptlax.edu.mx', passwordHash, 'Coordinador de Carrera');
  insertUsuario.run('usr-soporte-ti', 'car-ti', 'rol-tec', 'Soporte de TI', 'soporte.ti@uptlax.edu.mx', passwordHash, 'Técnico Especialista');
  insertUsuario.run('usr-inv-ti', 'car-ti', 'rol-inv', 'Almacén e Inventario TI', 'inventario.ti@uptlax.edu.mx', passwordHash, 'Encargado de Inventario');

  // 4. Ubicaciones
  const insertUbicacion = db.prepare(`
    INSERT INTO ubicaciones (id, carrera_id, nombre, edificio)
    VALUES (?, ?, ?, ?)
  `);
  insertUbicacion.run('ub-lab1', 'car-ti', 'Laboratorio 1', 'Edificio de Cómputo');
  insertUbicacion.run('ub-lab2', 'car-ti', 'Laboratorio 2', 'Edificio de Cómputo');
  insertUbicacion.run('ub-lab-comp2', 'car-ti', 'Laboratorio de cómputo 2', 'Edificio de Cómputo');
  insertUbicacion.run('ub-lab3', 'car-ti', 'Laboratorio 3', 'Edificio de Cómputo');
  insertUbicacion.run('ub-aula-b101', 'car-ti', 'Aula B-101', 'Edificio B');
  insertUbicacion.run('ub-almacen', 'car-ti', 'Almacén General TI', 'Edificio A');

  // 5. Categorías
  ensureInstitutionalLocations();

  const insertCategoria = db.prepare(`
    INSERT INTO categorias (id, nombre, tipo_activo)
    VALUES (?, ?, ?)
  `);
  insertCategoria.run('cat-av', 'Equipo audiovisual', 'EQUIPO');
  insertCategoria.run('cat-comp', 'Equipo de cómputo', 'EQUIPO');
  insertCategoria.run('cat-mob', 'Mobiliario', 'MOBILIARIO');
  insertCategoria.run('cat-mat', 'Materiales y conectores', 'MATERIAL');
  insertCategoria.run('cat-con', 'Consumibles', 'CONSUMIBLE');

  // 6. Inventario (Fiel a pantallas pág 16 y 17 del PDF)
  const insertItem = db.prepare(`
    INSERT INTO inventario (
      id, codigo_patrimonial, nombre, tipo_activo, categoria_id, carrera_id,
      ubicacion_id, condicion, stock_actual, stock_minimo, unidad_medida, marca_modelo, observaciones
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertItem.run(
    'inv-eq-014', 'EQ-014', 'Proyector', 'EQUIPO', 'cat-av', 'car-ti',
    'ub-lab2', 'EN_REPARACION', 1, 0, 'pieza', 'Epson PowerLite X49', 'Equipo de proyección para clases multimedia'
  );
  insertItem.run(
    'inv-eq-021', 'EQ-021', 'Computadora', 'EQUIPO', 'cat-comp', 'car-ti',
    'ub-lab1', 'OPERATIVO', 1, 0, 'pieza', 'Dell OptiPlex 7080 i7', 'Estación de trabajo para prácticas de desarrollo'
  );
  insertItem.run(
    'inv-mob-008', 'MOB-008', 'Silla de laboratorio', 'MOBILIARIO', 'cat-mob', 'car-ti',
    'ub-lab2', 'CON_DANO', 1, 0, 'pieza', 'Ergonómica con ruedas', 'Presenta tornillería y base floja'
  );
  insertItem.run(
    'inv-eq-030', 'EQ-030', 'Monitor', 'EQUIPO', 'cat-comp', 'car-ti',
    'ub-lab3', 'OPERATIVO', 1, 0, 'pieza', 'Samsung 24\" FHD', 'Monitor secundario de desarrollo'
  );
  insertItem.run(
    'inv-mat-hdmi', 'MAT-HDMI-01', 'Cable HDMI 2.0 (3m)', 'MATERIAL', 'cat-mat', 'car-ti',
    'ub-almacen', 'OPERATIVO', 12, 10, 'pieza', 'Ugreen blindado 4K', 'Cables de alta definición para proyectores'
  );
  insertItem.run(
    'inv-mat-eth', 'MAT-ETH-CAT6', 'Cable Ethernet Patchcord (5m)', 'MATERIAL', 'cat-mat', 'car-ti',
    'ub-almacen', 'OPERATIVO', 25, 15, 'pieza', 'Panduit Cat6', 'Conectividad de red para laboratorios'
  );
  insertItem.run(
    'inv-con-marc', 'CON-MARC-PLUM', 'Marcadores para Pizarrón (Juego 4)', 'CONSUMIBLE', 'cat-con', 'car-ti',
    'ub-almacen', 'OPERATIVO', 8, 5, 'paquete', 'Expo Dry Erase', 'Insumo para aulas y laboratorios'
  );
  insertItem.run(
    'inv-con-hojas', 'CON-HOJAS-BLAN', 'Hojas Blancas Carta (Paquete 500)', 'CONSUMIBLE', 'cat-con', 'car-ti',
    'ub-almacen', 'OPERATIVO', 3, 6, 'paquete', 'Scribe Ecológico', 'Stock bajo de hojas para reportes impresos'
  );

  // 7. Movimientos iniciales de inventario (Kardex)
  const insertMov = db.prepare(`
    INSERT INTO movimientos_inventario (
      id, inventario_id, carrera_id, tipo_movimiento, cantidad,
      stock_anterior, stock_posterior, motivo, referencia_folio, usuario_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertMov.run('mov-1', 'inv-mat-hdmi', 'car-ti', 'ENTRADA', 20, 0, 20, 'Inventario inicial del semestre', 'FAC-2026-01', 'usr-inv-ti', '2026-09-01 09:00:00');
  insertMov.run('mov-2', 'inv-mat-hdmi', 'car-ti', 'SALIDA', 3, 20, 17, 'Entrega a Docencia para Lab 1', 'SOL-TI-2026-00421', 'usr-inv-ti', '2026-09-15 11:30:00');
  insertMov.run('mov-3', 'inv-mat-hdmi', 'car-ti', 'SALIDA', 5, 17, 12, 'Entrega para equipamiento de cubículos', 'SOL-TI-2026-00433', 'usr-inv-ti', '2026-10-02 14:00:00');

  // 8. Reportes (Fiel a pantallas pág 12, 13, 14 del PDF)
  const insertReporte = db.prepare(`
    INSERT INTO reportes (
      id, folio, carrera_id, tipo_reporte, titulo_asunto, inventario_id,
      ubicacion_id, descripcion, es_anonimo, prioridad, estado,
      fecha_limite, responsable_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Caso 1: DEMO-TI-K7Q9 (Proyector sin encender)
  insertReporte.run(
    'rep-1', 'DEMO-TI-K7Q9-M4PV', 'car-ti', 'EQUIPO_DANADO', 'Proyector sin encender', 'inv-eq-014',
    'ub-lab-comp2', 'El proyector no enciende al conectarlo.', 1, 'ALTA', 'EN_ATENCION',
    '2026-10-06 14:00:00', 'usr-soporte-ti', '2026-10-03 10:20:00', '2026-10-03 11:05:00'
  );

  // Caso 2: DEMO-TI-H2MX (Falla de iluminación - Fuera de plazo)
  insertReporte.run(
    'rep-2', 'DEMO-TI-H2MX', 'car-ti', 'FALLA_ELECTRICA', 'Falla de iluminación', null,
    'ub-aula-b101', 'Parpadeo continuo en las lámparas fluorescentes centrales del aula impidiendo ver el pizarrón.', 1, 'MEDIA', 'EN_ATENCION',
    '2026-10-02 12:00:00', 'usr-soporte-ti', '2026-09-30 08:30:00', '2026-10-01 10:00:00'
  );

  // Caso 3: DEMO-TI-N6R8 (Servicio de laboratorio - En revisión)
  insertReporte.run(
    'rep-3', 'DEMO-TI-N6R8', 'car-ti', 'MANTENIMIENTO', 'Servicio de laboratorio', null,
    'ub-lab3', 'Se solicita revisión de cableado estructurado y canaletas sueltas.', 0, 'MEDIA', 'EN_REVISION',
    '2026-10-07 10:00:00', null, '2026-10-04 15:45:00', '2026-10-04 15:45:00'
  );

  // Caso 4: DEMO-TI-P5AS (Silla con daño - Recibido)
  insertReporte.run(
    'rep-4', 'DEMO-TI-P5AS', 'car-ti', 'MOBILIARIO_DANADO', 'Silla con daño', 'inv-mob-008',
    'ub-lab2', 'La silla MOB-008 tiene una pata rota y tornillo desprendido.', 1, 'BAJA', 'RECIBIDO',
    '2026-10-08 15:00:00', null, '2026-10-05 09:10:00', '2026-10-05 09:10:00'
  );

  // 9. Solicitud de demostración
  const insertSol = db.prepare(`
    INSERT INTO solicitudes (
      id, folio, carrera_id, tipo_solicitud, solicitante_nombre, solicitante_email,
      ubicacion_id, descripcion, prioridad, estado, fecha_limite, responsable_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertSol.run(
    'sol-1', 'SOL-TI-2026-00421', 'car-ti', 'MATERIAL', 'Prof. Juan Pérez Gómez', 'juan.perez@uptlax.edu.mx',
    'ub-lab1', 'Se solicitan 5 cables HDMI y 2 paquetes de plumones para curso de Arquitectura Web.',
    'ALTA', 'APROBADA', '2026-10-09 18:00:00', 'usr-inv-ti', '2026-10-06 11:00:00'
  );

  const insertSolDet = db.prepare(`
    INSERT INTO solicitud_detalles (id, solicitud_id, inventario_id, cantidad_solicitada, cantidad_entregada)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertSolDet.run('soldet-1', 'sol-1', 'inv-mat-hdmi', 5, 0);
  insertSolDet.run('soldet-2', 'sol-1', 'inv-con-marc', 2, 0);

  // 10. Mantenimiento previo y activo para EQ-014 (Fiel a pág 17 del PDF)
  const insertMnt = db.prepare(`
    INSERT INTO mantenimientos (
      id, folio, reporte_id, inventario_id, carrera_id, tipo_mantenimiento,
      estado, diagnostico, acciones_realizadas, tecnico_id, fecha_inicio, fecha_fin, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  // Histórico resuelto: 15 ago 2026 - Limpieza de filtro
  insertMnt.run(
    'mnt-hist-1', 'MNT-TI-2026-00004', null, 'inv-eq-014', 'car-ti', 'PREVENTIVO',
    'REPARADO', 'Filtro saturado de polvo', 'Limpieza profunda de filtro de aire y prueba de lámpara',
    'usr-soporte-ti', '2026-08-15 09:00:00', '2026-08-15 11:30:00', '2026-08-15 08:30:00'
  );
  // Activo: 03 oct 2026 - No enciende al conectarlo
  insertMnt.run(
    'mnt-act-1', 'MNT-TI-2026-00012', 'rep-1', 'inv-eq-014', 'car-ti', 'CORRECTIVO',
    'EN_REPARACION', 'Falla en alimentación eléctrica interna o fusible térmico', 'Diagnóstico en taller y medición de voltajes',
    'usr-soporte-ti', '2026-10-03 11:10:00', null, '2026-10-03 11:05:00'
  );

  // 11. Queja de demostración
  const insertQueja = db.prepare(`
    INSERT INTO quejas (
      id, folio, carrera_id, categoria, ubicacion_id, descripcion, es_anonimo,
      prioridad, estado, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertQueja.run(
    'que-1', 'QUE-TI-2026-00018', 'car-ti', 'SERVICIO', 'ub-lab-comp2',
    'Demora reiterada en la apertura del laboratorio de cómputo los días martes a las 7:00 AM.',
    1, 'MEDIA', 'EN_REVISION', '2026-10-04 07:30:00'
  );

  // 12. Bitácora de cambios (Fiel a pág 14 del PDF)
  const insertBitacora = db.prepare(`
    INSERT INTO bitacora (
      id, carrera_id, usuario_nombre, usuario_id, accion, entidad,
      entidad_id, folio_afectado, valor_anterior, valor_nuevo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertBitacora.run('bit-1', 'car-ti', 'Sistema', null, 'Reporte recibido', 'REPORTE', 'rep-1', 'DEMO-TI-K7Q9-M4PV', null, 'RECIBIDO', '2026-10-03 10:20:00');
  insertBitacora.run('bit-2', 'car-ti', 'Coordinación', 'usr-coord-ti', 'Caso asignado', 'REPORTE', 'rep-1', 'DEMO-TI-K7Q9-M4PV', 'Sin responsable', 'Soporte de TI', '2026-10-03 10:40:00');
  insertBitacora.run('bit-3', 'car-ti', 'Soporte de TI', 'usr-soporte-ti', 'En atención', 'REPORTE', 'rep-1', 'DEMO-TI-K7Q9-M4PV', 'En revisión', 'En atención', '2026-10-03 11:05:00');

  // 13. Alertas (Fiel a pág 18 del PDF: 2 casos fuera de plazo)
  const insertAlerta = db.prepare(`
    INSERT INTO alertas (
      id, carrera_id, tipo_alerta, mensaje, entidad_tipo, entidad_id, folio_referencia, nivel, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAlerta.run(
    'alt-1', 'car-ti', 'SLA_VENCIDO', 'Caso DEMO-TI-H2MX (Falla de iluminación) está fuera de plazo (Límite: 02 oct 12:00)',
    'REPORTE', 'rep-2', 'DEMO-TI-H2MX', 'CRITICAL', '2026-10-02 12:01:00'
  );
  insertAlerta.run(
    'alt-2', 'car-ti', 'SLA_POR_VENCER', 'Caso DEMO-TI-K7Q9 (Proyector sin encender) próximo a vencer (Límite: 06 oct 14:00)',
    'REPORTE', 'rep-1', 'DEMO-TI-K7Q9-M4PV', 'WARNING', '2026-10-05 08:00:00'
  );
  insertAlerta.run(
    'alt-3', 'car-ti', 'STOCK_BAJO', 'Stock crítico de insumo: Hojas Blancas Carta (Existencia: 3, Mínimo: 6)',
    'INVENTARIO', 'inv-con-hojas', 'CON-HOJAS-BLAN', 'WARNING', '2026-10-07 09:00:00'
  );

  ensureInstitutionalLocations();
  console.log('✅ Base de datos sembrada con éxito con datos exactos del prototipo UPTx!');
}

// Ejecutar si se llama directamente
runSeed();
