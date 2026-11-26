import React, { createContext, useContext, useState, useEffect } from 'react';
import { Carrera } from '../types';

interface CarreraContextType {
  carreras: Carrera[];
  carreraSeleccionada: Carrera | null;
  setCarreraSeleccionada: (carrera: Carrera) => void;
  loading: boolean;
}

const CarreraContext = createContext<CarreraContextType | undefined>(undefined);

export const CarreraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [carreras, setCarreras] = useState<Carrera[]>([]);
  const [carreraSeleccionada, setCarreraSeleccionada] = useState<Carrera | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/public/carreras')
      .then((res) => res.json())
      .then((data: Carrera[]) => {
        setCarreras(data);
        if (data && data.length > 0) {
          // Por defecto seleccionar Tecnologías de la Información como en el diseño del PDF
          const ti = data.find((c) => c.codigo === 'TI') || data[0];
          setCarreraSeleccionada(ti);
        }
      })
      .catch((err) => console.error('Error cargando carreras:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <CarreraContext.Provider
      value={{
        carreras,
        carreraSeleccionada,
        setCarreraSeleccionada,
        loading,
      }}
    >
      {children}
    </CarreraContext.Provider>
  );
};

export const useCarrera = () => {
  const context = useContext(CarreraContext);
  if (!context) {
    throw new Error('useCarrera debe ser usado dentro de un CarreraProvider');
  }
  return context;
};
