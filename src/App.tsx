import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CarreraProvider } from './context/CarreraContext';
import { Header, Footer } from './components/common/Header';

// Vistas Públicas
import { PortalInicioView } from './views/public/PortalInicioView';
import { CrearCasoSelector } from './views/public/CrearCasoSelector';
import { FormReporteView } from './views/public/FormReporteView';
import { FormSolicitudView } from './views/public/FormSolicitudView';
import { FormQuejaView } from './views/public/FormQuejaView';
import { RevisionCasoView } from './views/public/RevisionCasoView';
import { FolioConfirmadoView } from './views/public/FolioConfirmadoView';
import { ConsultaFolioView } from './views/public/ConsultaFolioView';
import { SeguimientoView } from './views/public/SeguimientoView';

// Vistas Administrativas
import { LoginView } from './views/admin/LoginView';
import { AdminLayout } from './components/layout/AdminLayout';
import { DashboardView } from './views/admin/DashboardView';
import { CasosBandejaView } from './views/admin/CasosBandejaView';
import { DetalleCasoView } from './views/admin/DetalleCasoView';
import { DetalleQuejaView } from './views/admin/DetalleQuejaView';
import { InventarioView } from './views/admin/InventarioView';
import { FichaObjetoView } from './views/admin/FichaObjetoView';
import { AlertasView } from './views/admin/AlertasView';
import { SolicitudesAdminView } from './views/admin/SolicitudesAdminView';
import { MantenimientoAdminView } from './views/admin/MantenimientoAdminView';
import { BitacoraAdminView } from './views/admin/BitacoraAdminView';
import { EstadisticasView } from './views/admin/EstadisticasView';

const MainApp: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [currentView, setCurrentView] = useState<string>('portal-inicio');
  const [viewData, setViewData] = useState<any>(null);

  const handleNav = (view: string, data?: any) => {
    setViewData(data || null);
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Vistas Administrativas dentro del Layout
  const adminTabs = [
    'admin-dashboard',
    'resumen',
    'casos',
    'solicitudes',
    'detalle-caso',
    'inventario',
    'ficha-objeto',
    'mantenimiento',
    'alertas',
    'estadisticas',
    'bitacora',
  ];

  if (adminTabs.includes(currentView)) {
    // Si no está autenticado, redirigir al login
    if (!isAuthenticated) {
      return (
        <div className="min-h-screen flex flex-col">
          <Header onNav={handleNav} currentView={currentView} />
          <LoginView onNav={handleNav} />
          <Footer />
        </div>
      );
    }

    const activeTab = currentView === 'admin-dashboard' ? 'resumen' : currentView;

    return (
      <AdminLayout
        currentTab={activeTab}
        onTabChange={(tab, extra) => handleNav(tab, extra)}
        onGoPublic={() => handleNav('portal-inicio')}
      >
        {activeTab === 'resumen' && <DashboardView onNav={handleNav} />}
        {activeTab === 'casos' && <CasosBandejaView onNav={handleNav} />}
        {activeTab === 'solicitudes' && <SolicitudesAdminView onNav={handleNav} />}
        {activeTab === 'detalle-caso' && viewData?.tipo_caso === 'QUEJA' && <DetalleQuejaView id={viewData.id} onNav={handleNav} />}
        {activeTab === 'detalle-caso' && viewData?.tipo_caso !== 'QUEJA' && (
          <DetalleCasoView
            id={viewData?.id}
            folio={viewData?.folio}
            onNav={handleNav}
          />
        )}
        {activeTab === 'inventario' && <InventarioView onNav={handleNav} />}
        {activeTab === 'ficha-objeto' && (
          <FichaObjetoView
            id={viewData?.id}
            codigo={viewData?.codigo}
            onNav={handleNav}
          />
        )}
        {activeTab === 'mantenimiento' && <MantenimientoAdminView onNav={handleNav} />}
        {activeTab === 'alertas' && <AlertasView onNav={handleNav} />}
        {activeTab === 'estadisticas' && <EstadisticasView />}
        {activeTab === 'bitacora' && <BitacoraAdminView />}
      </AdminLayout>
    );
  }

  // Vistas Públicas
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F1]">
      <Header onNav={handleNav} currentView={currentView} />

      <main className="flex-1">
        {currentView === 'portal-inicio' && <PortalInicioView onNav={handleNav} />}
        {currentView === 'crear-selector' && <CrearCasoSelector onNav={handleNav} />}
        {currentView === 'form-reporte' && (
          <FormReporteView initialData={viewData} onNav={handleNav} />
        )}
        {currentView === 'form-solicitud' && <FormSolicitudView onNav={handleNav} />}
        {currentView === 'form-queja' && <FormQuejaView onNav={handleNav} />}
        {currentView === 'revision-caso' && (
          <RevisionCasoView data={viewData} onNav={handleNav} />
        )}
        {currentView === 'folio-confirmado' && (
          <FolioConfirmadoView data={viewData} onNav={handleNav} />
        )}
        {currentView === 'consultar-folio' && <ConsultaFolioView onNav={handleNav} />}
        {currentView === 'seguimiento' && (
          <SeguimientoView
            initialFolio={viewData?.folio}
            initialData={viewData?.data}
            onNav={handleNav}
          />
        )}
        {currentView === 'admin-login' && <LoginView onNav={handleNav} />}
      </main>

      <Footer />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <CarreraProvider>
        <MainApp />
      </CarreraProvider>
    </AuthProvider>
  );
};

export default App;
