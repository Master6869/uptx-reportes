import express from 'express';
import cors from 'cors';
import { initDatabase } from './database/db.js';
import authRoutes from './routes/auth.routes.js';
import publicRoutes from './routes/public.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import reportesRoutes from './routes/reportes.routes.js';
import solicitudesRoutes from './routes/solicitudes.routes.js';
import inventarioRoutes from './routes/inventario.routes.js';
import mantenimientoRoutes from './routes/mantenimiento.routes.js';
import quejasRoutes from './routes/quejas.routes.js';
import alertasRoutes from './routes/alertas.routes.js';
import bitacoraRoutes from './routes/bitacora.routes.js';
import estadisticasRoutes from './routes/estadisticas.routes.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json());

// Inicializar DB
initDatabase();

// Rutas API
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api/solicitudes', solicitudesRoutes);
app.use('/api/inventario', inventarioRoutes);
app.use('/api/mantenimiento', mantenimientoRoutes);
app.use('/api/quejas', quejasRoutes);
app.use('/api/alertas', alertasRoutes);
app.use('/api/bitacora', bitacoraRoutes);
app.use('/api/estadisticas', estadisticasRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    sistema: 'Plataforma de Atención, Inventario y Reportes UPTx',
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor API UPTx ejecutándose en http://localhost:${PORT}`);
});
