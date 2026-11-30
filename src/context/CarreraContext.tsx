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
        // La beta incluye únicamente la carrera con ubicaciones confirmadas.
        const carrerasBeta = data.filter((c) => c.codigo === 'TI');
        setCarreras(carrerasBeta);
        setCarreraSeleccionada(carrerasBeta[0] || null);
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
