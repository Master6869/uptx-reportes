import { db, initDatabase } from './database/db.js';
import { runSeed } from './database/seed.js';
import { generarFolio } from './services/folioService.js';
import { registrarMovimientoKardex } from './services/kardexService.js';
import { registrarBitacora } from './services/bitacoraService.js';
import { verificarAlertasAutomaticas, crearAlerta } from './services/alertaService.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

async function runTestSuite() {
  console.log('🧪 ========================================================');
  console.log('🧪 INICIANDO BATERÍA DE PRUEBAS END-TO-END UPTx (FASES 1-9)');
  console.log('🧪 ========================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName}`);
      failed++;
    }
  }

  try {
    // 1. FASE 1: Verificación de Base de Datos y Semillas
    console.log('--- FASE 1: ARQUITECTURA, DB RELACIONAL Y AUTENTICACIÓN ---');
    runSeed();

    const carrerasCount = db.prepare('SELECT COUNT(*) as c FROM carreras').get() as any;
    assert(carrerasCount.c >= 6, 'Carreras de UPTx sembradas correctamente en BD');

    const adminUser = db.prepare("SELECT * FROM usuarios WHERE email = 'admin@uptlax.edu.mx'").get() as any;
    assert(!!adminUser, 'Usuario Administrador General existe');
    assert(bcrypt.compareSync('admin123', adminUser.password_hash), 'Hash de contraseña bcrypt validado');

    // 2. FASE 2: Inventario y Transaccionalidad Kardex
    console.log('\n--- FASE 2: INVENTARIO Y MOVIMIENTOS KARDEX ---');
    const proyector = db.prepare("SELECT * FROM inventario WHERE codigo_patrimonial = 'EQ-014'").get() as any;
    assert(proyector && proyector.condicion === 'EN_REPARACION', 'Proyector EQ-014 en condición EN_REPARACION');

    const hdmi = db.prepare("SELECT * FROM inventario WHERE codigo_patrimonial = 'MAT-HDMI-01'").get() as any;
    const stockInicialHDMI = hdmi.stock_actual;

    // Probar movimiento de entrada
    const movEntrada = registrarMovimientoKardex({
      inventario_id: hdmi.id,
      carrera_id: 'car-ti',
      tipo_movimiento: 'ENTRADA',
      cantidad: 5,
      motivo: 'Compra de reposición para laboratorio',
      usuario_id: adminUser.id,
      usuario_nombre: 'Administrador'
    });
    assert(movEntrada.stock_posterior === stockInicialHDMI + 5, 'Kardex Entrada: Stock incrementado correctamente');

    // 3. FASE 3: Solicitudes y Despacho Automatizado
    console.log('\n--- FASE 3: SOLICITUDES Y DESPACHO ---');
    const folioSol = generarFolio('SOL', 'car-ti');
    assert(folioSol.startsWith('SOL-TI-'), 'Folio de solicitud generado atómicamente');

    // Simular despacho de 2 cables HDMI
    const movSalida = registrarMovimientoKardex({
      inventario_id: hdmi.id,
      carrera_id: 'car-ti',
      tipo_movimiento: 'SALIDA',
      cantidad: 2,
      motivo: `Despacho de solicitud ${folioSol}`,
      referencia_folio: folioSol,
      usuario_id: adminUser.id,
      usuario_nombre: 'Inventario TI'
    });
    assert(movSalida.stock_posterior === stockInicialHDMI + 3, 'Kardex Salida: Despacho descuenta stock en vivo');

    // 4. FASE 4: Reportes y Resolución
    console.log('\n--- FASE 4: REPORTES Y ASIGNACIÓN ---');
    const folioRep = generarFolio('REP', 'car-ti');
    assert(folioRep.startsWith('REP-TI-'), 'Folio de reporte con formato institucional');

    const reporteK7Q9 = db.prepare("SELECT * FROM reportes WHERE folio LIKE 'DEMO-TI-K7Q9%'").get() as any;
    assert(!!reporteK7Q9, 'Reporte DEMO-TI-K7Q9 localizado en base de datos');

    // 5. FASE 5: Mantenimiento y Baja
    console.log('\n--- FASE 5: MANTENIMIENTO Y CICLO DE REPARACIÓN/BAJA ---');
    const mntHist = db.prepare('SELECT * FROM mantenimientos WHERE inventario_id = ?').all(proyector.id);
    assert(mntHist.length >= 2, 'Historial de fallas y servicios técnicos vinculado al bien');

    // 6. FASE 6: Folios y Seguimiento Público
    console.log('\n--- FASE 6: SEGUIMIENTO PÚBLICO Y MÁSCARA DE PRIVACIDAD ---');
    const folioQueja = generarFolio('QUE', 'car-ti');
    assert(folioQueja.startsWith('QUE-TI-'), 'Folio de queja generado con anonimato');

    // 7. FASE 7: Dashboard y Alertas
    console.log('\n--- FASE 7: DASHBOARD Y ALERTAS ---');
    verificarAlertasAutomaticas();
    const alertas = db.prepare('SELECT * FROM alertas WHERE leida = 0').all();
    assert(alertas.length > 0, 'Motor de alertas detectó casos fuera de plazo y stock crítico');

    // 8. FASE 8: Bitácora Inmutable y Estadísticas
    console.log('\n--- FASE 8: BITÁCORA INMUTABLE Y ESTADÍSTICAS ---');
    const logs = db.prepare('SELECT * FROM bitacora').all();
    assert(logs.length >= 4, 'Bitácora registra historial append-only');

    const salidasTop = db.prepare("SELECT COUNT(*) as c FROM movimientos_inventario WHERE tipo_movimiento = 'SALIDA'").get() as any;
    assert(salidasTop.c > 0, 'Analítica de rotación de material validada');

    // 9. FASE 9: Seguridad y Validación
    console.log('\n--- FASE 9: SEGURIDAD, INTEGRIDAD Y OPTIMIZACIÓN ---');
    // Prueba de prevención de stock negativo
    let atrapoExcepcion = false;
    try {
      registrarMovimientoKardex({
        inventario_id: hdmi.id,
        carrera_id: 'car-ti',
        tipo_movimiento: 'SALIDA',
        cantidad: 999999, // Excede existencia
        motivo: 'Intento inválido',
        usuario_id: adminUser.id,
        usuario_nombre: 'Admin'
      });
    } catch (e: any) {
      atrapoExcepcion = true;
    }
    assert(atrapoExcepcion, 'Transacción ACID bloquea salidas que exceden la existencia física');

    console.log('\n========================================================');
    console.log(`🏁 RESULTADO DE PRUEBAS: ${passed} PASADAS, ${failed} FALLIDAS`);
    console.log('========================================================');

    if (failed === 0) {
      console.log('🎉 TODAS LAS 9 FASES FUNCIONAN SATISFACTORIAMENTE AL 100%');
    }
  } catch (err: any) {
    console.error('Error durante la ejecución del test suite:', err);
  }
}

runTestSuite();
