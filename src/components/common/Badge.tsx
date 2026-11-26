import React from 'react';

interface BadgeProps {
  estado: string;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ estado, className = '' }) => {
  const norm = estado.toUpperCase().replace(/\s+/g, '_');

  let bgClass = 'bg-gray-100 text-gray-700 border-gray-200';

  if (norm === 'RECIBIDO' || norm === 'RECIBIDA') {
    bgClass = 'bg-[#F2EFE9] text-[#5F6368] border-[#E3DED5]';
  } else if (norm === 'EN_REVISION') {
    bgClass = 'bg-amber-50 text-[#A7250D] font-medium border-amber-200';
  } else if (norm === 'EN_ATENCION' || norm === 'ASIGNADO') {
    bgClass = 'bg-blue-50 text-[#2563EB] font-medium border-blue-200';
  } else if (norm === 'RESUELTO' || norm === 'RESUELTA' || norm === 'OPERATIVO' || norm === 'APROBADA' || norm === 'ENTREGADA') {
    bgClass = 'bg-emerald-50 text-[#059669] font-medium border-emerald-200';
  } else if (norm === 'FUERA_DE_PLAZO' || norm === 'RECHAZADA' || norm === 'CON_DANO' || norm === 'DE_BAJA') {
    bgClass = 'bg-red-50 text-[#DC2626] font-medium border-red-200';
  } else if (norm === 'EN_REPARACION') {
    bgClass = 'bg-orange-50 text-[#EA580C] font-medium border-orange-200';
  }

  // Etiqueta legible
  const labelMap: Record<string, string> = {
    RECIBIDO: 'Recibido',
    RECIBIDA: 'Recibida',
    EN_REVISION: 'En revisión',
    ASIGNADO: 'Asignado',
    EN_ATENCION: 'En atención',
    RESUELTO: 'Resuelto',
    RESUELTA: 'Resuelta',
    APROBADA: 'Aprobada',
    RECHAZADA: 'Rechazada',
    ENTREGADA: 'Entregada',
    OPERATIVO: 'Operativo',
    EN_REPARACION: 'En reparación',
    CON_DANO: 'Con daño',
    DE_BAJA: 'De baja',
    FUERA_DE_PLAZO: 'Fuera de plazo',
  };

  const displayText = labelMap[norm] || estado;

  return (
    <span
      className={`inline-flex items-center px-3 py-1 text-xs sm:text-sm rounded-full border ${bgClass} ${className}`}
    >
      {displayText}
    </span>
  );
};
