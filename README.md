# Plataforma de Gestión de Inventario, Solicitudes y Reportes por Carrera (UPTx)

Sistema web modular, escalable e institucional desarrollado para la **Universidad Politécnica de Tlaxcala (UPTx)** conforme a las directrices de identidad visual (`#A7250D`, `#C39D55`, `#282521`, `#F7F5F1`, `#E3DED5`) y al flujo de operación académica y administrativa.

---

## 🚀 Arquitectura y Tecnologías

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide Icons, Vite.
- **Backend**: Node.js, Express, TypeScript, Zod, JWT.
- **Base de Datos**: SQLite relacional con motor `better-sqlite3`, modo `WAL` y llaves foráneas (`PRAGMA foreign_keys = ON;`) con transacciones ACID.
- **Seguridad**: Autenticación JWT y matriz RBAC (*Role-Based Access Control*) con aislamiento multiactivo por carrera.

---

## 👥 Cuentas de Acceso Institucional Demo

Contraseña común para todos los usuarios: `admin123`

| Rol | Correo Institucional | Alcance |
| :--- | :--- | :--- |
| **Administrador General** | `admin@uptlax.edu.mx` | Acceso global a todas las carreras, auditoría y bitácora |
| **Coordinador de Carrera** | `coordinador.ti@uptlax.edu.mx` | Aprobación de casos, asignación y plazos en TI |
| **Soporte de TI / Técnico** | `soporte.ti@uptlax.edu.mx` | Diagnóstico, soluciones técnicas y mantenimiento |
| **Encargado de Inventario** | `inventario.ti@uptlax.edu.mx` | Despacho de material, movimientos Kardex y stock |

---

## 📋 Módulos Implementados

### 1. Portal Público (Comunidad)
- **Inicio**: Acceso directo a reportar fallas, solicitar insumos o consultar folios.
- **Selector de caso**: Distinción estricta entre Queja, Mantenimiento, Equipo dañado y Solicitud de material.
- **Formulario de reporte**: Soporte anónimo estricto o con datos de contacto, vinculación a ubicación y equipo de inventario con evidencia fotográfica.
- **Formulario de solicitud de material**: Selección de ítems y cantidades con existencias en tiempo real.
- **Formulario de quejas**: Canal confidencial e independiente de atención institucional.
- **Revisión y confirmación**: Vista previa antes del envío y generación de folio único institucional (ej: `DEMO-TI-K7Q9-M4PV` o `REP-TI-2026-00001`).
- **Seguimiento protegido**: Stepper de 4 pasos (Recibido, En revisión, En atención, Resuelto) con máscara de privacidad.

### 2. Panel Administrativo (Personal Autorizado)
- **Dashboard / Resumen**: KPIs en tiempo real (casos abiertos, por vencer, fuera de plazo) y tabla de *Prioridad de atención*.
- **Bandeja de Casos**: Filtros dinámicos por estado, tipo y búsqueda textual.
- **Detalle del Caso**: Vista de diagnóstico, asignación de responsable, registro de solución y bitácora de auditoría histórica.
- **Inventario multiactivo**: Equipos, mobiliario, materiales y consumibles con control de condición (*Operativo*, *En reparación*, *Con daño*, *De baja*).
- **Ficha del Objeto**: Datos patrimoniales, historial de fallas/mantenimientos y movimientos Kardex.
- **Kardex Transaccional**: Entradas, salidas, ajustes y bajas con comprobación de stock no negativo y registro en bitácora.
- **Solicitudes y Despacho**: Flujo integrado de aprobación y despacho automático que descuenta inventario en vivo.
- **Mantenimiento**: Órdenes técnicas, diagnósticos y baja definitiva por dictamen irreparable.
- **Alertas**: Notificaciones de SLAs vencidos y umbrales de stock mínimo.
- **Bitácora Inmutable**: Registro append-only de solo lectura para auditoría legal y administrativa.

---

## 🛠️ Comandos de Ejecución

```bash
# Instalar dependencias
npm install

# Sembrar base de datos con datos del prototipo UPTx
npm run seed

# Ejecutar frontend y backend concurrentemente
npm run dev
```

- **Frontend (Vite)**: `http://localhost:5173`
- **Backend API (Express)**: `http://localhost:3001`
