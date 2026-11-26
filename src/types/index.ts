export type TipoActivo = 'EQUIPO' | 'MOBILIARIO' | 'MATERIAL' | 'CONSUMIBLE';
export type CondicionActivo = 'OPERATIVO' | 'EN_REPARACION' | 'CON_DANO' | 'DE_BAJA';
export type Prioridad = 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';

export type EstadoReporte = 'RECIBIDO' | 'EN_REVISION' | 'ASIGNADO' | 'EN_ATENCION' | 'RESUELTO' | 'CERRADO';
export type EstadoSolicitud = 'RECIBIDA' | 'EN_REVISION' | 'APROBADA' | 'RECHAZADA' | 'EN_PREPARACION' | 'EN_ATENCION' | 'ENTREGADA' | 'CERRADA';
export type EstadoQueja = 'RECIBIDA' | 'EN_REVISION' | 'EN_ATENCION' | 'RESUELTA' | 'CERRADA';
export type EstadoMantenimiento = 'PENDIENTE' | 'EN_DIAGNOSTICO' | 'EN_REPARACION' | 'ESPERANDO_REFACCION' | 'REPARADO' | 'NO_REPARABLE' | 'REEMPLAZADO' | 'CERRADO';

export interface Carrera {
  id: string;
  codigo: string;
  nombre: string;
  color_hex: string;
}

export interface Ubicacion {
  id: string;
  carrera_id?: string;
  nombre: string;
  edificio?: string;
}

export interface UsuarioAuth {
  id: string;
  email: string;
  nombre: string;
  cargo?: string;
  carrera_id: string | null;
  carrera_codigo?: string;
  carrera_nombre?: string;
  rol_codigo: string;
  rol_nombre: string;
}

export interface InventarioItem {
  id: string;
  codigo_patrimonial: string;
  nombre: string;
  tipo_activo: TipoActivo;
  categoria_id?: string;
  categoria_nombre?: string;
  carrera_id: string;
  carrera_nombre?: string;
  ubicacion_id: string;
  ubicacion_nombre?: string;
  ubicacion_edificio?: string;
  condicion: CondicionActivo;
  stock_actual: number;
  stock_minimo: number;
  unidad_medida: string;
  marca_modelo?: string;
  numero_serie?: string;
  observaciones?: string;
  responsable_nombre?: string;
}

export interface ReporteItem {
  id: string;
  folio: string;
  carrera_id: string;
  carrera_nombre?: string;
  tipo_reporte: string;
  titulo_asunto: string;
  inventario_id?: string | null;
  equipo_codigo?: string;
  equipo_nombre?: string;
  ubicacion_id: string;
  ubicacion_nombre?: string;
  descripcion: string;
  es_anonimo: number;
  contacto_nombre?: string;
  contacto_email?: string;
  prioridad: Prioridad;
  estado: EstadoReporte;
  fecha_limite?: string;
  responsable_id?: string | null;
  responsable_nombre?: string;
  solucion_texto?: string;
  fecha_solucion?: string;
  created_at: string;
  updated_at: string;
}

export interface SolicitudItem {
  id: string;
  folio: string;
  carrera_id: string;
  carrera_nombre?: string;
  tipo_solicitud: string;
  solicitante_nombre: string;
  solicitante_email?: string;
  solicitante_tipo: string;
  ubicacion_id: string;
  ubicacion_nombre?: string;
  descripcion: string;
  prioridad: Prioridad;
  estado: EstadoSolicitud;
  fecha_limite?: string;
  responsable_id?: string | null;
  responsable_nombre?: string;
  motivo_rechazo?: string;
  total_items?: number;
  created_at: string;
  updated_at: string;
}

export interface BitacoraItem {
  id: string;
  carrera_id?: string;
  carrera_nombre?: string;
  usuario_nombre: string;
  accion: string;
  entidad: string;
  entidad_id: string;
  folio_afectado?: string;
  valor_anterior?: string;
  valor_nuevo?: string;
  detalles?: string;
  created_at: string;
}

export interface AlertaItem {
  id: string;
  carrera_id: string;
  carrera_nombre?: string;
  tipo_alerta: string;
  mensaje: string;
  entidad_tipo?: string;
  entidad_id?: string;
  folio_referencia?: string;
  nivel: 'INFO' | 'WARNING' | 'CRITICAL';
  leida: number;
  created_at: string;
}
