-- Esquema Relacional UPTx - Sistema de Atención, Inventario y Reportes
PRAGMA foreign_keys = ON;

-- 1. Carreras
CREATE TABLE IF NOT EXISTS carreras (
    id TEXT PRIMARY KEY,
    codigo TEXT UNIQUE NOT NULL, -- ej: 'TI', 'IM', 'II'
    nombre TEXT NOT NULL,
    color_hex TEXT DEFAULT '#A7250D',
    activo INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Ubicaciones por Carrera
CREATE TABLE IF NOT EXISTS ubicaciones (
    id TEXT PRIMARY KEY,
    carrera_id TEXT NOT NULL,
    nombre TEXT NOT NULL, -- ej: 'Laboratorio de cómputo 2'
    edificio TEXT,
    activo INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (carrera_id) REFERENCES carreras(id) ON DELETE CASCADE
);

-- 3. Categorías de Activos
CREATE TABLE IF NOT EXISTS categorias (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    tipo_activo TEXT CHECK(tipo_activo IN ('EQUIPO', 'MOBILIARIO', 'MATERIAL', 'CONSUMIBLE')) NOT NULL,
    activo INTEGER DEFAULT 1
);

-- 4. Roles
CREATE TABLE IF NOT EXISTS roles (
    id TEXT PRIMARY KEY,
    codigo TEXT UNIQUE NOT NULL, -- 'ADMIN_GENERAL', 'COORDINADOR_CARRERA', 'RESP_INVENTARIO', 'TECNICO_MANTENIMIENTO'
    nombre TEXT NOT NULL,
    descripcion TEXT
);

-- 5. Usuarios Institucionales
CREATE TABLE IF NOT EXISTS usuarios (
    id TEXT PRIMARY KEY,
    carrera_id TEXT, -- NULL si es ADMIN_GENERAL
    rol_id TEXT NOT NULL,
    nombre TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    cargo TEXT,
    activo INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (carrera_id) REFERENCES carreras(id) ON DELETE SET NULL,
    FOREIGN KEY (rol_id) REFERENCES roles(id)
);

-- 6. Inventario (Equipos, Mobiliario, Materiales, Consumibles)
CREATE TABLE IF NOT EXISTS inventario (
    id TEXT PRIMARY KEY,
    codigo_patrimonial TEXT UNIQUE NOT NULL, -- ej: 'EQ-014', 'MOB-008', 'MAT-HDMI-01'
    nombre TEXT NOT NULL,
    tipo_activo TEXT CHECK(tipo_activo IN ('EQUIPO', 'MOBILIARIO', 'MATERIAL', 'CONSUMIBLE')) NOT NULL,
    categoria_id TEXT NOT NULL,
    carrera_id TEXT NOT NULL,
    ubicacion_id TEXT NOT NULL,
    condicion TEXT CHECK(condicion IN ('OPERATIVO', 'EN_REPARACION', 'CON_DANO', 'DE_BAJA')) DEFAULT 'OPERATIVO',
    stock_actual INTEGER DEFAULT 1,
    stock_minimo INTEGER DEFAULT 0,
    unidad_medida TEXT DEFAULT 'pieza', -- 'pieza', 'metro', 'caja', 'paquete'
    marca_modelo TEXT,
    numero_serie TEXT,
    observaciones TEXT,
    responsable_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (categoria_id) REFERENCES categorias(id),
    FOREIGN KEY (carrera_id) REFERENCES carreras(id) ON DELETE CASCADE,
    FOREIGN KEY (ubicacion_id) REFERENCES ubicaciones(id),
    FOREIGN KEY (responsable_id) REFERENCES usuarios(id)
);

-- 7. Movimientos de Inventario (Kardex Transaccional Inmutable)
CREATE TABLE IF NOT EXISTS movimientos_inventario (
    id TEXT PRIMARY KEY,
    inventario_id TEXT NOT NULL,
    carrera_id TEXT NOT NULL,
    tipo_movimiento TEXT CHECK(tipo_movimiento IN ('ENTRADA', 'SALIDA', 'AJUSTE', 'TRASLADO', 'BAJA', 'DEVOLUCION')) NOT NULL,
    cantidad INTEGER NOT NULL,
    stock_anterior INTEGER NOT NULL,
    stock_posterior INTEGER NOT NULL,
    motivo TEXT NOT NULL,
    referencia_folio TEXT, -- Folio de solicitud, orden de compra o baja
    ubicacion_origen_id TEXT,
    ubicacion_destino_id TEXT,
    usuario_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (inventario_id) REFERENCES inventario(id) ON DELETE CASCADE,
    FOREIGN KEY (carrera_id) REFERENCES carreras(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- 8. Solicitudes (Material, Equipo, Mobiliario, Reposición, Mantenimiento, Otro)
CREATE TABLE IF NOT EXISTS solicitudes (
    id TEXT PRIMARY KEY,
    folio TEXT UNIQUE NOT NULL, -- ej: 'SOL-TI-2026-00042'
    carrera_id TEXT NOT NULL,
    tipo_solicitud TEXT NOT NULL, -- 'MATERIAL', 'EQUIPO', 'MOBILIARIO', 'REPOSICION', 'MANTENIMIENTO', 'OTRO'
    solicitante_nombre TEXT NOT NULL,
    solicitante_email TEXT,
    solicitante_tipo TEXT DEFAULT 'COMUNIDAD', -- 'ESTUDIANTE', 'DOCENTE', 'PERSONAL', 'COMUNIDAD'
    ubicacion_id TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    prioridad TEXT CHECK(prioridad IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA')) DEFAULT 'MEDIA',
    estado TEXT CHECK(estado IN ('RECIBIDA', 'EN_REVISION', 'APROBADA', 'RECHAZADA', 'EN_PREPARACION', 'EN_ATENCION', 'ENTREGADA', 'CERRADA')) DEFAULT 'RECIBIDA',
    fecha_limite DATETIME,
    responsable_id TEXT,
    motivo_rechazo TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (carrera_id) REFERENCES carreras(id) ON DELETE CASCADE,
    FOREIGN KEY (ubicacion_id) REFERENCES ubicaciones(id),
    FOREIGN KEY (responsable_id) REFERENCES usuarios(id)
);

-- 9. Detalles de Solicitud (Líneas de insumos pedidos)
CREATE TABLE IF NOT EXISTS solicitud_detalles (
    id TEXT PRIMARY KEY,
    solicitud_id TEXT NOT NULL,
    inventario_id TEXT NOT NULL,
    cantidad_solicitada INTEGER NOT NULL,
    cantidad_entregada INTEGER DEFAULT 0,
    FOREIGN KEY (solicitud_id) REFERENCES solicitudes(id) ON DELETE CASCADE,
    FOREIGN KEY (inventario_id) REFERENCES inventario(id)
);

-- 10. Reportes de Incidencias / Daños
CREATE TABLE IF NOT EXISTS reportes (
    id TEXT PRIMARY KEY,
    folio TEXT UNIQUE NOT NULL, -- ej: 'DEMO-TI-K7Q9' o 'REP-TI-2026-00231'
    carrera_id TEXT NOT NULL,
    tipo_reporte TEXT NOT NULL, -- 'EQUIPO_DANADO', 'MANTENIMIENTO', 'MOBILIARIO_DANADO', 'FALLA_RED', 'FALLA_ELECTRICA', 'OTRO'
    titulo_asunto TEXT NOT NULL, -- ej: 'Proyector sin encender'
    inventario_id TEXT, -- Equipo relacionado opcional
    ubicacion_id TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    evidencia_url TEXT,
    es_anonimo INTEGER DEFAULT 1,
    contacto_nombre TEXT,
    contacto_email TEXT,
    prioridad TEXT CHECK(prioridad IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA')) DEFAULT 'MEDIA',
    estado TEXT CHECK(estado IN ('RECIBIDO', 'EN_REVISION', 'ASIGNADO', 'EN_ATENCION', 'RESUELTO', 'CERRADO')) DEFAULT 'RECIBIDO',
    fecha_limite DATETIME,
    responsable_id TEXT,
    solucion_texto TEXT,
    fecha_solucion DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (carrera_id) REFERENCES carreras(id) ON DELETE CASCADE,
    FOREIGN KEY (inventario_id) REFERENCES inventario(id) ON DELETE SET NULL,
    FOREIGN KEY (ubicacion_id) REFERENCES ubicaciones(id),
    FOREIGN KEY (responsable_id) REFERENCES usuarios(id)
);

-- 11. Quejas (Canal independiente)
CREATE TABLE IF NOT EXISTS quejas (
    id TEXT PRIMARY KEY,
    folio TEXT UNIQUE NOT NULL, -- ej: 'QUE-TI-2026-00018'
    carrera_id TEXT NOT NULL,
    categoria TEXT NOT NULL, -- 'SERVICIO', 'ATENCION', 'INSTALACION', 'OTRO'
    ubicacion_id TEXT,
    descripcion TEXT NOT NULL,
    evidencia_url TEXT,
    es_anonimo INTEGER DEFAULT 1,
    contacto_nombre TEXT,
    contacto_email TEXT,
    prioridad TEXT CHECK(prioridad IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA')) DEFAULT 'MEDIA',
    estado TEXT CHECK(estado IN ('RECIBIDA', 'EN_REVISION', 'EN_ATENCION', 'RESUELTA', 'CERRADA')) DEFAULT 'RECIBIDA',
    responsable_id TEXT,
    resolucion_texto TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (carrera_id) REFERENCES carreras(id) ON DELETE CASCADE,
    FOREIGN KEY (ubicacion_id) REFERENCES ubicaciones(id),
    FOREIGN KEY (responsable_id) REFERENCES usuarios(id)
);

-- 12. Mantenimiento (Órdenes e intervenciones)
CREATE TABLE IF NOT EXISTS mantenimientos (
    id TEXT PRIMARY KEY,
    folio TEXT UNIQUE NOT NULL, -- ej: 'MNT-TI-2026-00012'
    reporte_id TEXT,
    inventario_id TEXT NOT NULL,
    carrera_id TEXT NOT NULL,
    tipo_mantenimiento TEXT CHECK(tipo_mantenimiento IN ('PREVENTIVO', 'CORRECTIVO')) DEFAULT 'CORRECTIVO',
    estado TEXT CHECK(estado IN ('PENDIENTE', 'EN_DIAGNOSTICO', 'EN_REPARACION', 'ESPERANDO_REFACCION', 'REPARADO', 'NO_REPARABLE', 'REEMPLAZADO', 'CERRADO')) DEFAULT 'PENDIENTE',
    diagnostico TEXT,
    acciones_realizadas TEXT,
    costo_estimado REAL DEFAULT 0.0,
    tecnico_id TEXT,
    es_reparable INTEGER DEFAULT 1,
    fecha_inicio DATETIME,
    fecha_fin DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reporte_id) REFERENCES reportes(id) ON DELETE SET NULL,
    FOREIGN KEY (inventario_id) REFERENCES inventario(id) ON DELETE CASCADE,
    FOREIGN KEY (carrera_id) REFERENCES carreras(id),
    FOREIGN KEY (tecnico_id) REFERENCES usuarios(id)
);

-- 13. Alertas del Sistema
CREATE TABLE IF NOT EXISTS alertas (
    id TEXT PRIMARY KEY,
    carrera_id TEXT NOT NULL,
    tipo_alerta TEXT CHECK(tipo_alerta IN ('STOCK_BAJO', 'STOCK_AGOTADO', 'SLA_VENCIDO', 'SLA_POR_VENCER', 'SIN_RESPONSABLE', 'MULTIPLE_FALLA', 'CASO_CRITICO')) NOT NULL,
    mensaje TEXT NOT NULL,
    entidad_tipo TEXT, -- 'INVENTARIO', 'REPORTE', 'SOLICITUD', 'MANTENIMIENTO'
    entidad_id TEXT,
    folio_referencia TEXT,
    nivel TEXT CHECK(nivel IN ('INFO', 'WARNING', 'CRITICAL')) DEFAULT 'WARNING',
    leida INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (carrera_id) REFERENCES carreras(id) ON DELETE CASCADE
);

-- 14. Bitácora de Auditoría (Inmutable, Append-Only)
CREATE TABLE IF NOT EXISTS bitacora (
    id TEXT PRIMARY KEY,
    carrera_id TEXT,
    usuario_nombre TEXT NOT NULL, -- ej: 'Sistema', 'Coordinación', 'Soporte TI'
    usuario_id TEXT,
    accion TEXT NOT NULL, -- ej: 'Reporte recibido', 'Caso asignado', 'Estado cambiado', 'Salida de stock'
    entidad TEXT NOT NULL, -- 'REPORTE', 'SOLICITUD', 'INVENTARIO', 'MANTENIMIENTO', 'QUEJA'
    entidad_id TEXT NOT NULL,
    folio_afectado TEXT,
    valor_anterior TEXT,
    valor_nuevo TEXT,
    detalles TEXT,
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (carrera_id) REFERENCES carreras(id) ON DELETE SET NULL,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- Índices estratégicos para alto desempeño
CREATE INDEX IF NOT EXISTS idx_inventario_carrera ON inventario(carrera_id);
CREATE INDEX IF NOT EXISTS idx_inventario_codigo ON inventario(codigo_patrimonial);
CREATE INDEX IF NOT EXISTS idx_movimientos_inv ON movimientos_inventario(inventario_id);
CREATE INDEX IF NOT EXISTS idx_solicitudes_carrera ON solicitudes(carrera_id);
CREATE INDEX IF NOT EXISTS idx_solicitudes_folio ON solicitudes(folio);
CREATE INDEX IF NOT EXISTS idx_reportes_carrera ON reportes(carrera_id);
CREATE INDEX IF NOT EXISTS idx_reportes_folio ON reportes(folio);
CREATE INDEX IF NOT EXISTS idx_quejas_carrera ON quejas(carrera_id);
CREATE INDEX IF NOT EXISTS idx_quejas_folio ON quejas(folio);
CREATE INDEX IF NOT EXISTS idx_mantenimientos_inv ON mantenimientos(inventario_id);
CREATE INDEX IF NOT EXISTS idx_bitacora_entidad ON bitacora(entidad, entidad_id);
CREATE INDEX IF NOT EXISTS idx_bitacora_folio ON bitacora(folio_afectado);
CREATE INDEX IF NOT EXISTS idx_alertas_carrera ON alertas(carrera_id);
